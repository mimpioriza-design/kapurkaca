import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Calendar,
  CalendarRange,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Cloud,
  Database,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderCheck,
  GraduationCap,
  KeyRound,
  Laptop,
  LayoutGrid,
  Layers,
  ListChecks,
  LogOut,
  Menu,
  MessageSquareText,
  NotebookPen,
  Printer,
  QrCode,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type {
  AppState,
  AttendanceRollupFilter,
  AttendanceStatus,
  AuthSession,
  CbtExam,
  CbtSubmission,
  ClassMeta,
  ExamBundleTab,
  HomeworkSubmission,
  HomeworkTask,
  LearningObjective,
  LkpdContent,
  ModulAjarContent,
  ModuleId,
  QuestionItem,
  RoleAccount,
  SchoolProfile,
  SignatoryMode,
  Student,
  StudentMessage,
  TeachingJournalEntry,
  UserRole,
} from './types/admin';
import { createInitialAppState, createSeedStudents } from './data/presets';
import { createParallelRombels } from './utils/calculations';
import {
  auth,
  signInWithGoogle,
  signOutAccount,
  syncSchoolSnapshotToCloud,
  testConnection,
} from './lib/firebase';
import { LoginGateView } from './components/LoginGateView';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { TeacherAiDrawer } from './components/TeacherAiDrawer';
import { DashboardOverview } from './components/modules/DashboardOverview';
import { ClassSetupView } from './components/modules/ClassSetupView';
import { PlanningView } from './components/modules/PlanningView';
import { TeachingKitView } from './components/modules/TeachingKitView';
import { DailyClassView } from './components/modules/DailyClassView';
import { ExamAssessmentView } from './components/modules/ExamAssessmentView';
import { ReportSupervisionView } from './components/modules/ReportSupervisionView';
import { QrAttendanceView } from './components/modules/QrAttendanceView';
import { StudentDatabaseView } from './components/modules/StudentDatabaseView';
import { MultiSchoolRoleView } from './components/modules/MultiSchoolRoleView';
import { PrincipalDashboardView } from './components/modules/PrincipalDashboardView';
import { CbtHomeworkView } from './components/modules/CbtHomeworkView';
import { StudentPortalView } from './components/modules/StudentPortalView';
import { MessageDirectoryView } from './components/modules/MessageDirectoryView';

const CORE_ADMIN_EMAIL = 'mimpioriza@gmail.com';

interface NavGroup {
  label: string;
  roles: UserRole[];
  items: Array<{ id: ModuleId; label: string; icon: typeof LayoutGrid; roles?: UserRole[] }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Utama',
    roles: ['super_admin', 'kepala_sekolah', 'guru'],
    items: [
      { id: 'beranda', label: 'Ringkasan', icon: LayoutGrid, roles: ['super_admin', 'guru'] },
      { id: 'dashboard-kepsek', label: 'Dashboard Kepsek', icon: BarChart3, roles: ['super_admin', 'kepala_sekolah', 'guru'] },
      { id: 'manajemen-sekolah', label: 'Akun & Password', icon: KeyRound, roles: ['super_admin'] },
      { id: 'data-kelas', label: 'Data Kelas & Mapel', icon: GraduationCap, roles: ['super_admin', 'guru'] },
      { id: 'template-sekolah', label: 'Kop Surat & TTD', icon: SlidersHorizontal, roles: ['super_admin', 'kepala_sekolah', 'guru'] },
    ],
  },
  {
    label: 'Siswa, Absen & CBT',
    roles: ['super_admin', 'kepala_sekolah', 'guru'],
    items: [
      { id: 'rekap-absensi', label: 'Absensi QR & Rekap', icon: QrCode, roles: ['super_admin', 'kepala_sekolah', 'guru'] },
      { id: 'database-siswa', label: 'Database Siswa', icon: Database, roles: ['super_admin', 'kepala_sekolah', 'guru'] },
      { id: 'cbt-ujian', label: 'CBT Ujian Online', icon: Laptop, roles: ['super_admin', 'guru'] },
      { id: 'pr-tugas', label: 'PR & Tugas Siswa', icon: BookOpenCheck, roles: ['super_admin', 'guru'] },
      { id: 'direktori-pesan', label: 'Direktori Pesan WA', icon: MessageSquareText, roles: ['super_admin', 'kepala_sekolah', 'guru'] },
    ],
  },
  {
    label: 'Perangkat Ajar',
    roles: ['super_admin', 'guru'],
    items: [
      { id: 'cp-tp', label: 'CP dan TP', icon: ListChecks },
      { id: 'atp', label: 'ATP', icon: Layers },
      { id: 'prota', label: 'Prota', icon: Calendar },
      { id: 'promes', label: 'Promes', icon: CalendarRange },
      { id: 'silabus', label: 'Silabus', icon: ScrollText },
      { id: 'modul-ajar', label: 'Modul Ajar / RPP', icon: BookOpen },
      { id: 'lkpd', label: 'LKPD', icon: ClipboardList },
      { id: 'soal-harian', label: 'Soal Harian & Kuis', icon: FileText },
      { id: 'asesmen-sumatif', label: 'Asesmen Sumatif', icon: ClipboardCheck },
      { id: 'soal-sts-sas', label: 'Soal STS & SAS', icon: FileCheck2 },
    ],
  },
  {
    label: 'Nilai, Jurnal & Rapor',
    roles: ['super_admin', 'kepala_sekolah', 'guru'],
    items: [
      { id: 'daftar-nilai', label: 'Daftar Nilai', icon: FileSpreadsheet, roles: ['super_admin', 'kepala_sekolah', 'guru'] },
      { id: 'presensi', label: 'Presensi Harian', icon: Users, roles: ['super_admin', 'guru'] },
      { id: 'jurnal', label: 'Jurnal Mengajar', icon: NotebookPen, roles: ['super_admin', 'guru'] },
      { id: 'deskripsi-rapor', label: 'Deskripsi Rapor', icon: CheckSquare, roles: ['super_admin', 'guru'] },
      { id: 'rekap-rapor', label: 'Rekap Nilai Rapor', icon: FileSpreadsheet, roles: ['super_admin', 'kepala_sekolah', 'guru'] },
      { id: 'supervisi', label: 'Paket Supervisi', icon: FolderCheck, roles: ['super_admin', 'kepala_sekolah', 'guru'] },
    ],
  },
];

const ROLE_DISPLAY: Record<UserRole, string> = {
  super_admin: 'Admin Inti',
  kepala_sekolah: 'Kepala Sekolah',
  guru: 'Guru / Wali Kelas',
  siswa: 'Siswa',
};

export default function App() {
  // Authentication session strictly kept in JS memory + HttpOnly server cookie (never localStorage/sessionStorage)
  const [session, setSession] = useState<AuthSession | null>(null);
  const [sessionChecking, setSessionChecking] = useState(true);
  const [school, setSchool] = useState<AppState | null>(null);
  const [accounts, setAccounts] = useState<RoleAccount[]>([]);
  const [activeStudentId, setActiveStudentId] = useState<string>('');
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  const [activeModule, setActiveModule] = useState<ModuleId>('beranda');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedTpId, setSelectedTpId] = useState<string>('');
  const [examTab, setExamTab] = useState<ExamBundleTab>('kisi-kisi');
  const [examFilter, setExamFilter] = useState<'sumatif' | 'sts' | 'sas' | 'all-semester'>('all-semester');
  const [printModalDoc, setPrintModalDoc] = useState<ModuleId | null>(null);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  const [initialCbtToken, setInitialCbtToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('cbt');
  });
  const [autoStartExam, setAutoStartExam] = useState<CbtExam | null>(null);

  const [attendanceFilter, setAttendanceFilter] = useState<AttendanceRollupFilter>({
    mode: 'semester',
    month: '2026-09',
    year: '2026',
    startDate: '2026-07-01',
    endDate: '2026-12-31',
    semester: 'Ganjil',
  });

  // Firebase Auth + Cloud Sync state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return () => unsub();
  }, []);

  const loadWorkspace = useCallback(async (authSession: AuthSession) => {
    setWorkspaceLoading(true);
    try {
      const resp = await fetch('/api/workspace', {
        headers: { Authorization: `Bearer ${authSession.token}` },
      });
      if (!resp.ok) {
        setSession(null);
        return;
      }
      const data = (await resp.json()) as {
        schools: AppState[];
        accounts: RoleAccount[];
      };
      const primary = data.schools[0] ?? null;
      setSchool(primary);
      setAccounts(data.accounts);
      if (primary) {
        setActiveStudentId(authSession.studentId ?? primary.students[0]?.id ?? '');
      }
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  const handleAuthenticated = useCallback(
    (newSession: AuthSession, examToStart?: CbtExam) => {
      setSession(newSession);
      setAutoStartExam(examToStart ?? null);

      if (newSession.role === 'siswa') {
        setActiveModule('portal-siswa');
      } else if (newSession.role === 'kepala_sekolah') {
        setActiveModule('dashboard-kepsek');
      } else if (newSession.role === 'super_admin') {
        setActiveModule('manajemen-sekolah');
      } else {
        setActiveModule('beranda');
      }

      void loadWorkspace(newSession);
    },
    [loadWorkspace]
  );

  // Restore active HttpOnly server session on page refresh (no localStorage tokens)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data: { authenticated?: boolean; session?: AuthSession | null }) => {
        if (cancelled) return;
        if (data.authenticated && data.session) {
          handleAuthenticated(data.session);
        }
      })
      .catch(() => {
        // Not signed in yet
      })
      .finally(() => {
        if (!cancelled) setSessionChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [handleAuthenticated]);

  const handleLogout = useCallback(() => {
    void fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).catch(() => {});
    setSession(null);
    setSchool(null);
    setAccounts([]);
    setActiveStudentId('');
    setAutoStartExam(null);
    setPrintModalDoc(null);
    setAiDrawerOpen(false);
    setMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    if (school && !school.tps.some((t) => t.id === selectedTpId) && school.tps[0]) {
      setSelectedTpId(school.tps[0].id);
    }
  }, [school, selectedTpId]);

  const persistSchoolToServer = useCallback(
    (nextSchool: AppState) => {
      if (!session || session.role === 'siswa') return;
      void fetch(`/api/workspace/school/${encodeURIComponent(nextSchool.schoolId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify(nextSchool),
      });
    },
    [session]
  );

  const persistStudentActionToServer = useCallback(
    (
      schoolId: string,
      action:
        | { type: 'submit-cbt'; payload: CbtSubmission }
        | { type: 'submit-homework'; payload: HomeworkSubmission }
        | { type: 'send-message'; payload: StudentMessage }
    ) => {
      if (!session) return;
      void fetch(`/api/workspace/school/${encodeURIComponent(schoolId)}/student-action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify(action),
      });
    },
    [session]
  );

  const updateSchool = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setSchool((prev) => {
        if (!prev) return prev;
        const updated = updater(prev);
        persistSchoolToServer(updated);
        return updated;
      });
    },
    [persistSchoolToServer]
  );

  if (sessionChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass-panel rounded-2xl px-8 py-6 text-center space-y-1.5">
          <div className="text-base font-bold text-slate-900">Memeriksa Sesi Sekolah...</div>
          <div className="text-xs text-slate-600">Menghubungkan ke server KapurKaca</div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <LoginGateView
        initialCbtToken={initialCbtToken}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (workspaceLoading || !school) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass-panel rounded-2xl px-8 py-6 text-center space-y-2">
          <div className="text-base font-bold text-slate-900">
            Memuat Ruang Kerja Sekolah...
          </div>
          <div className="text-xs text-slate-600">
            Menyiapkan akses {ROLE_DISPLAY[session.role]} ({session.name})
          </div>
        </div>
      </div>
    );
  }

  const state = school;

  const handleCloudSignIn = async () => {
    try {
      const user = await signInWithGoogle();
      setSyncNotice(`Masuk Google sebagai ${user.displayName || user.email}. Siap sinkronisasi Cloud.`);
      setTimeout(() => setSyncNotice(null), 3500);
    } catch {
      setSyncNotice('Masuk Google dibatalkan atau popup terblokir.');
      setTimeout(() => setSyncNotice(null), 3500);
    }
  };

  const handleCloudSync = async () => {
    if (!firebaseUser) {
      await handleCloudSignIn();
      return;
    }
    try {
      await syncSchoolSnapshotToCloud(state.schoolId, {
        schoolName: state.profile.schoolName,
        institutionLine: state.profile.institutionLine,
        npsn: state.profile.npsn,
        stateSnapshot: state as unknown as Record<string, unknown>,
      });
      setSyncNotice(`Data ${state.profile.schoolName} berhasil disinkronkan ke Firebase Cloud.`);
      setTimeout(() => setSyncNotice(null), 3500);
    } catch {
      setSyncNotice('Sinkronisasi Cloud memerlukan izin akun Admin Inti.');
      setTimeout(() => setSyncNotice(null), 4000);
    }
  };

  const handleCloudSignOut = async () => {
    await signOutAccount();
    setSyncNotice('Berhasil keluar dari akun Google Cloud.');
    setTimeout(() => setSyncNotice(null), 3000);
  };

  // School state updaters
  const updateProfile = (patch: Partial<SchoolProfile>) => {
    updateSchool((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  };

  const updateClassMeta = (patch: Partial<ClassMeta>) => {
    updateSchool((prev) => ({ ...prev, classMeta: { ...prev.classMeta, ...patch } }));
  };

  const switchPreset = (presetKey: string) => {
    const fresh = createInitialAppState(presetKey, state.schoolId);
    updateSchool((prev) => ({
      ...fresh,
      profile: prev.profile,
      messages: prev.messages,
    }));
    setSelectedTpId(fresh.tps[0]?.id ?? '');
  };

  const addParallelRombels = (letters: string[]) => {
    updateSchool((prev) => {
      const updatedRombels = createParallelRombels(
        prev.classMeta.gradeLevel,
        prev.classMeta.rombels,
        letters
      );
      const existingSet = new Set(prev.classMeta.rombels);
      const newlyAdded = updatedRombels.filter((r) => !existingSet.has(r));

      const extraStudents: Student[] = [];
      newlyAdded.forEach((rombel) => {
        extraStudents.push(...createSeedStudents(rombel, prev.tps));
      });

      return {
        ...prev,
        classMeta: {
          ...prev.classMeta,
          rombels: updatedRombels,
          activeRombel: newlyAdded[0] ?? prev.classMeta.activeRombel,
        },
        students: [...prev.students, ...extraStudents],
      };
    });
  };

  const updateTp = (tpId: string, patch: Partial<LearningObjective>) => {
    updateSchool((prev) => ({
      ...prev,
      tps: prev.tps.map((tp) => (tp.id === tpId ? { ...tp, ...patch } : tp)),
    }));
  };

  const addTp = (tp: LearningObjective) => {
    updateSchool((prev) => ({ ...prev, tps: [...prev.tps, tp] }));
  };

  const deleteTp = (tpId: string) => {
    updateSchool((prev) => ({ ...prev, tps: prev.tps.filter((t) => t.id !== tpId) }));
  };

  const togglePromesWeek = (tpId: string, week: number) => {
    updateSchool((prev) => ({
      ...prev,
      tps: prev.tps.map((tp) => {
        if (tp.id !== tpId) return tp;
        const exists = tp.promesWeeks.includes(week);
        const promesWeeks = exists
          ? tp.promesWeeks.filter((w) => w !== week)
          : [...tp.promesWeeks, week].sort((a, b) => a - b);
        return { ...tp, promesWeeks };
      }),
    }));
  };

  const updateModulAjar = (tpId: string, content: ModulAjarContent) => {
    updateSchool((prev) => ({
      ...prev,
      modulAjarMap: { ...prev.modulAjarMap, [tpId]: content },
    }));
  };

  const updateLkpd = (tpId: string, content: LkpdContent) => {
    updateSchool((prev) => ({
      ...prev,
      lkpdMap: { ...prev.lkpdMap, [tpId]: content },
    }));
  };

  const addQuestion = (q: QuestionItem) => {
    updateSchool((prev) => ({ ...prev, questions: [...prev.questions, q] }));
  };

  const addQuestionsBulk = (items: QuestionItem[]) => {
    if (items.length === 0) return;
    updateSchool((prev) => ({ ...prev, questions: [...prev.questions, ...items] }));
  };

  const updateQuestion = (qId: string, patch: Partial<QuestionItem>) => {
    updateSchool((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === qId ? { ...q, ...patch } : q)),
    }));
  };

  const deleteQuestion = (qId: string) => {
    updateSchool((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== qId),
    }));
  };

  const addTpsBulk = (items: LearningObjective[]) => {
    if (items.length === 0) return;
    updateSchool((prev) => ({ ...prev, tps: [...prev.tps, ...items] }));
  };

  const recordAttendance = (
    date: string,
    rombel: string,
    studentId: string,
    status: AttendanceStatus,
    scanTime?: string
  ) => {
    updateSchool((prev) => {
      const idx = prev.attendance.findIndex((a) => a.date === date && a.rombel === rombel);
      if (idx === -1) {
        return {
          ...prev,
          attendance: [
            ...prev.attendance,
            {
              date,
              rombel,
              records: { [studentId]: status },
              scanLogs: scanTime ? { [studentId]: scanTime } : undefined,
            },
          ],
        };
      }
      const next = [...prev.attendance];
      next[idx] = {
        ...next[idx],
        records: { ...next[idx].records, [studentId]: status },
        scanLogs: scanTime
          ? { ...(next[idx].scanLogs ?? {}), [studentId]: scanTime }
          : next[idx].scanLogs,
      };
      return { ...prev, attendance: next };
    });
  };

  const setAttendanceActiveRombel = (date: string, studentId: string, status: AttendanceStatus) => {
    recordAttendance(date, state.classMeta.activeRombel, studentId, status);
  };

  const addJournal = (entry: TeachingJournalEntry) => {
    updateSchool((prev) => ({ ...prev, journals: [entry, ...prev.journals] }));
  };

  const deleteJournal = (journalId: string) => {
    updateSchool((prev) => ({
      ...prev,
      journals: prev.journals.filter((j) => j.id !== journalId),
    }));
  };

  const updateStudentScore = (
    studentId: string,
    field: { type: 'tp'; tpId: string } | { type: 'sts' } | { type: 'sas' },
    value: number
  ) => {
    updateSchool((prev) => ({
      ...prev,
      students: prev.students.map((stu) => {
        if (stu.id !== studentId) return stu;
        if (field.type === 'sts') return { ...stu, stsScore: value };
        if (field.type === 'sas') return { ...stu, sasScore: value };
        return {
          ...stu,
          tpScores: { ...stu.tpScores, [field.tpId]: value },
        };
      }),
    }));
  };

  const addStudent = (student: Student) => {
    updateSchool((prev) => ({ ...prev, students: [...prev.students, student] }));
  };

  const deleteStudent = (studentId: string) => {
    updateSchool((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
    }));
  };

  const updateStudentDescription = (studentId: string, customDescription: string | undefined) => {
    updateSchool((prev) => ({
      ...prev,
      students: prev.students.map((stu) =>
        stu.id === studentId ? { ...stu, customDescription } : stu
      ),
    }));
  };

  // CBT, Homework & Message handlers
  const handleUpdateCbtExams = (cbtExams: CbtExam[]) => {
    updateSchool((prev) => ({ ...prev, cbtExams }));
  };

  const handleSubmitCbt = (submission: CbtSubmission) => {
    setSchool((prev) =>
      prev ? { ...prev, cbtSubmissions: [submission, ...prev.cbtSubmissions] } : prev
    );
    persistStudentActionToServer(state.schoolId, { type: 'submit-cbt', payload: submission });
  };

  const handleSyncCbtScoreToGradebook = (
    studentId: string,
    score: number,
    target: 'sts' | 'sas'
  ) => {
    updateStudentScore(studentId, { type: target }, score);
  };

  const handleUpdateHomeworks = (homeworks: HomeworkTask[]) => {
    updateSchool((prev) => ({ ...prev, homeworks }));
  };

  const handleSubmitHomework = (submission: HomeworkSubmission) => {
    setSchool((prev) =>
      prev
        ? { ...prev, homeworkSubmissions: [submission, ...prev.homeworkSubmissions] }
        : prev
    );
    persistStudentActionToServer(state.schoolId, {
      type: 'submit-homework',
      payload: submission,
    });
  };

  const handleGradeHomework = (submissionId: string, grade: number, teacherFeedback: string) => {
    updateSchool((prev) => ({
      ...prev,
      homeworkSubmissions: prev.homeworkSubmissions.map((s) =>
        s.id === submissionId ? { ...s, grade, teacherFeedback, status: 'graded' } : s
      ),
    }));
  };

  const handleSendStudentMessage = (message: StudentMessage) => {
    setSchool((prev) => (prev ? { ...prev, messages: [message, ...prev.messages] } : prev));
    persistStudentActionToServer(state.schoolId, {
      type: 'send-message',
      payload: message,
    });
  };

  const handleUpdateMessage = (messageId: string, patch: Partial<StudentMessage>) => {
    updateSchool((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)),
    }));
  };

  const handleNavigate = (id: ModuleId) => {
    if (id === 'manajemen-sekolah' && session.role !== 'super_admin') return;
    setActiveModule(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isMinimalStudentMode = session.role === 'siswa';
  const isSuperAdmin = session.role === 'super_admin';

  const visibleNavGroups = NAV_GROUPS.filter((g) => g.roles.includes(session.role))
    .map((g) => ({
      ...g,
      items: g.items.filter((it) => !it.roles || it.roles.includes(session.role)),
    }))
    .filter((g) => g.items.length > 0);

  const activeNavLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeModule)?.label ??
    (isMinimalStudentMode ? 'Portal Siswa' : 'Ringkasan');

  return (
    <div className="min-h-screen flex text-slate-900">
      {/* Desktop Frosted Glass Sidebar (hidden in Minimalist Student Mode) */}
      {!isMinimalStudentMode && (
        <aside
          aria-label="Navigasi modul administrasi"
          className="no-print glass-rail hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-30"
        >
          <div className="flex h-16 items-center justify-between px-5 border-b border-slate-900/10">
            <button
              type="button"
              onClick={() =>
                handleNavigate(
                  session.role === 'kepala_sekolah' ? 'dashboard-kepsek' : 'beranda'
                )
              }
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
            >
              <span className="text-blue-700">Kapur</span>Kaca
            </button>
            <span className="text-[11px] font-bold text-blue-700">
              {ROLE_DISPLAY[session.role]}
            </span>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
            {visibleNavGroups.map((group) => (
              <div key={group.label}>
                <div className="px-3 pb-1 text-[11px] font-bold text-slate-500">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeModule === item.id;
                    const unreadCount =
                      item.id === 'direktori-pesan'
                        ? state.messages.filter((m) => m.status === 'terkirim').length
                        : 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-blue-700 text-white shadow-xs'
                            : 'text-slate-700 hover:bg-white/75 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {unreadCount > 0 && (
                          <span
                            className={`font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                              active ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-slate-900/10 p-3.5 text-xs text-slate-600 space-y-2">
            <div>
              <div className="font-semibold text-slate-900 truncate">{session.name}</div>
              <div className="truncate text-[11px]">{state.profile.schoolName}</div>
            </div>
            {firebaseUser ? (
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-900/10">
                <button
                  type="button"
                  onClick={handleCloudSync}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:underline truncate"
                >
                  <Cloud className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Sinkron Cloud</span>
                </button>
                <button
                  type="button"
                  onClick={handleCloudSignOut}
                  aria-label="Putuskan akun Google Cloud"
                  className="text-slate-500 hover:text-rose-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleCloudSignIn}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white/85 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-white"
              >
                <Cloud className="h-3.5 w-3.5 text-blue-700" />
                Hubungkan Cloud Backup
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Mobile Navigation Drawer */}
      {!isMinimalStudentMode && mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="glass-panel relative z-50 flex w-72 max-w-[85vw] flex-col bg-white/90">
            <div className="flex h-15 items-center justify-between px-4 border-b border-slate-900/10">
              <span className="text-lg font-bold text-slate-900">
                <span className="text-blue-700">Kapur</span>Kaca
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu navigasi"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              {visibleNavGroups.map((group) => (
                <div key={group.label}>
                  <div className="px-3 pb-1 text-[11px] font-bold text-slate-500">
                    {group.label}
                  </div>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeModule === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.id)}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors ${
                            active
                              ? 'bg-blue-700 text-white'
                              : 'text-slate-700 hover:bg-white/80 hover:text-slate-900'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-w-0 ${isMinimalStudentMode ? '' : 'lg:pl-64'}`}>
        {/* Clean Single-Line Single-School Top Bar */}
        <header className="no-print glass-topbar sticky top-0 z-20 flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            {!isMinimalStudentMode ? (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu navigasi"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300/80 bg-white/80 text-slate-800 lg:hidden shrink-0"
              >
                <Menu className="h-5 w-5" />
              </button>
            ) : (
              <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
                <span className="text-blue-700">Kapur</span>Kaca
              </span>
            )}
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden md:inline text-slate-600 font-medium whitespace-nowrap truncate max-w-[220px]">
                {state.profile.schoolName}
              </span>
              <span className="hidden md:inline text-slate-400" aria-hidden="true">/</span>
              <span className="font-bold text-slate-900 truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Authenticated Identity Indicator */}
            <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/75 px-3 py-1.5 text-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-700 shrink-0" />
              <span className="font-bold text-slate-900 truncate max-w-[140px]">{session.name}</span>
              <span className="text-slate-500 whitespace-nowrap">({ROLE_DISPLAY[session.role]})</span>
            </div>

            {/* Active Rombel Picker (non-student mode) */}
            {!isMinimalStudentMode && (
              <select
                aria-label="Pilih rombel aktif"
                value={state.classMeta.activeRombel}
                onChange={(e) => updateClassMeta({ activeRombel: e.target.value })}
                className="glass-input rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900"
              >
                {state.classMeta.rombels.map((r) => (
                  <option key={r} value={r}>
                    Kelas {r}
                  </option>
                ))}
              </select>
            )}

            {/* Pendamping AI CTA (Teacher / Principal / Admin) */}
            {!isMinimalStudentMode && (
              <button
                type="button"
                onClick={() => setAiDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white/90 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 transition-colors whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                <span className="hidden sm:inline">Pendamping AI</span>
              </button>
            )}

            {/* Print A4 CTA */}
            {!isMinimalStudentMode && (
              <button
                type="button"
                onClick={() =>
                  setPrintModalDoc(
                    activeModule === 'beranda' ||
                      activeModule === 'dashboard-kepsek' ||
                      activeModule === 'manajemen-sekolah'
                      ? 'supervisi'
                      : activeModule
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <Printer className="h-4 w-4" />
                <span className="hidden sm:inline">Cetak A4</span>
              </button>
            )}

            {/* Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/85 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </header>

        {syncNotice && (
          <div className="no-print mx-auto mt-3 max-w-6xl w-full px-4 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-blue-200 bg-blue-50/95 px-4 py-2 text-xs font-semibold text-blue-900">
              {syncNotice}
            </div>
          </div>
        )}

        {/* Active Module Viewport */}
        <main className="no-print flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-6xl w-full mx-auto">
          {activeModule === 'beranda' && (
            <DashboardOverview
              state={state}
              userRole={session.role}
              onNavigate={handleNavigate}
              onOpenPrint={(docId) => setPrintModalDoc(docId)}
            />
          )}

          {activeModule === 'manajemen-sekolah' && isSuperAdmin && (
            <MultiSchoolRoleView
              school={state}
              accounts={accounts}
              authToken={session.token}
              coreAdminEmail={CORE_ADMIN_EMAIL}
              onAccountsUpdated={setAccounts}
              onSessionTokenRefreshed={(newToken) =>
                setSession((prev) => (prev ? { ...prev, token: newToken } : prev))
              }
            />
          )}

          {activeModule === 'dashboard-kepsek' && (
            <PrincipalDashboardView
              state={state}
              onNavigate={handleNavigate}
              onOpenPrintSupervisi={() => setPrintModalDoc('supervisi')}
              onOpenPrintRekapAbsensi={() => setPrintModalDoc('rekap-absensi')}
            />
          )}

          {activeModule === 'direktori-pesan' && !isMinimalStudentMode && (
            <MessageDirectoryView
              state={state}
              onUpdateMessage={handleUpdateMessage}
            />
          )}

          {activeModule === 'rekap-absensi' && (
            <QrAttendanceView
              state={state}
              attendanceFilter={attendanceFilter}
              onUpdateAttendanceFilter={(patch) =>
                setAttendanceFilter((prev) => ({ ...prev, ...patch }))
              }
              onRecordQrScan={recordAttendance}
              onOpenPrintRekap={() => setPrintModalDoc('rekap-absensi')}
            />
          )}

          {activeModule === 'database-siswa' && (
            <StudentDatabaseView
              state={state}
              onUpdateStudents={(students) => updateSchool((prev) => ({ ...prev, students }))}
              onOpenPrintDatabase={() => setPrintModalDoc('database-siswa')}
            />
          )}

          {(activeModule === 'cbt-ujian' || activeModule === 'pr-tugas') && (
            <CbtHomeworkView
              mode={activeModule}
              state={state}
              canInspectStudentPortal={false}
              onUpdateCbtExams={handleUpdateCbtExams}
              onSyncCbtScoreToGradebook={handleSyncCbtScoreToGradebook}
              onUpdateHomeworks={handleUpdateHomeworks}
              onGradeHomeworkSubmission={handleGradeHomework}
              onOpenStudentPortalWithToken={(token) => {
                setInitialCbtToken(token);
              }}
            />
          )}

          {activeModule === 'portal-siswa' && (
            <StudentPortalView
              state={state}
              activeStudentId={session.studentId ?? activeStudentId}
              userRole={session.role}
              initialCbtToken={initialCbtToken}
              autoStartExam={autoStartExam}
              onAutoStartHandled={() => setAutoStartExam(null)}
              onSelectStudent={isSuperAdmin ? setActiveStudentId : undefined}
              onSubmitCbt={handleSubmitCbt}
              onSubmitHomework={handleSubmitHomework}
              onSendMessage={handleSendStudentMessage}
            />
          )}

          {(activeModule === 'data-kelas' || activeModule === 'template-sekolah') && (
            <ClassSetupView
              mode={activeModule}
              state={state}
              onUpdateProfile={updateProfile}
              onUpdateClassMeta={updateClassMeta}
              onSwitchPreset={switchPreset}
              onAddParallelRombels={addParallelRombels}
              onOpenPrint={() => setPrintModalDoc(activeModule)}
            />
          )}

          {(activeModule === 'cp-tp' ||
            activeModule === 'atp' ||
            activeModule === 'prota' ||
            activeModule === 'promes' ||
            activeModule === 'silabus') && (
            <PlanningView
              mode={activeModule}
              state={state}
              onUpdateCpText={(cpText) => updateSchool((prev) => ({ ...prev, cpText }))}
              onUpdateTp={updateTp}
              onAddTp={addTp}
              onDeleteTp={deleteTp}
              onTogglePromesWeek={togglePromesWeek}
              onOpenPrint={() => setPrintModalDoc(activeModule)}
            />
          )}

          {(activeModule === 'modul-ajar' ||
            activeModule === 'lkpd' ||
            activeModule === 'soal-harian') && (
            <TeachingKitView
              mode={activeModule}
              state={state}
              selectedTpId={selectedTpId}
              onSelectTpId={setSelectedTpId}
              onUpdateModulAjar={updateModulAjar}
              onUpdateLkpd={updateLkpd}
              onAddQuestion={addQuestion}
              onUpdateQuestion={updateQuestion}
              onDeleteQuestion={deleteQuestion}
              onOpenPrint={() => setPrintModalDoc(activeModule)}
              onOpenAiAssist={() => setAiDrawerOpen(true)}
            />
          )}

          {(activeModule === 'presensi' ||
            activeModule === 'jurnal' ||
            activeModule === 'daftar-nilai') && (
            <DailyClassView
              mode={activeModule}
              state={state}
              onSetAttendance={setAttendanceActiveRombel}
              onAddJournal={addJournal}
              onDeleteJournal={deleteJournal}
              onUpdateStudentScore={updateStudentScore}
              onAddStudent={addStudent}
              onDeleteStudent={deleteStudent}
              onOpenPrint={() => setPrintModalDoc(activeModule)}
            />
          )}

          {(activeModule === 'asesmen-sumatif' || activeModule === 'soal-sts-sas') && (
            <ExamAssessmentView
              mode={activeModule}
              state={state}
              activeTab={examTab}
              onChangeTab={setExamTab}
              examFilter={examFilter}
              onChangeExamFilter={setExamFilter}
              onAddQuestion={addQuestion}
              onUpdateQuestion={updateQuestion}
              onDeleteQuestion={deleteQuestion}
              onOpenPrint={() => setPrintModalDoc(activeModule)}
              onOpenAiAssist={() => setAiDrawerOpen(true)}
            />
          )}

          {(activeModule === 'deskripsi-rapor' ||
            activeModule === 'rekap-rapor' ||
            activeModule === 'supervisi') && (
            <ReportSupervisionView
              mode={activeModule}
              state={state}
              onUpdateStudentDescription={updateStudentDescription}
              onOpenPrint={(docId) => setPrintModalDoc(docId)}
            />
          )}
        </main>
      </div>

      {/* Pendamping AI Administrasi Guru Drawer */}
      {!isMinimalStudentMode && (
        <TeacherAiDrawer
          open={aiDrawerOpen}
          onClose={() => setAiDrawerOpen(false)}
          session={session}
          state={state}
          activeModule={activeModule}
          selectedTpId={selectedTpId}
          onApplyTps={addTpsBulk}
          onApplyModulAjar={updateModulAjar}
          onApplyLkpd={updateLkpd}
          onApplyQuestions={addQuestionsBulk}
          onApplyJournal={addJournal}
          onNavigateModule={handleNavigate}
        />
      )}

      {/* Formal A4 Print Preview & Word Export Modal */}
      <PrintPreviewModal
        isOpen={printModalDoc !== null}
        onClose={() => setPrintModalDoc(null)}
        state={state}
        docId={printModalDoc ?? 'supervisi'}
        selectedTpId={selectedTpId}
        examTab={examTab}
        examFilter={examFilter}
        attendanceFilter={attendanceFilter}
        onUpdateSignatoryMode={(mode: SignatoryMode) => updateProfile({ signatoryMode: mode })}
      />
    </div>
  );
}
