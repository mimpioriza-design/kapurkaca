import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Laptop,
  Lock,
  Maximize2,
  MessageCircle,
  MessageSquareText,
  Send,
  ShieldAlert,
  UserCircle2,
} from 'lucide-react';
import type {
  AppState,
  CbtExam,
  CbtSubmission,
  HomeworkSubmission,
  MessageCategory,
  StudentMessage,
  UserRole,
} from '../../types/admin';
import {
  calculateAttendanceSummary,
  calculateStudentFinalGrade,
  generateRaporDescription,
} from '../../utils/calculations';
import { buildStructuredWhatsAppLink, gradeCbtAttempt } from '../../utils/schoolLogic';

interface StudentPortalViewProps {
  state: AppState;
  activeStudentId: string;
  userRole: UserRole;
  initialCbtToken?: string | null;
  autoStartExam?: CbtExam | null;
  onAutoStartHandled?: () => void;
  onSelectStudent?: (studentId: string) => void;
  onSubmitCbt: (submission: CbtSubmission) => void;
  onSubmitHomework: (submission: HomeworkSubmission) => void;
  onSendMessage: (message: StudentMessage) => void;
}

const MESSAGE_CATEGORIES: MessageCategory[] = [
  'Izin Tidak Masuk',
  'Sakit',
  'Konsultasi Tugas/Nilai',
  'Kendala CBT',
  'Lainnya',
];

export function StudentPortalView({
  state,
  activeStudentId,
  userRole,
  initialCbtToken,
  autoStartExam,
  onAutoStartHandled,
  onSelectStudent,
  onSubmitCbt,
  onSubmitHomework,
  onSendMessage,
}: StudentPortalViewProps) {
  const {
    profile,
    classMeta,
    tps,
    students,
    attendance,
    questions,
    cbtExams,
    cbtSubmissions,
    homeworks,
    homeworkSubmissions,
    messages,
  } = state;

  const student = students.find((s) => s.id === activeStudentId) ?? students[0];
  const isLockedStudentRole = userRole === 'siswa';

  const [portalTab, setPortalTab] = useState<'laporan' | 'cbt' | 'pr' | 'pesan'>(
    autoStartExam || initialCbtToken ? 'cbt' : 'laporan'
  );

  // CBT Locked Fullscreen Runner state
  const [activeExam, setActiveExam] = useState<CbtExam | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [exitAttempts, setExitAttempts] = useState(0);
  const [lockViolationVisible, setLockViolationVisible] = useState(false);
  const [confirmFinishStep, setConfirmFinishStep] = useState(false);
  const [cbtNotice, setCbtNotice] = useState<string | null>(null);
  const [cbtError, setCbtError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  // CBT Access Gate form (NISN + Nama Lengkap + Password + Token)
  const [gateExam, setGateExam] = useState<CbtExam | null>(null);
  const [gateNisn, setGateNisn] = useState(student?.nisn ?? '');
  const [gateFullName, setGateFullName] = useState(student?.name ?? '');
  const [gatePassword, setGatePassword] = useState('');
  const [gateToken, setGateToken] = useState(initialCbtToken ?? '');
  const [gateBusy, setGateBusy] = useState(false);

  // Homework submission drafts
  const [hwDrafts, setHwDrafts] = useState<Record<string, string>>({});
  const [hwNotice, setHwNotice] = useState<string | null>(null);

  // Structured WhatsApp & Message Directory Form
  const [msgCategory, setMsgCategory] = useState<MessageCategory>('Izin Tidak Masuk');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgNotice, setMsgNotice] = useState<string | null>(null);
  const [lastDispatchedWaUrl, setLastDispatchedWaUrl] = useState<string | null>(null);
  const [lastDispatchedSubject, setLastDispatchedSubject] = useState<string | null>(null);

  // Sync NISN & Name defaults when student changes
  useEffect(() => {
    if (student) {
      setGateNisn(student.nisn);
      setGateFullName(student.name);
    }
  }, [student]);

  const enterFullscreenSafe = useCallback(() => {
    try {
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        void el.requestFullscreen().catch(() => {
          // Headless/iframe environments may decline Fullscreen API; full-viewport fixed lock remains enforced
        });
      }
    } catch {
      // Ignore fullscreen browser restriction errors
    }
  }, []);

  const exitFullscreenSafe = useCallback(() => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore
    }
  }, []);

  const launchLockedExam = useCallback(
    (exam: CbtExam) => {
      isSubmittingRef.current = false;
      setActiveExam(exam);
      setGateExam(null);
      setAnswers({});
      setRemainingSeconds(exam.durationMinutes * 60);
      setExitAttempts(0);
      setLockViolationVisible(false);
      setConfirmFinishStep(false);
      setCbtNotice(null);
      setCbtError(null);
      setPortalTab('cbt');
      enterFullscreenSafe();
    },
    [enterFullscreenSafe]
  );

  // Auto-launch exam when authenticated directly from LoginGateView with CBT token
  useEffect(() => {
    if (!autoStartExam) return;
    launchLockedExam(autoStartExam);
    onAutoStartHandled?.();
  }, [autoStartExam, launchLockedExam, onAutoStartHandled]);

  const finishAndSubmitExam = useCallback(() => {
    if (!activeExam || !student || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    const examQuestions = activeExam.questionIds
      .map((id) => questions.find((q) => q.id === id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    const result = gradeCbtAttempt(examQuestions, answers);
    const submission: CbtSubmission = {
      id: `sub-${Date.now()}`,
      examId: activeExam.id,
      studentId: student.id,
      studentNisn: student.nisn,
      studentName: student.name,
      rombel: student.rombel,
      answers,
      score: result.score,
      correctCount: result.correctCount,
      totalQuestions: result.totalQuestions,
      exitAttempts,
      submittedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    onSubmitCbt(submission);
    setActiveExam(null);
    setLockViolationVisible(false);
    setConfirmFinishStep(false);
    exitFullscreenSafe();
    setCbtNotice(
      `Ujian "${activeExam.title}" telah diselesaikan & dikumpulkan. Skor Anda: ${result.score} (${result.correctCount}/${result.totalQuestions} benar).`
    );
  }, [activeExam, student, questions, answers, exitAttempts, onSubmitCbt, exitFullscreenSafe]);

  // Countdown timer — auto-submits when time runs out
  useEffect(() => {
    if (!activeExam) return;
    if (remainingSeconds <= 0) {
      finishAndSubmitExam();
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSeconds((sec) => (sec > 0 ? sec - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeExam, remainingSeconds, finishAndSubmitExam]);

  // Fullscreen & Tab-Switch Lock Enforcement during active CBT exam
  useEffect(() => {
    if (!activeExam) return;

    const handleFullscreenChange = () => {
      if (!isSubmittingRef.current && !document.fullscreenElement) {
        setExitAttempts((n) => n + 1);
        setLockViolationVisible(true);
      }
    };

    const handleVisibilityChange = () => {
      if (!isSubmittingRef.current && document.hidden) {
        setExitAttempts((n) => n + 1);
        setLockViolationVisible(true);
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isSubmittingRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmittingRef.current) {
        setExitAttempts((n) => n + 1);
        setLockViolationVisible(true);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeExam]);

  if (!student) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-700">
        Data siswa tidak ditemukan pada sekolah ini.
      </div>
    );
  }

  const activeSemesterNum = classMeta.semester === 'Ganjil' ? 1 : 2;
  const semesterTps = tps.filter((t) => t.semester === activeSemesterNum);
  const grade = calculateStudentFinalGrade(student, semesterTps, classMeta.kktp);
  const att = calculateAttendanceSummary(student.id, student.rombel, attendance);
  const raporDesc = generateRaporDescription(student, semesterTps, classMeta.kktp);

  const availableExams = cbtExams.filter((e) => e.status === 'active');
  const myCbtSubs = cbtSubmissions.filter(
    (s) => s.studentId === student.id || s.studentNisn === student.nisn
  );
  const myHwSubs = homeworkSubmissions.filter((s) => s.studentId === student.id);
  const myMessages = messages.filter(
    (m) => m.studentId === student.id || m.studentNisn === student.nisn
  );
  const rombelHomeworks = homeworks.filter(
    (h) => h.rombel === student.rombel || h.rombel === classMeta.activeRombel
  );

  const handleOpenExamGate = (exam: CbtExam) => {
    setGateExam(exam);
    setGateToken(exam.token);
    setGateNisn(student.nisn);
    setGateFullName(student.name);
    setGatePassword('');
    setCbtError(null);
    setCbtNotice(null);
  };

  const handleVerifyAndStartCbt = async (e: FormEvent) => {
    e.preventDefault();
    setCbtError(null);

    const tokenToUse = (gateExam?.token || gateToken).trim().toUpperCase();
    if (!gateNisn.trim() || !gateFullName.trim() || !gatePassword.trim() || !tokenToUse) {
      setCbtError('Lengkapi NISN, Nama Lengkap, Password, dan Token Ujian CBT.');
      return;
    }

    setGateBusy(true);
    try {
      const resp = await fetch('/api/cbt/verify-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nisn: gateNisn.trim(),
          fullName: gateFullName.trim(),
          password: gatePassword,
          examToken: tokenToUse,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setCbtError(data.error || 'Verifikasi NISN, Nama Lengkap, atau Password gagal.');
        return;
      }
      const verifiedExam = (data.exam as CbtExam) ?? gateExam;
      if (verifiedExam) {
        setGatePassword('');
        launchLockedExam(verifiedExam);
      }
    } catch {
      setCbtError('Tidak dapat terhubung ke server verifikasi CBT.');
    } finally {
      setGateBusy(false);
    }
  };

  const handleSendHomework = (homeworkId: string) => {
    const answerText = (hwDrafts[homeworkId] ?? '').trim();
    if (!answerText) return;
    const submission: HomeworkSubmission = {
      id: `hwsub-${Date.now()}`,
      homeworkId,
      studentId: student.id,
      studentName: student.name,
      rombel: student.rombel,
      answerText,
      status: 'submitted',
      submittedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    onSubmitHomework(submission);
    setHwDrafts((prev) => ({ ...prev, [homeworkId]: '' }));
    setHwNotice('Jawaban PR berhasil dikumpulkan ke guru.');
    setTimeout(() => setHwNotice(null), 3200);
  };

  const handleSubmitStructuredMessage = (e: FormEvent) => {
    e.preventDefault();
    if (!msgSubject.trim() || !msgBody.trim()) {
      setMsgNotice('Perihal dan inti pesan wajib diisi sebelum dikirim.');
      return;
    }

    const teacherWaNum = profile.teacherWa || '081234567890';
    const waUrl = buildStructuredWhatsAppLink({
      phoneRaw: teacherWaNum,
      studentName: student.name,
      studentNisn: student.nisn,
      rombel: student.rombel,
      schoolName: profile.schoolName,
      category: msgCategory,
      subject: msgSubject.trim(),
      body: msgBody.trim(),
    });

    const newMsg: StudentMessage = {
      id: `msg-${Date.now()}`,
      schoolId: state.schoolId,
      studentId: student.id,
      studentNisn: student.nisn,
      studentName: student.name,
      rombel: student.rombel,
      waliKelasName: profile.teacherName,
      waliKelasWa: teacherWaNum,
      category: msgCategory,
      subject: msgSubject.trim(),
      body: msgBody.trim(),
      sentAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'terkirim',
    };

    onSendMessage(newMsg);
    setLastDispatchedWaUrl(waUrl);
    setLastDispatchedSubject(newMsg.subject);
    setMsgSubject('');
    setMsgBody('');
    setMsgNotice(
      `Pesan "${newMsg.subject}" berhasil dicatat di Direktori Pesan Siswa & Wali Kelas. Klik tombol WhatsApp di bawah untuk langsung meneruskan ke ${profile.teacherName}.`
    );
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const answeredCount = activeExam
    ? activeExam.questionIds.filter((qId) => (answers[qId] ?? '').trim().length > 0).length
    : 0;

  // =========================================================================
  // LOCKED FULLSCREEN CBT EXAM OVERLAY (NO EXIT UNTIL SUBMITTED)
  // =========================================================================
  if (activeExam) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Ujian CBT Terkunci: ${activeExam.title}`}
        className="fixed inset-0 z-[9999] overflow-y-auto bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 p-4 sm:p-6 lg:p-8"
      >
        {/* Blocking Violation Overlay if Student Exits Fullscreen or Switches Tab */}
        {lockViolationVisible && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
            <div className="w-full max-w-md rounded-3xl border border-rose-400/50 bg-white p-6 shadow-2xl space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Mode Layar Penuh CBT Terkunci
              </h2>
              <p className="text-xs text-slate-700 leading-relaxed">
                Anda terdeteksi keluar dari layar penuh atau berpindah jendela. Selama ujian CBT berlangsung, jendela tidak dapat ditutup sebelum ujian diselesaikan. Percobaan keluar tercatat:{' '}
                <strong className="font-mono-num text-rose-700">{exitAttempts} kali</strong>.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    enterFullscreenSafe();
                    setLockViolationVisible(false);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <Maximize2 className="h-4 w-4" />
                  Kembali ke Layar Penuh &amp; Lanjutkan Ujian
                </button>
                <button
                  type="button"
                  onClick={finishAndSubmitExam}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Selesaikan &amp; Kumpulkan Ujian Sekarang
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-4xl space-y-5 pb-12">
          {/* Sticky Locked Exam Header — NO Close/Back Button */}
          <div className="glass-panel sticky top-0 z-20 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border-blue-400/40 shadow-md">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
                <Lock className="h-3.5 w-3.5" />
                MODE UJIAN CBT LAYAR PENUH TERKUNCI
              </div>
              <h1 className="text-lg font-bold text-slate-900 truncate mt-0.5">
                {activeExam.title}
              </h1>
              <div className="text-xs text-slate-600 font-mono-num">
                Peserta: <strong className="text-slate-900">{student.name}</strong> · NISN{' '}
                {student.nisn} · Kelas {student.rombel}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="text-[11px] font-semibold text-slate-600">Terjawab</div>
                <div className="font-mono-num text-sm font-bold text-slate-900">
                  {answeredCount}/{activeExam.questionIds.length} Soal
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold font-mono-num text-white">
                <Clock className="h-4 w-4 text-emerald-400" />
                {formatTimer(remainingSeconds)}
              </div>
            </div>
          </div>

          {exitAttempts > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/95 px-4 py-2.5 text-xs font-semibold text-amber-900 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                Tercatat {exitAttempts} percobaan keluar layar penuh. Catatan ini akan dikirim ke guru bersama hasil ujian.
              </span>
              <button
                type="button"
                onClick={enterFullscreenSafe}
                className="rounded-lg bg-amber-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-800 whitespace-nowrap"
              >
                Aktifkan Layar Penuh
              </button>
            </div>
          )}

          {/* Exam Questions */}
          <div className="space-y-4">
            {activeExam.questionIds.map((qId, idx) => {
              const q = questions.find((item) => item.id === qId);
              if (!q) return null;
              return (
                <div
                  key={q.id}
                  className="glass-panel rounded-2xl p-5 space-y-3"
                >
                  <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                    <span className="font-mono-num text-blue-700 mr-2">{idx + 1}.</span>
                    {q.stem}
                  </div>
                  {q.imageDataUrl && (
                    <figure className="pl-5 space-y-1">
                      <img
                        src={q.imageDataUrl}
                        alt={q.imageCaption || `Gambar soal ${idx + 1}`}
                        className="max-h-72 max-w-full rounded-xl border border-slate-200 bg-white object-contain p-1.5"
                      />
                      {q.imageCaption && (
                        <figcaption className="text-[11px] italic text-slate-600">
                          {q.imageCaption}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  {q.type === 'PG' && q.options && q.options.length > 0 ? (
                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const letter = opt.trim().charAt(0).toUpperCase();
                        const picked = answers[q.id] === letter;
                        return (
                          <label
                            key={opt}
                            className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition-colors ${
                              picked
                                ? 'border-blue-600 bg-blue-50 font-semibold text-blue-900'
                                : 'border-slate-200 bg-white/90 hover:bg-white text-slate-800'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q-${q.id}`}
                              checked={picked}
                              onChange={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: letter }))
                              }
                              className="h-4 w-4 text-blue-700"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <textarea
                      rows={3}
                      value={answers[q.id] ?? ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="Ketik jawaban singkat Anda di sini..."
                      className="glass-input w-full rounded-xl p-3 text-sm"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Locked Footer — Only Finish & Submit can exit */}
          <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border-blue-300/60">
            <div className="text-xs text-slate-700 max-w-md">
              <strong className="text-slate-900">Aturan Ujian:</strong> Jendela ujian tetap terkunci dalam mode layar penuh sampai Anda menyelesaikan dan mengumpulkan jawaban.
            </div>

            {!confirmFinishStep ? (
              <button
                type="button"
                onClick={() => setConfirmFinishStep(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" />
                Selesai &amp; Kumpulkan Ujian
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-900">
                  Yakin kumpulkan ({answeredCount}/{activeExam.questionIds.length} terjawab)?
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmFinishStep(false)}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cek Lagi
                </button>
                <button
                  type="button"
                  onClick={finishAndSubmitExam}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Ya, Kumpulkan &amp; Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STANDARD MINIMALIST STUDENT PORTAL VIEW
  // =========================================================================
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Minimalist Student Greeting Card */}
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-white shrink-0">
            <UserCircle2 className="h-7 w-7" />
          </div>
          <div>
            <div className="text-xs font-semibold text-blue-700">
              Portal Siswa · {profile.schoolName}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Halo, {student.name}
            </h1>
            <div className="text-xs text-slate-600 font-mono-num">
              NISN {student.nisn} · NIS {student.nis} · Kelas {student.rombel} · Wali Kelas:{' '}
              {profile.teacherName}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isLockedStudentRole && onSelectStudent && students.length > 1 && (
            <>
              <label htmlFor="admin-student-picker" className="sr-only">
                Inspeksi Profil Siswa
              </label>
              <select
                id="admin-student-picker"
                value={student.id}
                onChange={(e) => onSelectStudent(e.target.value)}
                className="glass-input rounded-xl px-3 py-2 text-xs font-semibold"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.rombel})
                  </option>
                ))}
              </select>
            </>
          )}

          <button
            type="button"
            onClick={() => setPortalTab('pesan')}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4" />
            Kirim Pesan / WA Wali Kelas
          </button>
        </div>
      </div>

      {/* Minimalist 3-Metric Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-600">Nilai Akhir Sementara</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono-num text-slate-900">
              {grade.finalScore}
            </span>
            <span className="text-sm font-bold text-blue-700">Predikat {grade.predicate}</span>
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {grade.isComplete ? 'Tuntas di atas KKTP' : 'Perlu pendampingan tambahan'}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-600">Kehadiran Semester Ini</div>
          <div className="mt-1.5 text-3xl font-bold font-mono-num text-emerald-700">
            {att.percentage}%
          </div>
          <div className="mt-1 text-xs text-slate-600 font-mono-num">
            Hadir {att.hadir} · Sakit {att.sakit} · Izin {att.izin} · Alpa {att.alpa}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-600">CBT, PR &amp; Pesan</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-blue-700">
            {availableExams.length} CBT · {rombelHomeworks.length} PR
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {myCbtSubs.length} ujian selesai · {myMessages.length} pesan tercatat
          </div>
        </div>
      </div>

      {/* Minimalist Navigation Tabs */}
      <div className="glass-panel rounded-2xl p-2 inline-flex flex-wrap gap-1.5" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={portalTab === 'laporan'}
          onClick={() => setPortalTab('laporan')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            portalTab === 'laporan'
              ? 'bg-blue-700 text-white shadow-sm'
              : 'text-slate-700 hover:bg-white/75'
          }`}
        >
          <Award className="h-4 w-4" />
          Laporan Nilai &amp; Absen
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={portalTab === 'cbt'}
          onClick={() => setPortalTab('cbt')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            portalTab === 'cbt'
              ? 'bg-blue-700 text-white shadow-sm'
              : 'text-slate-700 hover:bg-white/75'
          }`}
        >
          <Laptop className="h-4 w-4" />
          Ujian CBT ({availableExams.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={portalTab === 'pr'}
          onClick={() => setPortalTab('pr')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            portalTab === 'pr'
              ? 'bg-blue-700 text-white shadow-sm'
              : 'text-slate-700 hover:bg-white/75'
          }`}
        >
          <BookOpenCheck className="h-4 w-4" />
          Kerjakan PR ({rombelHomeworks.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={portalTab === 'pesan'}
          onClick={() => setPortalTab('pesan')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            portalTab === 'pesan'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-700 hover:bg-white/75'
          }`}
        >
          <MessageSquareText className="h-4 w-4" />
          Pesan &amp; WA Wali Kelas ({myMessages.length})
        </button>
      </div>

      {/* TAB 1: LAPORAN NILAI & ABSEN */}
      {portalTab === 'laporan' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-panel rounded-2xl p-6 lg:col-span-7 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Rincian Nilai {classMeta.subject}
            </h2>

            <div className="space-y-2">
              {semesterTps.map((tp) => {
                const score = student.tpScores[tp.id] ?? 0;
                return (
                  <div
                    key={tp.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-900/10 bg-white/75 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-blue-700">TP {tp.code}</div>
                      <div className="text-sm font-semibold text-slate-900 truncate">{tp.title}</div>
                    </div>
                    <div className="font-mono-num text-base font-bold text-slate-900 shrink-0">
                      {score}
                    </div>
                  </div>
                );
              })}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl border border-slate-900/10 bg-white/75 p-3 text-center">
                  <div className="text-xs text-slate-600">Nilai STS</div>
                  <div className="text-xl font-bold font-mono-num text-slate-900">
                    {student.stsScore}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-900/10 bg-white/75 p-3 text-center">
                  <div className="text-xs text-slate-600">Nilai SAS</div>
                  <div className="text-xl font-bold font-mono-num text-slate-900">
                    {student.sasScore}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/75 p-4 text-xs text-slate-800 leading-relaxed">
              <div className="font-bold text-blue-900 mb-1">Catatan Capaian Kompetensi Rapor</div>
              {raporDesc}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6 lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-emerald-700">
                <MessageCircle className="h-5 w-5" />
                <h2 className="text-base font-bold text-slate-900">
                  Kirim Pesan Resmi ke Wali Kelas
                </h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Perlu mengirim izin tidak masuk, kabar sakit, atau pertanyaan tugas ke{' '}
                <strong>{profile.teacherName}</strong>? Isi form perihal dan inti pesan — pesan
                akan langsung terkirim ke WhatsApp Wali Kelas serta tersimpan di Direktori Pesan
                Siswa &amp; Wali Kelas.
              </p>
              <div className="rounded-xl border border-slate-900/10 bg-white/75 p-3.5 text-xs text-slate-700 space-y-1">
                <div className="font-bold text-slate-900">
                  Pesan Terakhir Anda ({myMessages.length})
                </div>
                {myMessages[0] ? (
                  <>
                    <div className="font-semibold text-blue-700">
                      [{myMessages[0].category}] {myMessages[0].subject}
                    </div>
                    <div className="text-slate-600 line-clamp-2">{myMessages[0].body}</div>
                  </>
                ) : (
                  <div className="text-slate-500">Belum ada riwayat pesan terkirim.</div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPortalTab('pesan')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              <MessageSquareText className="h-4 w-4" />
              Buka Form Pesan &amp; Direktori WA
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: UJIAN CBT WITH NISN + FULL NAME + PASSWORD VERIFICATION GATE */}
      {portalTab === 'cbt' && (
        <div className="space-y-4">
          {cbtNotice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/95 px-4 py-3 text-sm font-semibold text-emerald-800">
              {cbtNotice}
            </div>
          )}

          {cbtError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/95 px-4 py-3 text-sm font-semibold text-rose-800">
              {cbtError}
            </div>
          )}

          {/* CBT Verification Gate Form (NISN + Nama Lengkap + Password + Token) */}
          {gateExam ? (
            <div className="glass-panel rounded-2xl p-6 max-w-xl mx-auto space-y-4 border-blue-400/60">
              <div className="flex items-start justify-between gap-3 border-b border-slate-900/10 pb-3">
                <div>
                  <div className="text-xs font-bold text-blue-700 flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" />
                    Verifikasi Peserta CBT Layar Penuh
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">{gateExam.title}</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Durasi {gateExam.durationMinutes} menit · {gateExam.questionIds.length} soal.
                    Setelah mulai, jendela terkunci dalam layar penuh hingga ujian dikumpulkan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGateExam(null)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
              </div>

              <form onSubmit={handleVerifyAndStartCbt} className="space-y-3">
                <div>
                  <label htmlFor="cbt-gate-nisn" className="block text-xs font-semibold text-slate-700 mb-1">
                    NISN Peserta
                  </label>
                  <input
                    id="cbt-gate-nisn"
                    type="text"
                    required
                    value={gateNisn}
                    onChange={(e) => setGateNisn(e.target.value)}
                    placeholder="Contoh: 0092607001"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label htmlFor="cbt-gate-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Lengkap (sesuai data sekolah)
                  </label>
                  <input
                    id="cbt-gate-name"
                    type="text"
                    required
                    value={gateFullName}
                    onChange={(e) => setGateFullName(e.target.value)}
                    placeholder="Contoh: Andi Pratama"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="cbt-gate-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                    Password Ujian CBT
                  </label>
                  <input
                    id="cbt-gate-pass"
                    type="password"
                    required
                    value={gatePassword}
                    onChange={(e) => setGatePassword(e.target.value)}
                    placeholder="Masukkan password akun siswa Anda"
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="cbt-gate-token" className="block text-xs font-semibold text-slate-700 mb-1">
                    Token Ujian CBT
                  </label>
                  <input
                    id="cbt-gate-token"
                    type="text"
                    required
                    value={gateToken}
                    onChange={(e) => setGateToken(e.target.value.toUpperCase())}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-mono-num uppercase"
                  />
                </div>

                <button
                  type="submit"
                  disabled={gateBusy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <Maximize2 className="h-4 w-4" />
                  Verifikasi &amp; Mulai Ujian Layar Penuh
                </button>
              </form>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="glass-panel rounded-2xl p-6 lg:col-span-7 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Ujian CBT Tersedia (Mode Layar Penuh Terkunci)
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Sebelum mengerjakan, verifikasi NISN, Nama Lengkap, dan Password Anda. Saat ujian dimulai, jendela menjadi layar penuh dan tidak dapat ditutup sampai selesai.
                  </p>
                </div>

                <div className="space-y-3">
                  {availableExams.map((exam) => {
                    const existing = myCbtSubs.find((s) => s.examId === exam.id);
                    return (
                      <div
                        key={exam.id}
                        className="rounded-xl border border-slate-900/10 bg-white/80 p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-slate-900">{exam.title}</div>
                          <div className="text-xs text-slate-600 font-mono-num mt-0.5">
                            Token: <strong>{exam.token}</strong> · {exam.questionIds.length} soal ·{' '}
                            {exam.durationMinutes} menit
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenExamGate(exam)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          {existing
                            ? `Kerjakan Ulang (Skor ${existing.score})`
                            : 'Mulai Ujian Layar Penuh'}
                        </button>
                      </div>
                    );
                  })}
                  {availableExams.length === 0 && (
                    <p className="text-xs text-slate-600">
                      Belum ada paket ujian CBT aktif saat ini.
                    </p>
                  )}
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6 lg:col-span-5 space-y-3">
                <h2 className="text-base font-bold text-slate-900">Riwayat Nilai CBT Saya</h2>
                {myCbtSubs.length === 0 ? (
                  <p className="text-xs text-slate-600">Belum ada ujian CBT yang diselesaikan.</p>
                ) : (
                  <div className="space-y-2.5">
                    {myCbtSubs.map((sub) => {
                      const title = cbtExams.find((e) => e.id === sub.examId)?.title ?? sub.examId;
                      return (
                        <div
                          key={sub.id}
                          className="rounded-xl border border-slate-900/10 bg-white/80 p-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-xs font-bold text-slate-900">{title}</div>
                            <div className="text-[11px] text-slate-600 font-mono-num">
                              {sub.submittedAt} · Benar {sub.correctCount}/{sub.totalQuestions}
                              {sub.exitAttempts && sub.exitAttempts > 0
                                ? ` · Keluar layar penuh: ${sub.exitAttempts}x`
                                : ''}
                            </div>
                          </div>
                          <div className="text-xl font-bold font-mono-num text-blue-700">
                            {sub.score}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: KERJAKAN & KUMPULKAN PR */}
      {portalTab === 'pr' && (
        <div className="space-y-4">
          {hwNotice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/95 px-4 py-2.5 text-sm font-semibold text-emerald-800">
              {hwNotice}
            </div>
          )}

          {rombelHomeworks.map((hw) => {
            const existing = myHwSubs.find((s) => s.homeworkId === hw.id);
            return (
              <div key={hw.id} className="glass-panel rounded-2xl p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-blue-700">
                      {hw.subject} · Tenggat {hw.dueDate}
                    </div>
                    <h2 className="text-base font-bold text-slate-900">{hw.title}</h2>
                  </div>
                  {existing && (
                    <span className="text-xs font-bold text-emerald-700">
                      {existing.status === 'graded'
                        ? `Sudah Dinilai: ${existing.grade}`
                        : 'Sudah Dikumpulkan'}
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{hw.description}</p>

                {existing ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-4 space-y-2 text-xs">
                    <div className="font-bold text-emerald-900">
                      Jawaban Anda ({existing.submittedAt}):
                    </div>
                    <div className="text-slate-800 whitespace-pre-line">{existing.answerText}</div>
                    {existing.teacherFeedback && (
                      <div className="pt-1 border-t border-emerald-200 text-emerald-900">
                        <strong>Catatan Guru:</strong> {existing.teacherFeedback}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <textarea
                      rows={3}
                      value={hwDrafts[hw.id] ?? ''}
                      onChange={(e) =>
                        setHwDrafts((prev) => ({ ...prev, [hw.id]: e.target.value }))
                      }
                      placeholder="Tuliskan jawaban PR Anda secara lengkap di sini..."
                      className="glass-input w-full rounded-xl p-3 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendHomework(hw.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Kumpulkan PR
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: FORM PESAN WA WALI KELAS & DIREKTORI PESAN SISWA */}
      {portalTab === 'pesan' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Structured Message Form */}
          <form
            onSubmit={handleSubmitStructuredMessage}
            className="glass-panel rounded-2xl p-6 lg:col-span-5 space-y-4"
          >
            <div className="border-b border-slate-900/10 pb-3">
              <div className="flex items-center gap-2 text-emerald-700">
                <MessageCircle className="h-5 w-5" />
                <h2 className="text-base font-bold text-slate-900">
                  Form Pesan &amp; WA ke Wali Kelas
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Tujuan: <strong>{profile.teacherName}</strong> ({profile.schoolName}). Semua pesan tercatat otomatis di direktori siswa dan wali kelas.
              </p>
            </div>

            {msgNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/95 p-3 text-xs font-semibold text-emerald-800 space-y-2">
                <div>{msgNotice}</div>
                {lastDispatchedWaUrl && (
                  <a
                    href={lastDispatchedWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Kirim &ldquo;{lastDispatchedSubject}&rdquo; ke WhatsApp Sekarang
                  </a>
                )}
              </div>
            )}

            <div>
              <label htmlFor="msg-cat" className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis / Kategori Pesan
              </label>
              <select
                id="msg-cat"
                value={msgCategory}
                onChange={(e) => setMsgCategory(e.target.value as MessageCategory)}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-medium"
              >
                {MESSAGE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="msg-subject" className="block text-xs font-semibold text-slate-700 mb-1">
                Perihal / Judul Singkat
              </label>
              <input
                id="msg-subject"
                type="text"
                required
                value={msgSubject}
                onChange={(e) => setMsgSubject(e.target.value)}
                placeholder="Contoh: Izin tidak masuk karena acara keluarga"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="msg-body" className="block text-xs font-semibold text-slate-700 mb-1">
                Inti Pesan
              </label>
              <textarea
                id="msg-body"
                rows={4}
                required
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Tuliskan keterangan lengkap (tanggal izin, alasan, atau pertanyaan Anda)..."
                className="glass-input w-full rounded-xl p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Send className="h-4 w-4" />
              Catat ke Direktori &amp; Siapkan Kirim WA
            </button>
          </form>

          {/* Student Message Directory */}
          <div className="glass-panel rounded-2xl p-6 lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Direktori Pesan Saya ({myMessages.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Seluruh pesan yang Anda kirim beserta balasan dari Wali Kelas tersimpan di sini.
                </p>
              </div>
            </div>

            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {myMessages.map((msg) => {
                const replayWaUrl = buildStructuredWhatsAppLink({
                  phoneRaw: msg.waliKelasWa || profile.teacherWa || '081234567890',
                  studentName: msg.studentName,
                  studentNisn: msg.studentNisn,
                  rombel: msg.rombel,
                  schoolName: profile.schoolName,
                  category: msg.category,
                  subject: msg.subject,
                  body: msg.body,
                });

                return (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-slate-900/10 bg-white/80 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-blue-700">[{msg.category}]</div>
                        <div className="text-sm font-bold text-slate-900">{msg.subject}</div>
                        <div className="text-[11px] text-slate-500 font-mono-num">
                          Kepada {msg.waliKelasName} · {msg.sentAt}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          msg.status === 'dibalas'
                            ? 'text-emerald-700'
                            : msg.status === 'dibaca'
                              ? 'text-blue-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {msg.status === 'dibalas'
                          ? 'Dibalas Wali Kelas'
                          : msg.status === 'dibaca'
                            ? 'Dibaca Wali Kelas'
                            : 'Terkirim'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                      {msg.body}
                    </div>

                    {msg.waliReply && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-950">
                        <div className="font-bold text-emerald-800 mb-0.5">
                          Balasan {msg.waliKelasName} ({msg.repliedAt || 'tercatat'}):
                        </div>
                        <div>{msg.waliReply}</div>
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      <a
                        href={replayWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Buka di WhatsApp
                      </a>
                    </div>
                  </div>
                );
              })}

              {myMessages.length === 0 && (
                <div className="py-10 text-center text-xs text-slate-500">
                  Belum ada pesan yang Anda kirim ke Wali Kelas. Gunakan formulir di samping untuk mengirim izin atau pertanyaan.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
