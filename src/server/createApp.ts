import express from 'express';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { AuthVault, CORE_ADMIN_EMAIL } from './authVault.ts';
import {
  chatWithTeacherAssistant,
  generateStructuredAdminDraft,
  type AiGenerateTarget,
  type ChatTurnInput,
  type TeacherAiContext,
} from './geminiAssistant.ts';
import type { AppState, AuthSession, UserRole } from '../types/admin.ts';

const SESSION_COOKIE_NAME = 'kapurkaca_session';

interface FirebasePublicConfig {
  apiKey?: string;
  projectId?: string;
}

function loadFirebasePublicConfig(): FirebasePublicConfig {
  const candidates: string[] = [];
  try {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    candidates.push(path.resolve(currentDir, '../../firebase-applet-config.json'));
  } catch {
    // ignore
  }
  candidates.push(path.resolve(process.cwd(), 'firebase-applet-config.json'));

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return JSON.parse(fs.readFileSync(candidate, 'utf8')) as FirebasePublicConfig;
      }
    } catch {
      // try next
    }
  }
  return {};
}

function resolveVaultFilePath(): string {
  // Vercel serverless filesystem (/var/task) is read-only; /tmp is writable for warm instances.
  if (process.env.VERCEL === '1' || process.env.VERCEL === 'true') {
    return path.resolve('/tmp', '.kapurkaca-data', 'vault.json');
  }
  return path.resolve(process.cwd(), '.kapurkaca-data', 'vault.json');
}

function isNonPlaceholderEnv(val: string | undefined): boolean {
  const trimmed = val?.trim();
  if (!trimmed) return false;
  return !/^(MY_|YOUR_|CHANGE_?ME|PLACEHOLDER|<)/i.test(trimmed);
}

function resolveSessionSecret(): string | undefined {
  if (isNonPlaceholderEnv(process.env.SESSION_SECRET)) {
    return process.env.SESSION_SECRET!.trim();
  }
  // When running across stateless serverless instances (e.g. Vercel), derive a deterministic
  // signing key from the private server-side ADMIN_INITIAL_PASSWORD if configured so session
  // cookies remain valid across cold starts.
  if (isNonPlaceholderEnv(process.env.ADMIN_INITIAL_PASSWORD)) {
    return crypto
      .createHmac('sha256', process.env.ADMIN_INITIAL_PASSWORD!.trim())
      .update('kapurkaca-session-signing-key-v1')
      .digest('hex');
  }
  return undefined;
}

function parseCookie(cookieHeader: string | undefined, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return part.slice(idx + 1).trim();
      }
    }
  }
  return undefined;
}

function setSessionCookie(req: express.Request, res: express.Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const maxAgeSec = 12 * 60 * 60;
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    isHttps ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax',
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    isHttps ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax',
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function isSameOriginOrXhr(req: express.Request): boolean {
  if (req.headers['x-requested-with']) return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host.split(',')[0].trim();
  } catch {
    return false;
  }
}

function getFirebaseWebApiKey(): string | null {
  const cfg = loadFirebasePublicConfig();
  return typeof cfg.apiKey === 'string' && cfg.apiKey.trim() ? cfg.apiKey.trim() : null;
}

function isSmtpConfigured(): boolean {
  const host = process.env.SMTP_HOST?.trim() ?? '';
  return (
    isNonPlaceholderEnv(host) &&
    host.includes('.') &&
    isNonPlaceholderEnv(process.env.SMTP_USER) &&
    isNonPlaceholderEnv(process.env.SMTP_PASS)
  );
}

async function sendCoreAdminResetEmail(otpCode: string, expiresInMinutes: number): Promise<boolean> {
  if (!isSmtpConfigured()) return false;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: CORE_ADMIN_EMAIL,
    subject: 'Kode Reset Password Admin Inti — KapurKaca',
    text: `Kode verifikasi reset password Admin Inti KapurKaca Anda adalah: ${otpCode}\n\nKode ini berlaku selama ${expiresInMinutes} menit dan hanya dapat digunakan satu kali.\nJika Anda tidak meminta reset ini, abaikan email ini.`,
  });
  return true;
}

async function verifyFirebaseIdTokenEmail(
  idToken: string
): Promise<{ email: string; emailVerified: boolean } | null> {
  const apiKey = getFirebaseWebApiKey();
  if (!apiKey || !idToken) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.email) return null;
    return { email: user.email.toLowerCase(), emailVerified: Boolean(user.emailVerified) };
  } catch {
    return null;
  }
}

type AuthedRequest = express.Request & { session?: Omit<AuthSession, 'token'> };

const VALID_AI_TARGETS = new Set<AiGenerateTarget>(['tp', 'modul-ajar', 'lkpd', 'soal', 'jurnal']);

export function createApiApp(vaultOverride?: AuthVault): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  const adminInitialPassword = isNonPlaceholderEnv(process.env.ADMIN_INITIAL_PASSWORD)
    ? process.env.ADMIN_INITIAL_PASSWORD!.trim()
    : undefined;

  const vault =
    vaultOverride ??
    new AuthVault({
      storageFile: resolveVaultFilePath(),
      sessionSecret: resolveSessionSecret(),
      adminInitialPassword,
    });

  function resolveRequestSession(req: express.Request): Omit<AuthSession, 'token'> | null {
    const bearerSession = vault.parseBearer(req.headers.authorization);
    if (bearerSession) return bearerSession;

    const cookieToken = parseCookie(req.headers.cookie, SESSION_COOKIE_NAME);
    if (!cookieToken) return null;

    const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase());
    if (isMutation && !isSameOriginOrXhr(req)) {
      return null;
    }
    return vault.verifyRawToken(cookieToken);
  }

  function requireAuth(req: AuthedRequest, res: express.Response, next: express.NextFunction) {
    const session = resolveRequestSession(req);
    if (!session) {
      res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
      return;
    }
    req.session = session;
    next();
  }

  function requireTeacherOrAdmin(
    req: AuthedRequest,
    res: express.Response,
    next: express.NextFunction
  ) {
    const session = resolveRequestSession(req);
    if (!session || session.role === 'siswa') {
      res.status(403).json({
        error: 'Akses Pendamping AI khusus untuk Guru, Kepala Sekolah, dan Admin Inti.',
      });
      return;
    }
    req.session = session;
    next();
  }

  function requireSuperAdmin(
    req: AuthedRequest,
    res: express.Response,
    next: express.NextFunction
  ) {
    const session = resolveRequestSession(req);
    if (!session || session.role !== 'super_admin' || session.email !== CORE_ADMIN_EMAIL) {
      res.status(403).json({
        error: `Akses khusus Admin Inti (${CORE_ADMIN_EMAIL}).`,
      });
      return;
    }
    req.session = session;
    next();
  }

  // --- PUBLIC AUTH ENDPOINTS ---
  app.get('/api/auth/status', (_req, res) => {
    const schoolInfo = vault.getPrimarySchoolInfo();
    const firebasePub = loadFirebasePublicConfig();
    res.json({
      adminClaimed: vault.isAdminClaimed(),
      coreAdminEmail: CORE_ADMIN_EMAIL,
      smtpConfigured: isSmtpConfigured(),
      schoolName: schoolInfo.schoolName,
      schoolCity: schoolInfo.city,
      firebaseProjectId: firebasePub.projectId || '',
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const sessionData = resolveRequestSession(req);
    if (!sessionData) {
      res.json({ authenticated: false, session: null });
      return;
    }
    const freshSession = vault.issueSession(sessionData);
    setSessionCookie(req, res, freshSession.token);
    res.json({ authenticated: true, session: freshSession });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const { password } = (req.body ?? {}) as { password?: string };
    const result = vault.claimCoreAdminPassword(password ?? '');
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const login = vault.loginStaff(CORE_ADMIN_EMAIL, password ?? '');
    if (!login.ok) {
      res.status(500).json({ error: login.error });
      return;
    }
    setSessionCookie(req, res, login.session.token);
    res.json({ session: login.session });
  });

  app.post('/api/auth/login-staff', (req, res) => {
    const { email, password } = (req.body ?? {}) as { email?: string; password?: string };
    const result = vault.loginStaff(email ?? '', password ?? '');
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    setSessionCookie(req, res, result.session.token);
    res.json({ session: result.session });
  });

  app.post('/api/auth/google-admin', async (req, res) => {
    const { idToken } = (req.body ?? {}) as { idToken?: string };
    const verified = await verifyFirebaseIdTokenEmail(idToken ?? '');
    if (!verified || !verified.emailVerified || verified.email !== CORE_ADMIN_EMAIL) {
      res.status(403).json({
        error: `Verifikasi Google gagal. Hanya email terverifikasi ${CORE_ADMIN_EMAIL} yang dapat masuk sebagai Admin Inti.`,
      });
      return;
    }
    const result = vault.loginCoreAdminViaVerifiedGoogle(verified.email);
    if (!result.ok) {
      res.status(403).json({ error: result.error });
      return;
    }
    setSessionCookie(req, res, result.session.token);
    res.json({ session: result.session });
  });

  app.post('/api/auth/login-student', (req, res) => {
    const { nisn, fullName, password } = (req.body ?? {}) as {
      nisn?: string;
      fullName?: string;
      password?: string;
    };
    const result = vault.loginStudent(nisn ?? '', fullName ?? '', password ?? '');
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    setSessionCookie(req, res, result.session.token);
    res.json({ session: result.session });
  });

  app.post('/api/cbt/verify-access', (req, res) => {
    const { nisn, fullName, password, examToken } = (req.body ?? {}) as {
      nisn?: string;
      fullName?: string;
      password?: string;
      examToken?: string;
    };
    const result = vault.verifyCbtAccessByToken({
      nisn: nisn ?? '',
      fullName: fullName ?? '',
      password: password ?? '',
      examToken: examToken ?? '',
    });
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    setSessionCookie(req, res, result.session.token);
    res.json({ session: result.session, exam: result.exam });
  });

  // Core Admin Password Reset via Email (mimpioriza@gmail.com)
  app.post('/api/auth/admin-reset/request', async (_req, res) => {
    const { otpPlain, expiresInMinutes } = vault.createAdminResetOtp();
    try {
      const sent = await sendCoreAdminResetEmail(otpPlain, expiresInMinutes);
      if (sent) {
        res.json({
          sent: true,
          message: `Kode reset password (berlaku ${expiresInMinutes} menit) telah dikirim ke email ${CORE_ADMIN_EMAIL}.`,
        });
        return;
      }
      res.json({
        sent: false,
        message: `Konfigurasi SMTP belum diatur untuk mengirim email otomatis ke ${CORE_ADMIN_EMAIL}. Anda dapat masuk dengan "Verifikasi via Google (${CORE_ADMIN_EMAIL})" atau mengatur variabel ADMIN_INITIAL_PASSWORD di server.`,
      });
    } catch {
      res.status(502).json({
        error: `Gagal menghubungi server SMTP untuk mengirim ke ${CORE_ADMIN_EMAIL}. Periksa pengaturan SMTP atau gunakan verifikasi Google.`,
      });
    }
  });

  app.post('/api/auth/admin-reset/confirm', (req, res) => {
    const { otp, newPassword } = (req.body ?? {}) as { otp?: string; newPassword?: string };
    const result = vault.confirmAdminResetWithOtp(otp ?? '', newPassword ?? '');
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({
      ok: true,
      message: `Password Admin Inti (${CORE_ADMIN_EMAIL}) berhasil diperbarui. Silakan masuk dengan password baru.`,
    });
  });

  // --- PROTECTED AUTHENTICATED ENDPOINTS ---
  app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    const data = vault.getWorkspaceForSession(req.session!);
    res.json({
      session: req.session,
      ...data,
    });
  });

  app.put('/api/workspace/school/:schoolId', requireAuth, (req: AuthedRequest, res) => {
    const schoolId = req.params.schoolId;
    const nextState = req.body as AppState;
    const result = vault.updateSchoolState(req.session!, schoolId, nextState);
    if (!result.ok) {
      res.status(403).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  app.post(
    '/api/workspace/school/:schoolId/student-action',
    requireAuth,
    (req: AuthedRequest, res) => {
      const schoolId = req.params.schoolId;
      const action = req.body;
      const result = vault.applyStudentAction(req.session!, schoolId, action);
      if (!result.ok) {
        res.status(403).json({ error: result.error });
        return;
      }
      res.json({ ok: true, workspace: vault.getWorkspaceForSession(req.session!) });
    }
  );

  // --- CORE ADMIN ONLY (mimpioriza@gmail.com) ENDPOINTS ---
  app.post('/api/admin/change-password', requireSuperAdmin, (req: AuthedRequest, res) => {
    const { newPassword } = (req.body ?? {}) as { newPassword?: string };
    const result = vault.changeCoreAdminPasswordAuthenticated(newPassword ?? '');
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const freshSession = vault.issueSession(req.session!);
    setSessionCookie(req, res, freshSession.token);
    res.json({
      ok: true,
      session: freshSession,
      message: `Password Admin Inti (${CORE_ADMIN_EMAIL}) berhasil diubah.`,
    });
  });

  // --- TEACHER AI ASSISTANT ENDPOINTS (SERVER-SIDE GEMINI INTERACTIONS API) ---
  app.post('/api/ai/generate', requireTeacherOrAdmin, async (req: AuthedRequest, res) => {
    const body = (req.body ?? {}) as {
      target?: string;
      instruction?: string;
      context?: TeacherAiContext;
      questionCategory?: 'harian' | 'sumatif' | 'sts' | 'sas';
      questionCount?: number;
    };
    if (!body.target || !VALID_AI_TARGETS.has(body.target as AiGenerateTarget)) {
      res.status(400).json({ error: 'Target pembuatan dokumen AI tidak valid.' });
      return;
    }
    if (!body.context || typeof body.context.subject !== 'string') {
      res.status(400).json({ error: 'Konteks kelas dan mata pelajaran wajib disertakan.' });
      return;
    }
    const result = await generateStructuredAdminDraft({
      target: body.target as AiGenerateTarget,
      instruction: typeof body.instruction === 'string' ? body.instruction : '',
      context: body.context,
      questionCategory: body.questionCategory,
      questionCount: typeof body.questionCount === 'number' ? body.questionCount : 3,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, data: result.data });
  });

  app.post('/api/ai/chat', requireTeacherOrAdmin, async (req: AuthedRequest, res) => {
    const body = (req.body ?? {}) as {
      message?: string;
      history?: ChatTurnInput[];
      context?: TeacherAiContext;
    };
    if (typeof body.message !== 'string' || !body.message.trim()) {
      res.status(400).json({ error: 'Pesan untuk Pendamping AI wajib diisi.' });
      return;
    }
    if (!body.context || typeof body.context.subject !== 'string') {
      res.status(400).json({ error: 'Konteks kelas wajib disertakan.' });
      return;
    }
    const safeHistory = Array.isArray(body.history)
      ? body.history.filter(
          (h): h is ChatTurnInput =>
            Boolean(h) && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string'
        )
      : [];
    const result = await chatWithTeacherAssistant({
      message: body.message,
      history: safeHistory,
      context: body.context,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, reply: result.reply });
  });

  app.post('/api/admin/schools', requireSuperAdmin, (req: AuthedRequest, res) => {
    const { name, city, presetKey } = (req.body ?? {}) as {
      name?: string;
      city?: string;
      presetKey?: string;
    };
    if (!name?.trim()) {
      res.status(400).json({ error: 'Nama sekolah wajib diisi.' });
      return;
    }
    const result = vault.createSchoolAsAdmin(
      req.session!,
      name,
      city ?? 'Indonesia',
      presetKey ?? 'matematika-7'
    );
    if (!result.ok) {
      res.status(403).json({ error: result.error });
      return;
    }
    res.json({ school: result.school });
  });

  app.post('/api/admin/users', requireSuperAdmin, (req: AuthedRequest, res) => {
    const body = (req.body ?? {}) as {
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
    };
    const result = vault.upsertUserAsAdmin(req.session!, body);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ account: result.account, accounts: vault.getSanitizedAccounts() });
  });

  app.post(
    '/api/admin/users/:accountId/reset-password',
    requireSuperAdmin,
    (req: AuthedRequest, res) => {
      const { newPassword } = (req.body ?? {}) as { newPassword?: string };
      const result = vault.resetUserPasswordAsAdmin(
        req.session!,
        req.params.accountId,
        newPassword ?? ''
      );
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.json({ ok: true, accounts: vault.getSanitizedAccounts() });
    }
  );

  app.delete('/api/admin/users/:accountId', requireSuperAdmin, (req: AuthedRequest, res) => {
    const result = vault.deleteUserAsAdmin(req.session!, req.params.accountId);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true, accounts: vault.getSanitizedAccounts() });
  });

  app.post('/api/admin/sync-student-accounts', requireSuperAdmin, (req: AuthedRequest, res) => {
    const { initialPassword } = (req.body ?? {}) as { initialPassword?: string };
    const result = vault.syncStudentAccountsAsAdmin(req.session!, initialPassword ?? '');
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true, createdCount: result.createdCount, accounts: result.accounts });
  });

  return app;
}
