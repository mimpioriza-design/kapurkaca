import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  GraduationCap,
  KeyRound,
  Laptop,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { AuthSession, CbtExam } from '../types/admin';
import { signInWithGoogle } from '../lib/firebase';

interface AuthStatus {
  adminClaimed: boolean;
  coreAdminEmail: string;
  smtpConfigured: boolean;
  schoolName?: string;
  schoolCity?: string;
  firebaseProjectId?: string;
}

async function readJsonSafe(resp: Response): Promise<Record<string, unknown> | null> {
  const ct = resp.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return null;
  try {
    return (await resp.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

interface LoginGateViewProps {
  initialCbtToken?: string | null;
  onAuthenticated: (session: AuthSession, autoStartExam?: CbtExam) => void;
}

export function LoginGateView({ initialCbtToken, onAuthenticated }: LoginGateViewProps) {
  const [tab, setTab] = useState<'staff' | 'siswa' | 'admin'>(
    initialCbtToken ? 'siswa' : 'admin'
  );
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [apiUnavailable, setApiUnavailable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Staff login fields
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');

  // Student / CBT login fields (NISN + Nama Lengkap + Password + optional Token)
  const [nisn, setNisn] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [cbtToken, setCbtToken] = useState(initialCbtToken ?? '');

  // Core Admin login / first-run claim / OTP reset
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showResetBox, setShowResetBox] = useState(false);
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/status')
      .then(async (r) => {
        const data = await readJsonSafe(r);
        if (!r.ok || !data) throw new Error('API_UNAVAILABLE');
        return data as unknown as AuthStatus;
      })
      .then((data) => {
        if (!cancelled) {
          setApiUnavailable(false);
          setStatus(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiUnavailable(true);
          setStatus({
            adminClaimed: false,
            coreAdminEmail: 'mimpioriza@gmail.com',
            smtpConfigured: false,
            schoolName: 'SMP NUSANTARA MANDIRI',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const coreEmail = status?.coreAdminEmail ?? 'mimpioriza@gmail.com';
  const schoolName = status?.schoolName ?? 'SMP NUSANTARA MANDIRI';

  const handleClaimAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (adminPassword.trim().length < 6) {
      setError('Password Admin Inti minimal 6 karakter.');
      return;
    }
    if (adminPassword !== adminConfirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await readJsonSafe(resp);
      if (!data) {
        setError(
          'Server API (/api) belum aktif di deployment ini. Pastikan file vercel.json dan folder api/ sudah ikut ter-push ke GitHub lalu redeploy di Vercel.'
        );
        return;
      }
      if (!resp.ok) {
        setError(String(data.error || 'Gagal mengaktivasi Admin Inti.'));
        return;
      }
      onAuthenticated(data.session as AuthSession);
    } catch {
      setError('Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/login-staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ email: coreEmail, password: adminPassword }),
      });
      const data = await readJsonSafe(resp);
      if (!data) {
        setError(
          'Server API (/api) tidak merespons. Pastikan vercel.json dan folder api/ sudah ikut di-deploy di Vercel.'
        );
        return;
      }
      if (!resp.ok) {
        setError(String(data.error || 'Login Admin Inti gagal.'));
        return;
      }
      onAuthenticated(data.session as AuthSession);
    } catch {
      setError('Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAdmin = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const user = await signInWithGoogle();
      const idToken = await user.getIdToken();
      const resp = await fetch('/api/auth/google-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ idToken }),
      });
      const data = await readJsonSafe(resp);
      if (!data) {
        setError(
          'Login Google berhasil, tetapi server API (/api) tidak ditemukan di deployment ini. Pastikan vercel.json dan folder api/ sudah di-push ke GitHub dan di-redeploy di Vercel.'
        );
        return;
      }
      if (!resp.ok) {
        setError(
          String(data.error || `Hanya email ${coreEmail} yang diizinkan sebagai Admin Inti.`)
        );
        return;
      }
      onAuthenticated(data.session as AuthSession);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      if (code === 'auth/unauthorized-domain') {
        setError(
          `Domain "${host}" belum didaftarkan di Firebase Authentication. Tambahkan "${host}" pada Firebase Console > Authentication > Settings > Authorized domains, atau langsung masuk memakai form password di atas.`
        );
      } else if (code === 'auth/popup-blocked') {
        setError(
          'Jendela popup Login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi, atau masuk menggunakan password.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Jendela Login Google ditutup sebelum selesai. Silakan coba lagi.');
      } else {
        setError(
          `Masuk Google gagal${code ? ` (${code})` : ''}. Pastikan domain "${host}" sudah terdaftar di Firebase Authorized Domains atau gunakan login password di atas.`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAdminReset = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/admin-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      });
      const data = await readJsonSafe(resp);
      if (!data) {
        setError('Server API (/api) tidak merespons.');
        return;
      }
      if (!resp.ok) {
        setError(String(data.error || 'Gagal meminta kode reset.'));
        return;
      }
      setInfo(String(data.message || ''));
    } catch {
      setError('Gagal menghubungi server untuk reset password.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAdminReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/admin-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ otp: resetOtp, newPassword: resetNewPass }),
      });
      const data = await readJsonSafe(resp);
      if (!data) {
        setError('Server API (/api) tidak merespons.');
        return;
      }
      if (!resp.ok) {
        setError(String(data.error || 'Gagal mengatur ulang password.'));
        return;
      }
      setInfo(String(data.message || ''));
      setShowResetBox(false);
      setResetOtp('');
      setResetNewPass('');
      setStatus((prev) => (prev ? { ...prev, adminClaimed: true } : prev));
    } catch {
      setError('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  };

  const handleStaffLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/login-staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ email: staffEmail, password: staffPassword }),
      });
      const data = await readJsonSafe(resp);
      if (!data) {
        setError('Server API (/api) tidak merespons. Periksa deployment Vercel Anda.');
        return;
      }
      if (!resp.ok) {
        setError(String(data.error || 'Email atau password tidak sesuai.'));
        return;
      }
      onAuthenticated(data.session as AuthSession);
    } catch {
      setError('Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleStudentLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (cbtToken.trim()) {
        const resp = await fetch('/api/cbt/verify-access', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          body: JSON.stringify({
            nisn,
            fullName,
            password: studentPassword,
            examToken: cbtToken,
          }),
        });
        const data = await readJsonSafe(resp);
        if (!data) {
          setError('Server API (/api) tidak merespons. Periksa deployment Vercel Anda.');
          return;
        }
        if (!resp.ok) {
          setError(String(data.error || 'Verifikasi peserta CBT gagal.'));
          return;
        }
        onAuthenticated(data.session as AuthSession, data.exam as CbtExam);
        return;
      }

      const resp = await fetch('/api/auth/login-student', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ nisn, fullName, password: studentPassword }),
      });
      const data = await readJsonSafe(resp);
      if (!data) {
        setError('Server API (/api) tidak merespons. Periksa deployment Vercel Anda.');
        return;
      }
      if (!resp.ok) {
        setError(String(data.error || 'NISN, Nama Lengkap, atau Password tidak sesuai.'));
        return;
      }
      onAuthenticated(data.session as AuthSession);
    } catch {
      setError('Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Left Single-School Overview */}
        <div className="glass-panel rounded-3xl p-7 lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="text-2xl font-bold tracking-tight text-slate-900">
              <span className="text-blue-700">Kapur</span>Kaca
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-blue-700">
                {schoolName}
              </div>
              <h1 className="mt-1 text-xl font-bold text-slate-900 leading-snug">
                Sistem Administrasi Sekolah, Absensi QR &amp; CBT
              </h1>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              Satu ruang kerja rapi khusus untuk sekolah Anda: perangkat ajar satu semester siap cetak A4 ber-kop surat resmi, absensi QR, database siswa, analitik Kepala Sekolah, hingga CBT dan Portal Siswa.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-2.5 text-xs text-slate-700">
                <ShieldCheck className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">Admin Inti ({coreEmail}):</strong> Pengendali akun dan password Kepala Sekolah, Guru, serta Siswa.
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-700">
                <Building2 className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">Akses Sesuai Peran:</strong> Kepala Sekolah, Guru/Wali Kelas, dan Siswa masuk ke tampilan masing-masing yang ringkas dan jelas.
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-700">
                <Laptop className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">CBT Layar Penuh Terkunci:</strong> Siswa masuk menggunakan NISN, Nama Lengkap, dan Password.
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-900/10 bg-white/70 p-3.5 text-[11px] text-slate-600">
            Butuh akun atau lupa password Guru / Siswa? Hubungi Admin Inti ({coreEmail}).
          </div>
        </div>

        {/* Right Authentication Form */}
        <div className="glass-panel rounded-3xl p-7 lg:col-span-7 space-y-5">
          {/* Role Tab Selector */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-900/[0.06] p-1.5" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'admin'}
              onClick={() => {
                setTab('admin');
                setError(null);
                setInfo(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                tab === 'admin' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              Admin Inti
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'staff'}
              onClick={() => {
                setTab('staff');
                setError(null);
                setInfo(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                tab === 'staff' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              Guru / Kepsek
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'siswa'}
              onClick={() => {
                setTab('siswa');
                setError(null);
                setInfo(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                tab === 'siswa' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" />
              Siswa / CBT
            </button>
          </div>

          {apiUnavailable && !error && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/95 px-4 py-3 text-xs font-semibold text-amber-900">
              Server API (/api) belum merespons. Jika aplikasi di-deploy ke Vercel, pastikan file <span className="font-mono-num">vercel.json</span> dan folder <span className="font-mono-num">api/</span> ikut ter-push ke GitHub lalu lakukan Redeploy.
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/95 px-4 py-3 text-xs font-semibold text-rose-800">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/95 px-4 py-3 text-xs font-semibold text-emerald-800">
              {info}
            </div>
          )}

          {/* TAB 1: ADMIN INTI (mimpioriza@gmail.com) */}
          {tab === 'admin' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {status === null
                    ? 'Memeriksa Status Admin Inti...'
                    : !status.adminClaimed
                    ? 'Aktivasi Awal Password Admin Inti'
                    : 'Masuk Admin Inti (Super Admin)'}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Terikat permanen ke email <strong className="text-blue-800">{coreEmail}</strong>. Pengendali pusat seluruh akun dan password sekolah.
                </p>
              </div>

              {status === null ? (
                <div className="rounded-2xl border border-slate-900/10 bg-white/70 px-4 py-6 text-center text-xs font-medium text-slate-600">
                  Memuat konfigurasi autentikasi sekolah...
                </div>
              ) : !status.adminClaimed ? (
                <form onSubmit={handleClaimAdmin} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Admin Inti (Terkunci)
                    </label>
                    <input
                      type="email"
                      value={coreEmail}
                      disabled
                      className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num text-slate-600 bg-slate-100/80"
                    />
                  </div>
                  <div>
                    <label htmlFor="claim-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                      Buat Password Admin Inti (min. 6 karakter)
                    </label>
                    <input
                      id="claim-pass"
                      type="password"
                      required
                      minLength={6}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Masukkan password baru Admin Inti"
                      className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="claim-pass-2" className="block text-xs font-semibold text-slate-700 mb-1">
                      Ulangi Password Admin Inti
                    </label>
                    <input
                      id="claim-pass-2"
                      type="password"
                      required
                      minLength={6}
                      value={adminConfirmPassword}
                      onChange={(e) => setAdminConfirmPassword(e.target.value)}
                      placeholder="Ketik ulang password"
                      className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    <Lock className="h-4 w-4" />
                    Aktifkan &amp; Masuk sebagai Admin Inti
                  </button>
                </form>
              ) : !showResetBox ? (
                <form onSubmit={handleAdminLogin} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Admin Inti (Terkunci)
                    </label>
                    <input
                      type="email"
                      value={coreEmail}
                      disabled
                      className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num text-slate-600 bg-slate-100/80"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                      Password Admin Inti
                    </label>
                    <input
                      id="admin-pass"
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Masukkan password Admin Inti"
                      className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    <Lock className="h-4 w-4" />
                    Masuk Admin Inti
                  </button>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setShowResetBox(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Lupa / Reset Password ke {coreEmail}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/75 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-blue-900">
                      Reset Password Admin Inti via Email
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowResetBox(false)}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Kembali
                    </button>
                  </div>
                  <p className="text-xs text-slate-700">
                    Kode OTP reset 6 digit hanya dikirim ke email resmi <strong>{coreEmail}</strong>.
                  </p>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleRequestAdminReset}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Kirim Kode Reset ke {coreEmail}
                  </button>

                  <form onSubmit={handleConfirmAdminReset} className="space-y-2.5 pt-2 border-t border-blue-200">
                    <input
                      type="text"
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      placeholder="Masukkan 6 digit kode OTP dari email"
                      className="glass-input w-full rounded-xl px-3 py-2 text-xs font-mono-num"
                    />
                    <input
                      type="password"
                      value={resetNewPass}
                      onChange={(e) => setResetNewPass(e.target.value)}
                      placeholder="Password baru Admin Inti (min. 6 karakter)"
                      className="glass-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Konfirmasi Password Baru
                    </button>
                  </form>
                </div>
              )}

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-900/10" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white/80 px-3 text-[11px] font-medium text-slate-500">
                    atau verifikasi langsung dengan akun Google
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleAdmin}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/90 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-white transition-colors"
              >
                <ShieldCheck className="h-4 w-4 text-blue-700" />
                Masuk / Verifikasi Google ({coreEmail})
              </button>
            </div>
          )}

          {/* TAB 2: GURU / KEPALA SEKOLAH */}
          {tab === 'staff' && (
            <form onSubmit={handleStaffLogin} className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Masuk Kepala Sekolah &amp; Guru
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Masuk ke ruang kerja {schoolName} menggunakan email dan password dari Admin Inti.
                </p>
              </div>

              <div>
                <label htmlFor="staff-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Akun Sekolah
                </label>
                <input
                  id="staff-email"
                  type="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="Contoh: guru@sekolah.sch.id atau kepsek@sekolah.sch.id"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="staff-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  id="staff-pass"
                  type="password"
                  required
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Masukkan password dari Admin Inti"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                Masuk ke Ruang Kerja Sekolah
              </button>
            </form>
          )}

          {/* TAB 3: SISWA & CBT (NISN + NAMA LENGKAP + PASSWORD) */}
          {tab === 'siswa' && (
            <form onSubmit={handleStudentLogin} className="space-y-3.5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Masuk Portal Siswa &amp; Ujian CBT
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Gunakan <strong>NISN</strong>, <strong>Nama Lengkap</strong>, dan <strong>Password</strong> yang diberikan oleh Admin Inti / Sekolah.
                </p>
              </div>

              <div>
                <label htmlFor="stu-nisn" className="block text-xs font-semibold text-slate-700 mb-1">
                  NISN (Nomor Induk Siswa Nasional)
                </label>
                <input
                  id="stu-nisn"
                  type="text"
                  required
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="Contoh: 0092607001"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                />
              </div>

              <div>
                <label htmlFor="stu-fullname" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap Siswa
                </label>
                <input
                  id="stu-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Sesuai data sekolah, cth: Andi Pratama"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="stu-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                  Password Siswa
                </label>
                <input
                  id="stu-pass"
                  type="password"
                  required
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  placeholder="Password dari Admin Inti"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="stu-cbt-token" className="block text-xs font-semibold text-slate-700 mb-1">
                  Token Ujian CBT (Opsional — isi jika langsung mulai ujian layar penuh)
                </label>
                <input
                  id="stu-cbt-token"
                  type="text"
                  value={cbtToken}
                  onChange={(e) => setCbtToken(e.target.value.toUpperCase())}
                  placeholder="Contoh: MTK7A26"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num uppercase"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Laptop className="h-4 w-4" />
                {cbtToken.trim() ? 'Verifikasi & Masuk Ujian CBT' : 'Masuk Portal Siswa'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
