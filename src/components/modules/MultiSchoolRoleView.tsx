import { useState } from 'react';
import {
  KeyRound,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AppState, RoleAccount, UserRole } from '../../types/admin';

interface MultiSchoolRoleViewProps {
  school: AppState;
  accounts: RoleAccount[];
  authToken: string;
  coreAdminEmail: string;
  onAccountsUpdated: (accounts: RoleAccount[]) => void;
  onSessionTokenRefreshed: (newToken: string) => void;
}

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Admin Inti',
  kepala_sekolah: 'Kepala Sekolah',
  guru: 'Guru / Wali Kelas',
  siswa: 'Siswa',
};

export function MultiSchoolRoleView({
  school,
  accounts,
  authToken,
  coreAdminEmail,
  onAccountsUpdated,
  onSessionTokenRefreshed,
}: MultiSchoolRoleViewProps) {
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');

  // Create user form
  const [accName, setAccName] = useState('');
  const [accEmail, setAccEmail] = useState('');
  const [accRole, setAccRole] = useState<UserRole>('guru');
  const [accRombel, setAccRombel] = useState(school.classMeta.activeRombel);
  const [accNisn, setAccNisn] = useState('');
  const [accPassword, setAccPassword] = useState('');

  // Bulk student account sync
  const [bulkStudentPass, setBulkStudentPass] = useState('');

  // Inline password reset drafts per user
  const [resetDrafts, setResetDrafts] = useState<Record<string, string>>({});

  // Core Admin own password change
  const [myNewPassword, setMyNewPassword] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const flash = (text: string, type: 'ok' | 'err' = 'ok') => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const filteredAccounts = accounts.filter((a) =>
    roleFilter === 'ALL' ? true : a.role === roleFilter
  );

  const studentAccountNisns = new Set(
    accounts.filter((a) => a.role === 'siswa' && a.nisn).map((a) => a.nisn!.trim())
  );
  const unlinkedStudentsCount = school.students.filter(
    (st) => st.nisn && !studentAccountNisns.has(st.nisn.trim())
  ).length;

  const handleCreateAccount = async () => {
    if (!accName.trim() || !accPassword.trim()) {
      flash('Nama lengkap dan password awal wajib diisi.', 'err');
      return;
    }
    if (accRole === 'siswa' && !accNisn.trim()) {
      flash('NISN wajib diisi untuk akun siswa agar dapat masuk Portal & CBT.', 'err');
      return;
    }
    if (accRole !== 'siswa' && !accEmail.trim()) {
      flash('Email wajib diisi untuk akun Kepala Sekolah / Guru.', 'err');
      return;
    }

    setBusy(true);
    try {
      const matchedStudent =
        accRole === 'siswa'
          ? school.students.find(
              (st) =>
                st.nisn === accNisn.trim() ||
                st.name.toLowerCase() === accName.trim().toLowerCase()
            )
          : undefined;

      const resp = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: accName.trim(),
          email:
            accEmail.trim().toLowerCase() ||
            `${accNisn.trim()}@siswa.sekolah.sch.id`,
          role: accRole,
          schoolId: school.schoolId,
          rombel: accRombel.trim() || school.classMeta.activeRombel,
          nisn: accRole === 'siswa' ? accNisn.trim() : undefined,
          studentId: matchedStudent?.id,
          password: accPassword.trim(),
          status: 'aktif',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        flash(data.error || 'Gagal mendaftarkan akun.', 'err');
        return;
      }
      onAccountsUpdated(data.accounts as RoleAccount[]);
      setAccName('');
      setAccEmail('');
      setAccNisn('');
      setAccPassword('');
      flash(`Akun ${ROLE_LABELS[accRole]} berhasil dibuat dengan password terenkripsi.`);
    } finally {
      setBusy(false);
    }
  };

  const handleSyncAllStudents = async () => {
    if (bulkStudentPass.trim().length < 4) {
      flash('Masukkan password awal untuk semua siswa minimal 4 karakter.', 'err');
      return;
    }
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/sync-student-accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ initialPassword: bulkStudentPass.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        flash(data.error || 'Gagal membuat akun siswa massal.', 'err');
        return;
      }
      onAccountsUpdated(data.accounts as RoleAccount[]);
      setBulkStudentPass('');
      flash(
        `${data.createdCount} akun siswa baru berhasil dibuat otomatis dari Database Siswa.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResetUserPassword = async (acc: RoleAccount) => {
    const nextPass = (resetDrafts[acc.id] ?? '').trim();
    if (nextPass.length < 4) {
      flash('Masukkan password baru minimal 4 karakter.', 'err');
      return;
    }
    setBusy(true);
    try {
      const resp = await fetch(
        `/api/admin/users/${encodeURIComponent(acc.id)}/reset-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ newPassword: nextPass }),
        }
      );
      const data = await resp.json();
      if (!resp.ok) {
        flash(data.error || 'Gagal mengatur ulang password.', 'err');
        return;
      }
      onAccountsUpdated(data.accounts as RoleAccount[]);
      setResetDrafts((prev) => ({ ...prev, [acc.id]: '' }));
      flash(`Password untuk ${acc.name} (${ROLE_LABELS[acc.role]}) berhasil diperbarui.`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (acc: RoleAccount) => {
    setBusy(true);
    try {
      const resp = await fetch(`/api/admin/users/${encodeURIComponent(acc.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await resp.json();
      if (!resp.ok) {
        flash(data.error || 'Gagal menghapus akun.', 'err');
        return;
      }
      onAccountsUpdated(data.accounts as RoleAccount[]);
      flash(`Akun ${acc.name} berhasil dihapus.`);
    } finally {
      setBusy(false);
    }
  };

  const handleChangeOwnAdminPassword = async () => {
    if (myNewPassword.trim().length < 6) {
      flash('Password baru Admin Inti minimal 6 karakter.', 'err');
      return;
    }
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ newPassword: myNewPassword.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        flash(data.error || 'Gagal mengubah password Admin Inti.', 'err');
        return;
      }
      if (data.session?.token) {
        onSessionTokenRefreshed(data.session.token);
      }
      setMyNewPassword('');
      flash(data.message || 'Password Admin Inti berhasil diperbarui.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendResetEmail = async () => {
    setBusy(true);
    try {
      const resp = await fetch('/api/auth/admin-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await resp.json();
      if (!resp.ok) {
        flash(data.error || 'Gagal mengirim email reset.', 'err');
        return;
      }
      flash(data.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pengaturan Akun &amp; Password — {school.profile.schoolName}
        </h1>
        <p className="mt-1 text-sm text-slate-700">
          Admin Inti (<strong className="text-blue-800">{coreAdminEmail}</strong>) mengatur seluruh akun dan password Kepala Sekolah, Guru/Wali Kelas, serta Siswa untuk sekolah ini.
        </p>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50/95 text-emerald-800'
              : 'border-rose-200 bg-rose-50/95 text-rose-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Core Admin Security & Password Control Bar */}
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-end justify-between gap-4 border-blue-300/70">
        <div className="space-y-1 max-w-md">
          <div className="flex items-center gap-2 text-blue-800 font-bold text-sm">
            <ShieldCheck className="h-4 w-4" />
            Keamanan Akun Admin Inti ({coreAdminEmail})
          </div>
          <p className="text-xs text-slate-600">
            Ubah password Admin Inti secara langsung atau kirim kode verifikasi reset ke email resmi {coreAdminEmail}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="password"
            value={myNewPassword}
            onChange={(e) => setMyNewPassword(e.target.value)}
            placeholder="Password baru Admin Inti (min. 6)"
            className="glass-input w-56 rounded-xl px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleChangeOwnAdminPassword}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Ubah Password Admin
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleSendResetEmail}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5 text-blue-700" />
            Kirim Kode ke Email
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Account & Password List */}
        <div className="glass-panel rounded-2xl p-6 xl:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/10 pb-3">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-700" />
              <h2 className="text-base font-bold text-slate-900">
                Daftar Akun Sekolah ({filteredAccounts.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(['ALL', 'kepala_sekolah', 'guru', 'siswa'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    roleFilter === r
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-300 bg-white/80 text-slate-700 hover:bg-white'
                  }`}
                >
                  {r === 'ALL' ? 'Semua' : ROLE_LABELS[r]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {filteredAccounts.map((acc) => {
              const isCore = acc.email === coreAdminEmail;
              return (
                <div
                  key={acc.id}
                  className="rounded-xl border border-slate-900/10 bg-white/80 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{acc.name}</span>
                        <span className="text-[11px] font-semibold text-blue-700">
                          {ROLE_LABELS[acc.role]}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 font-mono-num break-all">
                        {acc.role === 'siswa' && acc.nisn
                          ? `NISN: ${acc.nisn}${acc.rombel ? ` · Kelas ${acc.rombel}` : ''}`
                          : `${acc.email}${acc.rombel ? ` · Kelas ${acc.rombel}` : ''}`}
                      </div>
                      <div className="text-[11px] mt-0.5 font-semibold">
                        Status Password:{' '}
                        <span className={acc.hasPassword ? 'text-emerald-700' : 'text-amber-700'}>
                          {acc.hasPassword ? 'Aktif (Terenkripsi)' : 'Belum Diatur — Atur di bawah'}
                        </span>
                      </div>
                    </div>

                    {!isCore && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteAccount(acc)}
                        aria-label={`Hapus akun ${acc.name}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {!isCore && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-900/8">
                      <input
                        type="password"
                        value={resetDrafts[acc.id] ?? ''}
                        onChange={(e) =>
                          setResetDrafts((prev) => ({ ...prev, [acc.id]: e.target.value }))
                        }
                        placeholder="Ketik password baru untuk akun ini..."
                        className="glass-input flex-1 min-w-[180px] rounded-lg px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleResetUserPassword(acc)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Set / Reset Password
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Add Single User + Bulk Student Account Sync */}
        <div className="xl:col-span-5 space-y-5">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-900/10 pb-3">
              <UserPlus className="h-5 w-5 text-blue-700" />
              <h2 className="text-base font-bold text-slate-900">
                Tambah Akun Baru
              </h2>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="new-acc-role" className="block text-xs font-semibold text-slate-700 mb-1">
                  Peran Pengguna
                </label>
                <select
                  id="new-acc-role"
                  value={accRole}
                  onChange={(e) => setAccRole(e.target.value as UserRole)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm font-semibold"
                >
                  <option value="guru">Guru / Wali Kelas</option>
                  <option value="kepala_sekolah">Kepala Sekolah</option>
                  <option value="siswa">Siswa (Login NISN &amp; CBT)</option>
                </select>
              </div>

              <div>
                <label htmlFor="new-acc-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="new-acc-name"
                  type="text"
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="Contoh: Siti Aminah, S.Pd."
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>

              {accRole === 'siswa' ? (
                <div>
                  <label htmlFor="new-acc-nisn" className="block text-xs font-semibold text-slate-700 mb-1">
                    NISN Siswa
                  </label>
                  <input
                    id="new-acc-nisn"
                    type="text"
                    value={accNisn}
                    onChange={(e) => setAccNisn(e.target.value)}
                    placeholder="Contoh: 0092607002"
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="new-acc-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Login
                  </label>
                  <input
                    id="new-acc-email"
                    type="email"
                    value={accEmail}
                    onChange={(e) => setAccEmail(e.target.value)}
                    placeholder="Contoh: wali7b@sekolah.sch.id"
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-acc-rombel" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kelas / Rombel
                  </label>
                  <input
                    id="new-acc-rombel"
                    type="text"
                    value={accRombel}
                    onChange={(e) => setAccRombel(e.target.value)}
                    placeholder="VII A"
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="new-acc-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                    Password Awal
                  </label>
                  <input
                    id="new-acc-pass"
                    type="password"
                    value={accPassword}
                    onChange={(e) => setAccPassword(e.target.value)}
                    placeholder="Min. 4 karakter"
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleCreateAccount}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-4 w-4" />
                Simpan User &amp; Password
              </button>
            </div>
          </div>

          {/* 1-Click Bulk Student Accounts Generator */}
          <div className="glass-panel rounded-2xl p-6 space-y-3 border-emerald-300/60">
            <h3 className="text-sm font-bold text-slate-900">
              Buat Akun Otomatis dari Database Siswa
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ada <strong className="font-mono-num text-slate-900">{unlinkedStudentsCount} siswa</strong> di Database Siswa yang belum punya akun login Portal &amp; CBT. Atur password awal sekali klik untuk membuat akun berdasarkan NISN &amp; Nama Lengkap mereka.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                value={bulkStudentPass}
                onChange={(e) => setBulkStudentPass(e.target.value)}
                placeholder="Password awal siswa (min. 4)"
                className="glass-input flex-1 min-w-[160px] rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="button"
                disabled={busy || unlinkedStudentsCount === 0}
                onClick={handleSyncAllStudents}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-45 whitespace-nowrap"
              >
                <Users className="h-3.5 w-3.5" />
                Buat {unlinkedStudentsCount} Akun Siswa
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
