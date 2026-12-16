import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AppState,
  AuthSession,
  RoleAccount,
  UserRole,
} from '../types/admin.ts';
import { createInitialAppState, createInitialMultiSchoolStore } from '../data/presets.ts';
import { isSafeImageDataUrl, sanitizeImageCaption } from '../utils/imageUtils.ts';

export const CORE_ADMIN_EMAIL = 'mimpioriza@gmail.com';

export interface StoredAccount extends RoleAccount {
  passwordHash: string | null;
}

interface ResetOtpState {
  otpHash: string;
  expiresAt: number;
  used: boolean;
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plain: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !plain) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expectedBuf = Buffer.from(keyHex, 'hex');
  const actualBuf = crypto.scryptSync(plain, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizeNisn(nisn: string): string {
  return nisn.replace(/\s+/g, '').trim();
}

export function signSessionToken(
  payload: Omit<AuthSession, 'token'>,
  secret: string,
  ttlMs = 12 * 60 * 60 * 1000
): string {
  const exp = Date.now() + ttlMs;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string
): Omit<AuthSession, 'token'> | null {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Omit<
      AuthSession,
      'token'
    > & { exp: number };
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    const { exp: _ignored, ...sessionData } = parsed;
    return sessionData;
  } catch {
    return null;
  }
}

interface PersistedVaultPayload {
  version: 1;
  sessionSecret: string;
  adminClaimedHash: string | null;
  tokenGeneration: number;
  schools: AppState[];
  accounts: StoredAccount[];
}

export class AuthVault {
  private readonly sessionSecret: string;
  private readonly storageFile: string | null;
  private adminClaimedHash: string | null = null;
  private adminResetOtp: ResetOtpState | null = null;
  private tokenGeneration = 1;
  private schools: AppState[];
  private accounts: StoredAccount[];

  constructor(options?: {
    sessionSecret?: string;
    adminInitialPassword?: string;
    storageFile?: string | null;
  }) {
    this.storageFile = options?.storageFile ? path.resolve(options.storageFile) : null;

    const loaded = this.loadFromDisk();
    if (loaded) {
      this.sessionSecret = options?.sessionSecret || process.env.SESSION_SECRET || loaded.sessionSecret;
      this.adminClaimedHash = loaded.adminClaimedHash;
      this.tokenGeneration = loaded.tokenGeneration || 1;
      this.schools = loaded.schools.length > 0 ? loaded.schools : createInitialMultiSchoolStore().schools;
      this.accounts = loaded.accounts.length > 0 ? loaded.accounts : createInitialMultiSchoolStore().accounts.map((acc) => ({
        ...acc,
        passwordHash: null,
      }));
    } else {
      this.sessionSecret =
        options?.sessionSecret ||
        process.env.SESSION_SECRET ||
        crypto.randomBytes(32).toString('hex');

      const seed = createInitialMultiSchoolStore();
      this.schools = seed.schools;
      this.accounts = seed.accounts.map((acc) => ({
        ...acc,
        passwordHash: null,
      }));
    }

    if (options?.adminInitialPassword && options.adminInitialPassword.trim().length >= 6) {
      this.adminClaimedHash = hashPassword(options.adminInitialPassword.trim());
    }

    if (this.storageFile && !loaded) {
      this.saveToDisk();
    }
  }

  private loadFromDisk(): PersistedVaultPayload | null {
    if (!this.storageFile) return null;
    try {
      if (!fs.existsSync(this.storageFile)) return null;
      const raw = fs.readFileSync(this.storageFile, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedVaultPayload>;
      if (
        parsed.version !== 1 ||
        typeof parsed.sessionSecret !== 'string' ||
        !Array.isArray(parsed.schools) ||
        !Array.isArray(parsed.accounts)
      ) {
        return null;
      }
      return {
        version: 1,
        sessionSecret: parsed.sessionSecret,
        adminClaimedHash: typeof parsed.adminClaimedHash === 'string' ? parsed.adminClaimedHash : null,
        tokenGeneration: typeof parsed.tokenGeneration === 'number' ? parsed.tokenGeneration : 1,
        schools: parsed.schools,
        accounts: parsed.accounts,
      };
    } catch {
      return null;
    }
  }

  private saveToDisk(): void {
    if (!this.storageFile) return;
    try {
      const dir = path.dirname(this.storageFile);
      const resolvedFile = path.resolve(this.storageFile);
      const resolvedDir = path.resolve(dir);
      if (!resolvedFile.startsWith(resolvedDir + path.sep)) return;
      fs.mkdirSync(resolvedDir, { recursive: true, mode: 0o700 });
      const payload: PersistedVaultPayload = {
        version: 1,
        sessionSecret: this.sessionSecret,
        adminClaimedHash: this.adminClaimedHash,
        tokenGeneration: this.tokenGeneration,
        schools: this.schools,
        accounts: this.accounts,
      };
      const tmpPath = `${resolvedFile}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(payload), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmpPath, resolvedFile);
    } catch {
      // Never crash request handling on disk write error
    }
  }

  public isAdminClaimed(): boolean {
    return Boolean(this.adminClaimedHash);
  }

  public getPrimarySchoolInfo(): { schoolId: string; schoolName: string; city: string } {
    const primary = this.schools[0];
    return {
      schoolId: primary?.schoolId ?? 'smp-nusantara-mandiri',
      schoolName: primary?.profile.schoolName ?? 'SMP NUSANTARA MANDIRI',
      city: primary?.profile.city ?? 'Bandung',
    };
  }

  public claimCoreAdminPassword(newPassword: string): { ok: boolean; error?: string } {
    if (this.isAdminClaimed()) {
      return {
        ok: false,
        error: 'Password Admin Inti sudah diaktivasi. Gunakan fitur lupa password ke email mimpioriza@gmail.com.',
      };
    }
    if (!newPassword || newPassword.trim().length < 6) {
      return { ok: false, error: 'Password minimal 6 karakter.' };
    }
    this.adminClaimedHash = hashPassword(newPassword.trim());
    this.saveToDisk();
    return { ok: true };
  }

  private verifyCoreAdminPassword(plain: string): boolean {
    return verifyPassword(plain, this.adminClaimedHash);
  }

  public createAdminResetOtp(): { otpPlain: string; expiresInMinutes: number } {
    const otpPlain = String(crypto.randomInt(100000, 999999));
    this.adminResetOtp = {
      otpHash: hashPassword(otpPlain),
      expiresAt: Date.now() + 15 * 60 * 1000,
      used: false,
    };
    return { otpPlain, expiresInMinutes: 15 };
  }

  public confirmAdminResetWithOtp(
    otpInput: string,
    newPassword: string
  ): { ok: boolean; error?: string } {
    if (!newPassword || newPassword.trim().length < 6) {
      return { ok: false, error: 'Password baru minimal 6 karakter.' };
    }
    if (!this.adminResetOtp || this.adminResetOtp.used) {
      return { ok: false, error: 'Kode reset tidak ditemukan atau sudah digunakan.' };
    }
    if (Date.now() > this.adminResetOtp.expiresAt) {
      this.adminResetOtp = null;
      return { ok: false, error: 'Kode reset sudah kedaluwarsa. Silakan minta kode baru.' };
    }
    if (!verifyPassword(otpInput.trim(), this.adminResetOtp.otpHash)) {
      return { ok: false, error: 'Kode verifikasi reset salah.' };
    }
    this.adminResetOtp.used = true;
    this.adminClaimedHash = hashPassword(newPassword.trim());
    this.tokenGeneration += 1;
    this.saveToDisk();
    return { ok: true };
  }

  public changeCoreAdminPasswordAuthenticated(newPassword: string): { ok: boolean; error?: string } {
    if (!newPassword || newPassword.trim().length < 6) {
      return { ok: false, error: 'Password baru minimal 6 karakter.' };
    }
    this.adminClaimedHash = hashPassword(newPassword.trim());
    this.tokenGeneration += 1;
    this.saveToDisk();
    return { ok: true };
  }

  public issueSession(data: Omit<AuthSession, 'token'>): AuthSession {
    const token = signSessionToken(data, `${this.sessionSecret}:${this.tokenGeneration}`);
    return { ...data, token };
  }

  public verifyRawToken(token: string | undefined): Omit<AuthSession, 'token'> | null {
    if (!token) return null;
    return verifySessionToken(token.trim(), `${this.sessionSecret}:${this.tokenGeneration}`);
  }

  public parseBearer(authHeader: string | undefined): Omit<AuthSession, 'token'> | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    return this.verifyRawToken(authHeader.slice(7));
  }

  public loginStaff(
    emailInput: string,
    passwordInput: string
  ): { ok: true; session: AuthSession } | { ok: false; error: string } {
    const email = emailInput.trim().toLowerCase();
    if (!email || !passwordInput) {
      return { ok: false, error: 'Email dan password wajib diisi.' };
    }

    if (email === CORE_ADMIN_EMAIL) {
      if (!this.isAdminClaimed()) {
        return {
          ok: false,
          error: 'Admin Inti belum diaktivasi. Silakan buat password Admin Inti terlebih dahulu.',
        };
      }
      if (!this.verifyCoreAdminPassword(passwordInput)) {
        return { ok: false, error: 'Password Admin Inti tidak sesuai.' };
      }
      const coreAcc = this.accounts.find((a) => a.email === CORE_ADMIN_EMAIL);
      const session = this.issueSession({
        userId: coreAcc?.id ?? 'acc-core-admin',
        role: 'super_admin',
        schoolId: this.schools[0]?.schoolId ?? 'smp-nusantara-mandiri',
        email: CORE_ADMIN_EMAIL,
        name: coreAcc?.name ?? 'Admin Inti Sistem',
      });
      return { ok: true, session };
    }

    const account = this.accounts.find(
      (a) => a.email.toLowerCase() === email && a.role !== 'siswa'
    );
    if (!account) {
      return { ok: false, error: 'Akun tidak ditemukan. Hubungi Admin Inti untuk pendaftaran akun.' };
    }
    if (account.status !== 'aktif') {
      return { ok: false, error: 'Akun ini dinonaktifkan oleh Admin Inti.' };
    }
    if (!account.passwordHash) {
      return {
        ok: false,
        error: 'Password akun belum diatur oleh Admin Inti. Minta Admin Inti mengatur password Anda.',
      };
    }
    if (!verifyPassword(passwordInput, account.passwordHash)) {
      return { ok: false, error: 'Email atau password tidak sesuai.' };
    }

    const session = this.issueSession({
      userId: account.id,
      role: account.role,
      schoolId: account.schoolId,
      email: account.email,
      name: account.name,
      rombel: account.rombel,
    });
    return { ok: true, session };
  }

  public loginCoreAdminViaVerifiedGoogle(emailInput: string): { ok: true; session: AuthSession } | { ok: false; error: string } {
    const email = emailInput.trim().toLowerCase();
    if (email !== CORE_ADMIN_EMAIL) {
      return {
        ok: false,
        error: `Login Google Admin Inti hanya diizinkan untuk email ${CORE_ADMIN_EMAIL}.`,
      };
    }
    const coreAcc = this.accounts.find((a) => a.email === CORE_ADMIN_EMAIL);
    const session = this.issueSession({
      userId: coreAcc?.id ?? 'acc-core-admin',
      role: 'super_admin',
      schoolId: this.schools[0]?.schoolId ?? 'smp-nusantara-mandiri',
      email: CORE_ADMIN_EMAIL,
      name: coreAcc?.name ?? 'Admin Inti Sistem',
    });
    return { ok: true, session };
  }

  /**
   * Verifikasi kredensial siswa menggunakan NISN + Nama Lengkap + Password (untuk Portal Siswa & CBT).
   */
  public verifyStudentCredentials(
    nisnInput: string,
    fullNameInput: string,
    passwordInput: string
  ):
    | { ok: true; account: StoredAccount; school: AppState; studentId: string }
    | { ok: false; error: string } {
    const nisn = normalizeNisn(nisnInput);
    const nameNorm = normalizeName(fullNameInput);
    if (!nisn || !nameNorm || !passwordInput) {
      return { ok: false, error: 'NISN, Nama Lengkap, dan Password wajib diisi.' };
    }

    const account = this.accounts.find(
      (a) => a.role === 'siswa' && normalizeNisn(a.nisn ?? '') === nisn
    );
    if (!account) {
      return {
        ok: false,
        error: 'NISN belum terdaftar pada akun siswa. Minta Admin Inti mengatur akun dan password siswa.',
      };
    }
    if (account.status !== 'aktif') {
      return { ok: false, error: 'Akun siswa ini sedang dinonaktifkan oleh Admin Inti.' };
    }
    if (normalizeName(account.name) !== nameNorm) {
      return { ok: false, error: 'Nama Lengkap tidak sesuai dengan data NISN terdaftar.' };
    }
    if (!account.passwordHash) {
      return {
        ok: false,
        error: 'Password siswa belum diatur oleh Admin Inti.',
      };
    }
    if (!verifyPassword(passwordInput, account.passwordHash)) {
      return { ok: false, error: 'Password siswa tidak sesuai.' };
    }

    const school = this.schools.find((s) => s.schoolId === account.schoolId);
    if (!school) {
      return { ok: false, error: 'Satuan pendidikan akun siswa tidak ditemukan.' };
    }

    const matchedStudent =
      school.students.find((s) => s.id === account.studentId) ??
      school.students.find((s) => normalizeNisn(s.nisn) === nisn) ??
      school.students[0];

    return {
      ok: true,
      account,
      school,
      studentId: matchedStudent?.id ?? account.studentId ?? '',
    };
  }

  public loginStudent(
    nisnInput: string,
    fullNameInput: string,
    passwordInput: string
  ): { ok: true; session: AuthSession } | { ok: false; error: string } {
    const verified = this.verifyStudentCredentials(nisnInput, fullNameInput, passwordInput);
    if (!verified.ok) return verified;

    const session = this.issueSession({
      userId: verified.account.id,
      role: 'siswa',
      schoolId: verified.account.schoolId,
      email: verified.account.email,
      name: verified.account.name,
      nisn: verified.account.nisn,
      studentId: verified.studentId,
      rombel: verified.account.rombel,
    });
    return { ok: true, session };
  }

  /**
   * Strict Multi-Tenant Isolation:
   * - Super Admin (`mimpioriza@gmail.com`) receives all schools & all sanitized accounts.
   * - Kepala Sekolah, Guru, and Siswa receive ONLY their bound schoolId, NEVER other schools!
   */
  public getWorkspaceForSession(session: Omit<AuthSession, 'token'>) {
    if (session.role === 'super_admin') {
      return {
        schools: this.schools,
        accounts: this.getSanitizedAccounts(),
      };
    }

    const mySchool = this.schools.find((s) => s.schoolId === session.schoolId);
    if (!mySchool) {
      return { schools: [], accounts: [] };
    }

    if (session.role === 'siswa') {
      // Student receives only their own record + active CBT exams + homeworks + their own submissions/messages
      const sanitizedSchool: AppState = {
        ...mySchool,
        students: mySchool.students.filter(
          (st) => st.id === session.studentId || normalizeNisn(st.nisn) === normalizeNisn(session.nisn ?? '')
        ),
        cbtSubmissions: mySchool.cbtSubmissions.filter((sub) => sub.studentId === session.studentId),
        homeworkSubmissions: mySchool.homeworkSubmissions.filter(
          (sub) => sub.studentId === session.studentId
        ),
        messages: mySchool.messages.filter((m) => m.studentId === session.studentId),
      };
      return { schools: [sanitizedSchool], accounts: [] };
    }

    return {
      schools: [mySchool],
      accounts: [],
    };
  }

  public getSanitizedAccounts(): RoleAccount[] {
    return this.accounts.map(({ passwordHash, ...pub }) => ({
      ...pub,
      hasPassword: Boolean(passwordHash) || pub.email === CORE_ADMIN_EMAIL && this.isAdminClaimed(),
    }));
  }

  public createSchoolAsAdmin(
    session: Omit<AuthSession, 'token'>,
    name: string,
    city: string,
    presetKey: string
  ): { ok: true; school: AppState } | { ok: false; error: string } {
    if (session.role !== 'super_admin') {
      return { ok: false, error: 'Hanya Admin Inti yang dapat menambahkan sekolah baru.' };
    }
    const newId = `sch-${Date.now()}`;
    const created = createInitialAppState(presetKey, newId);
    created.profile.schoolName = name.trim();
    created.profile.city = city.trim() || 'Indonesia';
    this.schools.push(created);
    this.saveToDisk();
    return { ok: true, school: created };
  }

  public upsertUserAsAdmin(
    session: Omit<AuthSession, 'token'>,
    input: {
      id?: string;
      name: string;
      email: string;
      role: UserRole;
      schoolId: string;
      rombel?: string;
      nisn?: string;
      studentId?: string;
      password?: string;
      status?: 'aktif' | 'nonaktif';
    }
  ): { ok: true; account: RoleAccount } | { ok: false; error: string } {
    if (session.role !== 'super_admin') {
      return { ok: false, error: 'Hanya Admin Inti yang dapat mengelola akun & password.' };
    }
    if (input.role === 'super_admin' && input.email.trim().toLowerCase() !== CORE_ADMIN_EMAIL) {
      return {
        ok: false,
        error: `Admin Inti hanya terikat pada email ${CORE_ADMIN_EMAIL}.`,
      };
    }

    const existingIdx = input.id ? this.accounts.findIndex((a) => a.id === input.id) : -1;
    if (existingIdx >= 0) {
      const current = this.accounts[existingIdx];
      const nextHash =
        input.password && input.password.trim().length >= 4
          ? hashPassword(input.password.trim())
          : current.passwordHash;
      const updated: StoredAccount = {
        ...current,
        name: input.name.trim() || current.name,
        email:
          current.email === CORE_ADMIN_EMAIL
            ? CORE_ADMIN_EMAIL
            : input.email.trim().toLowerCase() || current.email,
        role: current.email === CORE_ADMIN_EMAIL ? 'super_admin' : input.role,
        schoolId: input.schoolId || current.schoolId,
        rombel: input.rombel ?? current.rombel,
        nisn: input.nisn !== undefined ? normalizeNisn(input.nisn) : current.nisn,
        studentId: input.studentId ?? current.studentId,
        status: input.status ?? current.status,
        passwordHash: nextHash,
      };
      this.accounts[existingIdx] = updated;
      this.saveToDisk();
      const { passwordHash, ...pub } = updated;
      return { ok: true, account: { ...pub, hasPassword: Boolean(passwordHash) } };
    }

    if (!input.password || input.password.trim().length < 4) {
      return { ok: false, error: 'Password awal minimal 4 karakter wajib diisi.' };
    }

    const primarySchoolId = this.schools[0]?.schoolId ?? 'smp-nusantara-mandiri';
    const created: StoredAccount = {
      id: `acc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role,
      schoolId: primarySchoolId,
      rombel: input.rombel?.trim() || undefined,
      nisn: input.nisn ? normalizeNisn(input.nisn) : undefined,
      studentId: input.studentId,
      status: input.status ?? 'aktif',
      passwordHash: hashPassword(input.password.trim()),
    };
    this.accounts.unshift(created);
    this.saveToDisk();
    const { passwordHash, ...pub } = created;
    return { ok: true, account: { ...pub, hasPassword: Boolean(passwordHash) } };
  }

  /**
   * Membuat akun login + password awal secara otomatis untuk seluruh siswa di Database Siswa
   * yang belum memiliki akun login Portal/CBT.
   */
  public syncStudentAccountsAsAdmin(
    session: Omit<AuthSession, 'token'>,
    initialPassword: string
  ): { ok: true; createdCount: number; accounts: RoleAccount[] } | { ok: false; error: string } {
    if (session.role !== 'super_admin') {
      return { ok: false, error: 'Hanya Admin Inti yang dapat membuat akun siswa massal.' };
    }
    if (!initialPassword || initialPassword.trim().length < 4) {
      return { ok: false, error: 'Password awal siswa minimal 4 karakter.' };
    }
    const primary = this.schools[0];
    if (!primary) return { ok: false, error: 'Data sekolah tidak ditemukan.' };

    const existingNisns = new Set(
      this.accounts
        .filter((a) => a.role === 'siswa' && a.nisn)
        .map((a) => normalizeNisn(a.nisn!))
    );

    let createdCount = 0;
    for (const stu of primary.students) {
      const nisn = normalizeNisn(stu.nisn);
      if (!nisn || existingNisns.has(nisn)) continue;
      this.accounts.push({
        id: `acc-stu-${stu.id}`,
        name: stu.name,
        email: `${nisn}@siswa.sekolah.sch.id`,
        role: 'siswa',
        schoolId: primary.schoolId,
        rombel: stu.rombel,
        nisn,
        studentId: stu.id,
        status: 'aktif',
        passwordHash: hashPassword(initialPassword.trim()),
      });
      existingNisns.add(nisn);
      createdCount += 1;
    }

    if (createdCount > 0) {
      this.saveToDisk();
    }
    return { ok: true, createdCount, accounts: this.getSanitizedAccounts() };
  }

  public resetUserPasswordAsAdmin(
    session: Omit<AuthSession, 'token'>,
    accountId: string,
    newPassword: string
  ): { ok: boolean; error?: string } {
    if (session.role !== 'super_admin') {
      return { ok: false, error: 'Hanya Admin Inti yang dapat mereset password pengguna.' };
    }
    if (!newPassword || newPassword.trim().length < 4) {
      return { ok: false, error: 'Password baru minimal 4 karakter.' };
    }
    const acc = this.accounts.find((a) => a.id === accountId);
    if (!acc) return { ok: false, error: 'Akun tidak ditemukan.' };
    if (acc.email === CORE_ADMIN_EMAIL) {
      return this.changeCoreAdminPasswordAuthenticated(newPassword);
    }
    acc.passwordHash = hashPassword(newPassword.trim());
    this.saveToDisk();
    return { ok: true };
  }

  public deleteUserAsAdmin(
    session: Omit<AuthSession, 'token'>,
    accountId: string
  ): { ok: boolean; error?: string } {
    if (session.role !== 'super_admin') {
      return { ok: false, error: 'Hanya Admin Inti yang dapat menghapus akun.' };
    }
    const target = this.accounts.find((a) => a.id === accountId);
    if (!target) return { ok: false, error: 'Akun tidak ditemukan.' };
    if (target.email === CORE_ADMIN_EMAIL) {
      return { ok: false, error: 'Akun Admin Inti tidak dapat dihapus.' };
    }
    this.accounts = this.accounts.filter((a) => a.id !== accountId);
    this.saveToDisk();
    return { ok: true };
  }

  public updateSchoolState(
    session: Omit<AuthSession, 'token'>,
    schoolId: string,
    nextState: AppState
  ): { ok: boolean; error?: string } {
    const canEdit =
      session.role === 'super_admin' ||
      (session.schoolId === schoolId &&
        (session.role === 'guru' || session.role === 'kepala_sekolah'));
    if (!canEdit) {
      return {
        ok: false,
        error: 'Akses ditolak: Anda tidak berwenang mengubah data sekolah lain.',
      };
    }
    const idx = this.schools.findIndex((s) => s.schoolId === schoolId);
    if (idx === -1) return { ok: false, error: 'Sekolah tidak ditemukan.' };

    // Sanitize optional question images strictly to safe raster data URLs
    const sanitizedQuestions = Array.isArray(nextState.questions)
      ? nextState.questions.map((q) => {
          const safeImage = isSafeImageDataUrl(q.imageDataUrl) ? q.imageDataUrl : undefined;
          return {
            ...q,
            imageDataUrl: safeImage,
            imageCaption: safeImage ? sanitizeImageCaption(q.imageCaption) : undefined,
          };
        })
      : this.schools[idx].questions;

    this.schools[idx] = { ...nextState, questions: sanitizedQuestions, schoolId };
    this.saveToDisk();
    return { ok: true };
  }

  public applyStudentAction(
    session: Omit<AuthSession, 'token'>,
    schoolId: string,
    action:
      | { type: 'submit-cbt'; payload: AppState['cbtSubmissions'][number] }
      | { type: 'submit-homework'; payload: AppState['homeworkSubmissions'][number] }
      | { type: 'send-message'; payload: AppState['messages'][number] }
  ): { ok: boolean; error?: string } {
    if (session.role !== 'siswa' && session.role !== 'super_admin') {
      return { ok: false, error: 'Akses ditolak.' };
    }
    if (session.role === 'siswa' && session.schoolId !== schoolId) {
      return { ok: false, error: 'Akses ditolak: Anda hanya dapat mengirim data di sekolah sendiri.' };
    }
    const school = this.schools.find((s) => s.schoolId === schoolId);
    if (!school) return { ok: false, error: 'Sekolah tidak ditemukan.' };

    if (action.type === 'submit-cbt') {
      school.cbtSubmissions = [
        {
          ...action.payload,
          studentId: session.studentId ?? action.payload.studentId,
          studentNisn: session.nisn ?? action.payload.studentNisn,
          studentName: session.role === 'siswa' ? session.name : action.payload.studentName,
        },
        ...school.cbtSubmissions,
      ];
      this.saveToDisk();
      return { ok: true };
    }
    if (action.type === 'submit-homework') {
      school.homeworkSubmissions = [
        {
          ...action.payload,
          studentId: session.studentId ?? action.payload.studentId,
          studentName: session.role === 'siswa' ? session.name : action.payload.studentName,
        },
        ...school.homeworkSubmissions,
      ];
      this.saveToDisk();
      return { ok: true };
    }
    if (action.type === 'send-message') {
      school.messages = [
        {
          ...action.payload,
          schoolId,
          studentId: session.studentId ?? action.payload.studentId,
          studentNisn: session.nisn ?? action.payload.studentNisn,
          studentName: session.role === 'siswa' ? session.name : action.payload.studentName,
        },
        ...school.messages,
      ];
      this.saveToDisk();
      return { ok: true };
    }
    return { ok: false, error: 'Aksi tidak dikenal.' };
  }

  public verifyCbtAccessByToken(params: {
    nisn: string;
    fullName: string;
    password: string;
    examToken: string;
  }) {
    const verified = this.verifyStudentCredentials(params.nisn, params.fullName, params.password);
    if (!verified.ok) return verified;

    const cleanToken = params.examToken.trim().toUpperCase();
    const exam = verified.school.cbtExams.find(
      (e) => e.token.toUpperCase() === cleanToken && e.status === 'active'
    );
    if (!exam) {
      return {
        ok: false as const,
        error: `Token CBT "${cleanToken}" tidak ditemukan atau tidak aktif di ${verified.school.profile.schoolName}.`,
      };
    }

    const session = this.issueSession({
      userId: verified.account.id,
      role: 'siswa',
      schoolId: verified.account.schoolId,
      email: verified.account.email,
      name: verified.account.name,
      nisn: verified.account.nisn,
      studentId: verified.studentId,
      rombel: verified.account.rombel,
    });

    return {
      ok: true as const,
      session,
      exam,
    };
  }
}
