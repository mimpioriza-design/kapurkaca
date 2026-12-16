import {
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Building2,
  Calendar,
  CalendarRange,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderCheck,
  GraduationCap,
  Laptop,
  Layers,
  ListChecks,
  MessageSquareText,
  NotebookPen,
  Printer,
  QrCode,
  ScrollText,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import type { AppState, ModuleId, UserRole } from '../../types/admin';
import { calculatePromesTotals, getSupervisionReadiness } from '../../utils/calculations';

interface DashboardOverviewProps {
  state: AppState;
  userRole: UserRole;
  onNavigate: (id: ModuleId) => void;
  onOpenPrint: (docId: ModuleId) => void;
}

interface ModuleTile {
  id: ModuleId;
  title: string;
  subtitle: string;
  group: string;
  icon: typeof FileText;
}

const MODULE_TILES: ModuleTile[] = [
  { id: 'rekap-absensi', title: 'Absensi QR & Rekap', subtitle: 'Pindai QR siswa & rekap bulanan/tahunan bertanda tangan', group: 'Unggulan', icon: QrCode },
  { id: 'database-siswa', title: 'Database Siswa (Checkbox)', subtitle: 'Edit massal, hapus, unduh & impor template CSV resmi', group: 'Unggulan', icon: Database },
  { id: 'cbt-ujian', title: 'CBT Ujian Online', subtitle: 'Ujian layar penuh terkunci dengan login NISN & Password', group: 'Unggulan', icon: Laptop },
  { id: 'pr-tugas', title: 'PR & Tugas Siswa', subtitle: 'Terbitkan PR & nilai jawaban kiriman siswa', group: 'Unggulan', icon: BookOpenCheck },
  { id: 'direktori-pesan', title: 'Direktori Pesan Siswa', subtitle: 'Arsip pesan izin, sakit & WA siswa ke wali kelas', group: 'Komunikasi', icon: MessageSquareText },
  { id: 'dashboard-kepsek', title: 'Dashboard Kepala Sekolah', subtitle: 'Grafik absensi, nilai TP & kesiapan administrasi', group: 'Pimpinan', icon: BarChart3 },
  { id: 'manajemen-sekolah', title: 'Akun & Password', subtitle: 'Pengendali akun & password Kepsek, Guru, dan Siswa', group: 'Admin Inti', icon: Building2 },
  { id: 'data-kelas', title: 'Data Kelas Saya', subtitle: 'Identitas sekolah, mapel & rombel paralel', group: 'Dasar', icon: GraduationCap },
  { id: 'cp-tp', title: 'CP dan TP', subtitle: 'Capaian & rumusan tujuan pembelajaran', group: 'Perencanaan', icon: ListChecks },
  { id: 'atp', title: 'ATP', subtitle: 'Alur tujuan pembelajaran & Profil Pelajar', group: 'Perencanaan', icon: Layers },
  { id: 'prota', title: 'Prota', subtitle: 'Distribusi alokasi JP tahunan', group: 'Perencanaan', icon: Calendar },
  { id: 'promes', title: 'Promes', subtitle: 'Pemetaan 16 minggu efektif semester', group: 'Perencanaan', icon: CalendarRange },
  { id: 'silabus', title: 'Silabus', subtitle: 'Materi pokok, kegiatan & penilaian', group: 'Perencanaan', icon: ScrollText },
  { id: 'modul-ajar', title: 'Modul Ajar / RPP', subtitle: 'Skenario belajar lengkap per TP', group: 'Perangkat', icon: BookOpen },
  { id: 'lkpd', title: 'LKPD', subtitle: 'Lembar kerja eksplorasi peserta didik', group: 'Perangkat', icon: ClipboardList },
  { id: 'soal-harian', title: 'Soal Harian dan Kuis', subtitle: 'Latihan formatif lengkap pembahasan', group: 'Perangkat', icon: FileText },
  { id: 'asesmen-sumatif', title: 'Asesmen Sumatif', subtitle: 'Kisi-kisi, kunci & lembar siswa', group: 'Evaluasi', icon: ClipboardCheck },
  { id: 'soal-sts-sas', title: 'Soal STS dan SAS', subtitle: 'Paket ujian tengah & akhir semester', group: 'Evaluasi', icon: FileCheck2 },
  { id: 'daftar-nilai', title: 'Daftar Nilai', subtitle: 'Input nilai TP, STS, SAS & ketuntasan', group: 'Harian', icon: FileSpreadsheet },
  { id: 'presensi', title: 'Presensi Harian', subtitle: 'Kehadiran harian cepat per rombel', group: 'Harian', icon: Users },
  { id: 'jurnal', title: 'Jurnal Mengajar', subtitle: 'Catatan pertemuan & refleksi kelas', group: 'Harian', icon: NotebookPen },
  { id: 'deskripsi-rapor', title: 'Deskripsi Rapor', subtitle: 'Otomatis tersusun dari nilai tiap TP', group: 'Rapor', icon: CheckSquare },
  { id: 'rekap-rapor', title: 'Rekap Nilai Rapor', subtitle: 'Leger akhir semester siap ekspor', group: 'Rapor', icon: FileSpreadsheet },
  { id: 'supervisi', title: 'Paket Siap Supervisi', subtitle: 'Cetak gabungan & unduh berkas Word', group: 'Supervisi', icon: FolderCheck },
  { id: 'template-sekolah', title: 'Template Administrasi Kelas', subtitle: 'Kop surat, logo & tanda tangan resmi', group: 'Format', icon: SlidersHorizontal },
];

export function DashboardOverview({
  state,
  userRole,
  onNavigate,
  onOpenPrint,
}: DashboardOverviewProps) {
  const { profile, classMeta, tps, students } = state;
  const activeStudents = students.filter((s) => s.rombel === classMeta.activeRombel);
  const promesStats = calculatePromesTotals(tps, classMeta.semester);
  const readiness = getSupervisionReadiness(state);
  const readyCount = readiness.filter((r) => r.ready).length;
  const visibleTiles = MODULE_TILES.filter((tile) => {
    if (tile.id === 'manajemen-sekolah' || tile.id === 'portal-siswa') {
      return userRole === 'super_admin';
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Hero Summary Panel */}
      <section className="glass-panel rounded-2xl p-6 md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-semibold text-blue-700">
              {profile.schoolName} · {classMeta.subject} · {classMeta.activeRombel} · Semester {classMeta.semester} {classMeta.academicYear}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              Satu aplikasi untuk seluruh administrasi guru satu semester.
            </h1>
            <p className="text-sm leading-relaxed text-slate-700">
              Cukup isi data kelas dan format kop surat sekolah sekali. Seluruh perangkat—dari CP &amp; TP hingga Rekap Rapor dan Paket Supervisi—langsung terhubung serta siap cetak A4 atau unduh Word lengkap dengan logo dan tanda tangan {profile.signatoryMode === 'yayasan' ? 'Ketua Yayasan' : profile.signatoryMode === 'keduanya' ? 'Kepala Sekolah & Yayasan' : 'Kepala Sekolah'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('data-kelas')}
              className="rounded-xl border border-slate-300/90 bg-white/85 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-white transition-colors whitespace-nowrap"
            >
              Atur Data Kelas &amp; Kop
            </button>
            <button
              type="button"
              onClick={() => onOpenPrint('supervisi')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              Cetak Paket Supervisi
            </button>
          </div>
        </div>

        {/* Clean Unboxed KPI Strip with Hairline Dividers */}
        <div className="mt-7 grid grid-cols-2 gap-6 border-t border-slate-900/10 pt-6 sm:grid-cols-4">
          <div>
            <div className="text-xs font-medium text-slate-600">Tujuan Pembelajaran</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono-num text-2xl font-bold text-slate-900">{tps.length}</span>
              <span className="text-sm font-semibold text-slate-600">TP</span>
            </div>
            <div className="text-xs text-slate-600">{promesStats.totalJp} JP · {promesStats.allocatedWeeksCount} minggu</div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-600">Rombel Paralel</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono-num text-2xl font-bold text-slate-900">{classMeta.rombels.length}</span>
              <span className="text-sm font-semibold text-slate-600">Kelas</span>
            </div>
            <div className="text-xs text-slate-600 truncate">{classMeta.rombels.join(', ')}</div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-600">Peserta Didik Aktif</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono-num text-2xl font-bold text-slate-900">{activeStudents.length}</span>
              <span className="text-sm font-semibold text-slate-600">Siswa</span>
            </div>
            <div className="text-xs text-slate-600">KKTP Minimal {classMeta.kktp}</div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-600">Kesiapan Supervisi</div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-blue-700">
              {readyCount}/{readiness.length}
            </div>
            <div className="text-xs text-slate-600">Dokumen siap cetak &amp; Word</div>
          </div>
        </div>
      </section>

      {/* 18-Module Grid matching the video overview */}
      <section aria-labelledby="modul-grid-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="modul-grid-heading" className="text-lg font-bold text-slate-900">
            Seluruh Perangkat Administrasi Semester
          </h2>
          <span className="text-xs font-medium text-slate-600">
            Seluruh modul terhubung otomatis · Klik untuk membuka atau menyunting
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className="glass-tile group flex items-start gap-3.5 rounded-xl p-4 text-left focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50/90 text-blue-700 transition-colors group-hover:bg-blue-700 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">{tile.title}</span>
                    <span className="text-[11px] font-medium text-slate-500 shrink-0">{tile.group}</span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{tile.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
