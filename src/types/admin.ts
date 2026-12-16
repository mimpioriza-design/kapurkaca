export type UserRole = 'super_admin' | 'kepala_sekolah' | 'guru' | 'siswa';

export type ModuleId =
  | 'beranda'
  | 'manajemen-sekolah'
  | 'dashboard-kepsek'
  | 'data-kelas'
  | 'cp-tp'
  | 'atp'
  | 'prota'
  | 'promes'
  | 'silabus'
  | 'modul-ajar'
  | 'lkpd'
  | 'soal-harian'
  | 'asesmen-sumatif'
  | 'soal-sts-sas'
  | 'cbt-ujian'
  | 'pr-tugas'
  | 'database-siswa'
  | 'daftar-nilai'
  | 'presensi'
  | 'rekap-absensi'
  | 'jurnal'
  | 'deskripsi-rapor'
  | 'rekap-rapor'
  | 'supervisi'
  | 'template-sekolah'
  | 'direktori-pesan'
  | 'portal-siswa';

export type SignatoryMode = 'kepala-sekolah' | 'yayasan' | 'keduanya';
export type EmblemStyle = 'nusantara' | 'yayasan' | 'pendidikan';
export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';
export type ExamBundleTab = 'kisi-kisi' | 'soal-kunci' | 'lembar-siswa';
export type AttendancePeriodMode = 'bulan' | 'semester' | 'tahun' | 'rentang';
export type MessageCategory =
  | 'Izin Tidak Masuk'
  | 'Sakit'
  | 'Konsultasi Tugas/Nilai'
  | 'Kendala CBT'
  | 'Lainnya';

export interface RoleAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  schoolId: string;
  rombel?: string;
  nisn?: string;
  studentId?: string;
  hasPassword?: boolean;
  status: 'aktif' | 'nonaktif';
}

export interface AuthSession {
  token: string;
  userId: string;
  role: UserRole;
  schoolId: string;
  email: string;
  name: string;
  nisn?: string;
  studentId?: string;
  rombel?: string;
}

export interface SchoolProfile {
  institutionLine: string;
  schoolName: string;
  npsn: string;
  accreditation: string;
  address: string;
  contactLine: string;
  city: string;
  signDate: string;
  emblemStyle: EmblemStyle;
  leftLogoDataUrl: string | null;
  rightLogoDataUrl: string | null;
  showRightLogo: boolean;
  teacherName: string;
  teacherNip: string;
  teacherTitle: string;
  teacherWa: string; // Nomor WA Wali Kelas / Guru untuk tombol WA Siswa
  teacherSignatureDataUrl: string | null;
  signatoryMode: SignatoryMode;
  principalName: string;
  principalNip: string;
  principalTitle: string;
  principalSignatureDataUrl: string | null;
  foundationName: string;
  foundationHeadName: string;
  foundationHeadTitle: string;
  foundationSignatureDataUrl: string | null;
  useFormalSerifKop: boolean;
}

export interface ClassMeta {
  subject: string;
  phase: string;
  gradeLevel: string;
  activeRombel: string;
  rombels: string[];
  semester: 'Ganjil' | 'Genap';
  academicYear: string;
  kktp: number;
  effectiveWeeks: number;
  jpPerWeek: number;
}

export interface LearningObjective {
  id: string;
  code: string;
  title: string;
  description: string;
  topic: string;
  jp: number;
  semester: 1 | 2;
  profilPelajar: string;
  assessmentMethod: string;
  learningActivities: string;
  resources: string;
  promesWeeks: number[];
}

export interface ModulAjarContent {
  tpId: string;
  kompetensiAwal: string;
  saranaPrasarana: string;
  modelPembelajaran: string;
  pertanyaanPemantik: string;
  pendahuluan: string;
  kegiatanInti: string;
  penutup: string;
  asesmenDiagnostik: string;
  asesmenFormatif: string;
  pengayaanRemedial: string;
  refleksiGuru: string;
}

export interface LkpdContent {
  tpId: string;
  judul: string;
  petunjukKerja: string;
  stimulasi: string;
  aktivitasKelompok: string[];
  soalLatihan: string[];
  kesimpulanSiswa: string;
}

export interface QuestionItem {
  id: string;
  tpId: string;
  tpCode: string;
  category: 'harian' | 'sumatif' | 'sts' | 'sas';
  type: 'PG' | 'Uraian';
  cognitiveLevel: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
  indicator: string;
  stem: string;
  options?: string[];
  answerKey: string;
  explanation: string;
  weight: number;
  imageDataUrl?: string;
  imageCaption?: string;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
  rombel: string;
  qrCode?: string;
  parentWa?: string;
  tpScores: Record<string, number>;
  stsScore: number;
  sasScore: number;
  customDescription?: string;
}

export interface AttendanceEntry {
  date: string; // YYYY-MM-DD
  rombel: string;
  records: Record<string, AttendanceStatus>;
  scanLogs?: Record<string, string>; // studentId -> timestamp HH:mm
}

export interface TeachingJournalEntry {
  id: string;
  date: string;
  rombel: string;
  period: string;
  tpCode: string;
  material: string;
  activity: string;
  attendanceNote: string;
  reflection: string;
}

export interface CbtExam {
  id: string;
  title: string;
  subject: string;
  rombel: string;
  token: string;
  durationMinutes: number;
  status: 'draft' | 'active' | 'closed';
  questionIds: string[];
  createdAt: string;
}

export interface CbtSubmission {
  id: string;
  examId: string;
  studentId: string;
  studentNisn?: string;
  studentName: string;
  rombel: string;
  answers: Record<string, string>;
  score: number;
  correctCount: number;
  totalQuestions: number;
  exitAttempts?: number;
  submittedAt: string;
}

export interface HomeworkTask {
  id: string;
  title: string;
  subject: string;
  rombel: string;
  description: string;
  dueDate: string;
  status: 'open' | 'closed';
  createdAt: string;
}

export interface HomeworkSubmission {
  id: string;
  homeworkId: string;
  studentId: string;
  studentName: string;
  rombel: string;
  answerText: string;
  attachmentUrl?: string;
  grade?: number;
  teacherFeedback?: string;
  status: 'submitted' | 'graded';
  submittedAt: string;
}

export interface StudentMessage {
  id: string;
  schoolId: string;
  studentId: string;
  studentNisn: string;
  studentName: string;
  rombel: string;
  category: MessageCategory;
  subject: string;
  body: string;
  waliKelasName: string;
  waliKelasWa: string;
  sentAt: string;
  status: 'terkirim' | 'dibaca' | 'dibalas';
  waliReply?: string;
  repliedAt?: string;
}

export interface AppState {
  schoolId: string;
  profile: SchoolProfile;
  classMeta: ClassMeta;
  cpText: string;
  tps: LearningObjective[];
  modulAjarMap: Record<string, ModulAjarContent>;
  lkpdMap: Record<string, LkpdContent>;
  questions: QuestionItem[];
  students: Student[];
  attendance: AttendanceEntry[];
  journals: TeachingJournalEntry[];
  cbtExams: CbtExam[];
  cbtSubmissions: CbtSubmission[];
  homeworks: HomeworkTask[];
  homeworkSubmissions: HomeworkSubmission[];
  messages: StudentMessage[];
  selectedPresetKey: string;
}

export interface MultiSchoolStore {
  activeSchoolId: string;
  activeRole: UserRole;
  activeStudentId: string;
  schools: AppState[];
  accounts: RoleAccount[];
}

export interface StudentGradeSummary {
  studentId: string;
  tpAverage: number;
  stsScore: number;
  sasScore: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  isComplete: boolean;
  highestTp?: { code: string; title: string; score: number };
  lowestTp?: { code: string; title: string; score: number };
}

export interface AttendanceSummary {
  hadir: number;
  sakit: number;
  izin: number;
  alpa: number;
  totalMeetings: number;
  percentage: number;
}

export interface SupervisionDocItem {
  id: ModuleId;
  title: string;
  filenameSuffix: string;
  ready: boolean;
  detail: string;
}

export interface AttendanceRollupFilter {
  mode: AttendancePeriodMode;
  month: string; // YYYY-MM
  year: string; // YYYY
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  semester: 'Ganjil' | 'Genap';
}
