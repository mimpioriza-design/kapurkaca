import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AuthVault, CORE_ADMIN_EMAIL } from './authVault.ts';
import { isSafeImageDataUrl, sanitizeImageCaption } from '../utils/imageUtils.ts';

test('Core Admin mimpioriza@gmail.com claim, OTP email reset, and central password control', () => {
  const vault = new AuthVault({ sessionSecret: 'test-secret-key' });

  assert.equal(vault.isAdminClaimed(), false);
  assert.equal(vault.loginStaff(CORE_ADMIN_EMAIL, 'anything').ok, false);

  const claim = vault.claimCoreAdminPassword('AdminRahasia123');
  assert.equal(claim.ok, true);
  assert.equal(vault.isAdminClaimed(), true);

  assert.equal(vault.claimCoreAdminPassword('AnotherPass99').ok, false);

  const adminLogin = vault.loginStaff(CORE_ADMIN_EMAIL, 'AdminRahasia123');
  assert.equal(adminLogin.ok, true);
  if (!adminLogin.ok) return;
  assert.equal(adminLogin.session.role, 'super_admin');
  assert.equal(adminLogin.session.email, CORE_ADMIN_EMAIL);

  const { otpPlain } = vault.createAdminResetOtp();
  assert.equal(otpPlain.length, 6);

  assert.equal(vault.confirmAdminResetWithOtp('000000', 'BaruRahasia456').ok, false);
  const resetOk = vault.confirmAdminResetWithOtp(otpPlain, 'BaruRahasia456');
  assert.equal(resetOk.ok, true);

  assert.equal(vault.loginStaff(CORE_ADMIN_EMAIL, 'AdminRahasia123').ok, false);
  assert.equal(vault.loginStaff(CORE_ADMIN_EMAIL, 'BaruRahasia456').ok, true);
});

test('Single-school workspace enforces role permissions and student record isolation', () => {
  const vault = new AuthVault({
    sessionSecret: 'test-secret-single',
    adminInitialPassword: 'AdminMaster99',
  });

  const adminLogin = vault.loginStaff(CORE_ADMIN_EMAIL, 'AdminMaster99');
  assert.equal(adminLogin.ok, true);
  if (!adminLogin.ok) return;

  const adminWs = vault.getWorkspaceForSession(adminLogin.session);
  assert.equal(adminWs.schools.length, 1);

  const guruAcc = adminWs.accounts.find((a) => a.role === 'guru');
  const siswaAcc = adminWs.accounts.find((a) => a.role === 'siswa');
  assert.ok(guruAcc && siswaAcc);

  assert.equal(vault.resetUserPasswordAsAdmin(adminLogin.session, guruAcc.id, 'GuruPass1').ok, true);
  assert.equal(vault.resetUserPasswordAsAdmin(adminLogin.session, siswaAcc.id, 'SiswaPass1').ok, true);

  // Sync remaining students in database automatically
  const synced = vault.syncStudentAccountsAsAdmin(adminLogin.session, 'SiswaBaru2026');
  assert.equal(synced.ok, true);
  if (synced.ok) {
    assert.ok(synced.createdCount >= 7);
  }

  // Student sees ONLY their own record and cannot overwrite school state
  const stuLogin = vault.loginStudent(siswaAcc.nisn!, siswaAcc.name, 'SiswaPass1');
  assert.equal(stuLogin.ok, true);
  if (!stuLogin.ok) return;
  const stuWs = vault.getWorkspaceForSession(stuLogin.session);
  assert.equal(stuWs.schools.length, 1);
  assert.equal(stuWs.schools[0].students.length, 1);
  assert.equal(stuWs.schools[0].students[0].nisn, siswaAcc.nisn);

  const forbiddenWrite = vault.updateSchoolState(
    stuLogin.session,
    stuWs.schools[0].schoolId,
    stuWs.schools[0]
  );
  assert.equal(forbiddenWrite.ok, false);
});

test('Student CBT access requires exact NISN + Full Name + Admin-controlled Password', () => {
  const vault = new AuthVault({
    sessionSecret: 'test-secret-cbt',
    adminInitialPassword: 'AdminMaster99',
  });

  const adminLogin = vault.loginStaff(CORE_ADMIN_EMAIL, 'AdminMaster99');
  assert.equal(adminLogin.ok, true);
  if (!adminLogin.ok) return;

  const ws = vault.getWorkspaceForSession(adminLogin.session);
  const stuAccount = ws.accounts.find((a) => a.role === 'siswa');
  const examToken = ws.schools[0].cbtExams[0].token;
  assert.ok(stuAccount?.nisn);

  assert.equal(
    vault.resetUserPasswordAsAdmin(adminLogin.session, stuAccount.id, 'UjianSiswa2026').ok,
    true
  );

  assert.equal(
    vault.verifyCbtAccessByToken({
      nisn: stuAccount.nisn,
      fullName: 'Nama Salah',
      password: 'UjianSiswa2026',
      examToken,
    }).ok,
    false
  );

  assert.equal(
    vault.verifyCbtAccessByToken({
      nisn: stuAccount.nisn,
      fullName: stuAccount.name,
      password: 'PasswordSalah',
      examToken,
    }).ok,
    false
  );

  const okAttempt = vault.verifyCbtAccessByToken({
    nisn: stuAccount.nisn,
    fullName: stuAccount.name.toUpperCase(),
    password: 'UjianSiswa2026',
    examToken,
  });
  assert.equal(okAttempt.ok, true);
  if (!okAttempt.ok) return;
  assert.equal(okAttempt.session.role, 'siswa');
  assert.equal(okAttempt.exam.token, examToken);
});

test('AuthVault persists Core Admin password, session secret, and sanitized question images across restarts', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kapurkaca-vault-test-'));
  const vaultFile = path.join(tmpDir, 'vault.json');
  const tinyPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  try {
    const first = new AuthVault({ storageFile: vaultFile });
    assert.equal(first.isAdminClaimed(), false);

    const claim = first.claimCoreAdminPassword('AdminTetap2026');
    assert.equal(claim.ok, true);

    const login = first.loginStaff(CORE_ADMIN_EMAIL, 'AdminTetap2026');
    assert.equal(login.ok, true);
    if (!login.ok) return;

    const ws = first.getWorkspaceForSession(login.session);
    const school = ws.schools[0];
    const baseQuestion = school.questions[0];
    assert.ok(baseQuestion);

    const updatedSchool = {
      ...school,
      questions: [
        {
          ...baseQuestion,
          id: 'q-valid-img',
          stem: 'Perhatikan gambar berikut!',
          imageDataUrl: tinyPng,
          imageCaption: '  Diagram Siklus Air  ',
        },
        {
          ...baseQuestion,
          id: 'q-unsafe-svg',
          stem: 'Soal dengan gambar tidak aman',
          imageDataUrl: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+',
          imageCaption: 'Harus dihapus',
        },
      ],
    };

    const saveRes = first.updateSchoolState(login.session, school.schoolId, updatedSchool);
    assert.equal(saveRes.ok, true);

    // Simulate server restart by constructing a new AuthVault pointing to the same file
    const restarted = new AuthVault({ storageFile: vaultFile });
    assert.equal(restarted.isAdminClaimed(), true);

    // Existing session cookie token remains valid after restart!
    const restoredSession = restarted.verifyRawToken(login.session.token);
    assert.ok(restoredSession);
    assert.equal(restoredSession.role, 'super_admin');

    // Saved password still works, wrong password fails
    assert.equal(restarted.loginStaff(CORE_ADMIN_EMAIL, 'AdminTetap2026').ok, true);
    assert.equal(restarted.loginStaff(CORE_ADMIN_EMAIL, 'Salah1234').ok, false);

    // Question images were properly validated & persisted
    const restoredWs = restarted.getWorkspaceForSession(restoredSession);
    const qValid = restoredWs.schools[0].questions.find((q) => q.id === 'q-valid-img');
    const qUnsafe = restoredWs.schools[0].questions.find((q) => q.id === 'q-unsafe-svg');
    assert.equal(qValid?.imageDataUrl, tinyPng);
    assert.equal(qValid?.imageCaption, 'Diagram Siklus Air');
    assert.equal(qUnsafe?.imageDataUrl, undefined);
    assert.equal(qUnsafe?.imageCaption, undefined);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('isSafeImageDataUrl strictly permits safe raster images and blocks SVG/JS payloads', () => {
  const validPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  assert.equal(isSafeImageDataUrl(validPng), true);
  assert.equal(isSafeImageDataUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='), false);
  assert.equal(isSafeImageDataUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageDataUrl('https://evil.example/x.png'), false);
  assert.equal(sanitizeImageCaption('  Grafik Suhu  '), 'Grafik Suhu');
});

