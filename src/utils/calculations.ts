import type {
  AppState,
  AttendanceEntry,
  AttendanceSummary,
  LearningObjective,
  Student,
  StudentGradeSummary,
  SupervisionDocItem,
} from '../types/admin';

/**
 * Menghitung rata-rata TP, nilai akhir rapor, predikat, dan ketuntasan KKTP.
 * Bobot standar Kurikulum Merdeka: 50% Rata-rata TP/Formatif + 25% STS + 25% SAS.
 */
export function calculateStudentFinalGrade(
  student: Student,
  tps: LearningObjective[],
  kktp: number
): StudentGradeSummary {
  const scoredTps = tps
    .map((tp) => ({
      code: tp.code,
      title: tp.title,
      score: typeof student.tpScores[tp.id] === 'number' ? student.tpScores[tp.id] : 0,
    }))
    .filter((entry) => entry.score > 0);

  const tpAverage =
    scoredTps.length > 0
      ? Math.round((scoredTps.reduce((sum, item) => sum + item.score, 0) / scoredTps.length) * 10) / 10
      : 0;

  const stsScore = clampScore(student.stsScore);
  const sasScore = clampScore(student.sasScore);

  const rawFinal = tpAverage * 0.5 + stsScore * 0.25 + sasScore * 0.25;
  const finalScore = Math.round(rawFinal);

  let predicate: 'A' | 'B' | 'C' | 'D' = 'D';
  if (finalScore >= 90) predicate = 'A';
  else if (finalScore >= 80) predicate = 'B';
  else if (finalScore >= kktp) predicate = 'C';

  let highestTp: { code: string; title: string; score: number } | undefined;
  let lowestTp: { code: string; title: string; score: number } | undefined;

  if (scoredTps.length > 0) {
    const sorted = [...scoredTps].sort((a, b) => b.score - a.score);
    highestTp = sorted[0];
    lowestTp = sorted[sorted.length - 1];
  }

  return {
    studentId: student.id,
    tpAverage,
    stsScore,
    sasScore,
    finalScore,
    predicate,
    isComplete: finalScore >= kktp,
    highestTp,
    lowestTp,
  };
}

export function clampScore(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val)));
}

/**
 * Menyusun deskripsi rapor otomatis Kurikulum Merdeka dari capaian tertinggi & terendah siswa.
 */
export function generateRaporDescription(
  student: Student,
  tps: LearningObjective[],
  kktp: number
): string {
  if (student.customDescription && student.customDescription.trim().length > 0) {
    return student.customDescription.trim();
  }

  const summary = calculateStudentFinalGrade(student, tps, kktp);
  if (!summary.highestTp || !summary.lowestTp) {
    return 'Data nilai Tujuan Pembelajaran belum lengkap untuk menyusun deskripsi capaian kompetensi.';
  }

  const hi = summary.highestTp;
  const lo = summary.lowestTp;

  const highPhrase =
    hi.score >= 90
      ? `Menunjukkan penguasaan sangat baik dalam ${hi.title.toLowerCase()}`
      : hi.score >= kktp
        ? `Menunjukkan penguasaan yang baik dalam ${hi.title.toLowerCase()}`
        : `Mulai berkembang dalam memahami ${hi.title.toLowerCase()}`;

  if (hi.code === lo.code) {
    return `${highPhrase}. Pertahankan konsistensi belajar pada pertemuan berikutnya.`;
  }

  const lowPhrase =
    lo.score < kktp
      ? `namun masih memerlukan bimbingan terarah dalam ${lo.title.toLowerCase()}.`
      : lo.score < 85
        ? `serta perlu penguatan latihan mandiri pada materi ${lo.title.toLowerCase()}.`
        : `dan mampu mempertahankan pemahaman yang stabil pada materi ${lo.title.toLowerCase()}.`;

  return `${highPhrase}, ${lowPhrase}`;
}

/**
 * Rekap kehadiran siswa berdasarkan seluruh catatan presensi pada rombel aktif.
 */
export function calculateAttendanceSummary(
  studentId: string,
  rombel: string,
  attendance: AttendanceEntry[]
): AttendanceSummary {
  const rombelEntries = attendance.filter((a) => a.rombel === rombel);
  let hadir = 0;
  let sakit = 0;
  let izin = 0;
  let alpa = 0;

  for (const entry of rombelEntries) {
    const status = entry.records[studentId];
    if (status === 'H') hadir += 1;
    else if (status === 'S') sakit += 1;
    else if (status === 'I') izin += 1;
    else if (status === 'A') alpa += 1;
  }

  const totalMeetings = hadir + sakit + izin + alpa;
  const percentage = totalMeetings > 0 ? Math.round((hadir / totalMeetings) * 100) : 100;

  return { hadir, sakit, izin, alpa, totalMeetings, percentage };
}

/**
 * Menghitung ringkasan distribusi minggu efektif dan total JP pada Promes.
 */
export function calculatePromesTotals(tps: LearningObjective[], semester: 'Ganjil' | 'Genap') {
  const semNum = semester === 'Ganjil' ? 1 : 2;
  const activeTps = tps.filter((tp) => tp.semester === semNum);
  const totalJp = activeTps.reduce((sum, tp) => sum + tp.jp, 0);
  const usedWeeks = new Set<number>();
  activeTps.forEach((tp) => tp.promesWeeks.forEach((w) => usedWeeks.add(w)));

  return {
    activeCount: activeTps.length,
    totalJp,
    allocatedWeeksCount: usedWeeks.size,
  };
}

/**
 * Menambahkan rombel paralel secara instan (misal: VII A -> VII B, VII C, dst.) tanpa duplikasi.
 */
export function createParallelRombels(
  gradeLevel: string,
  existingRombels: string[],
  selectedLetters: string[]
): string[] {
  const normalizedGrade = gradeLevel.trim() || 'VII';
  const result = new Set(existingRombels);
  for (const letter of selectedLetters) {
    const cleanLetter = letter.trim().toUpperCase();
    if (cleanLetter) {
      result.add(`${normalizedGrade} ${cleanLetter}`);
    }
  }
  return Array.from(result).sort((a, b) => a.localeCompare(b, 'id'));
}

/**
 * Mengevaluasi kelengkapan seluruh dokumen untuk Paket Siap Supervisi.
 */
export function getSupervisionReadiness(state: AppState): SupervisionDocItem[] {
  const rombelStudents = state.students.filter((s) => s.rombel === state.classMeta.activeRombel);
  const rombelJournals = state.journals.filter((j) => j.rombel === state.classMeta.activeRombel);
  const rombelAttendance = state.attendance.filter((a) => a.rombel === state.classMeta.activeRombel);
  const sumatifCount = state.questions.filter((q) => q.category === 'sumatif').length;
  const stsSasCount = state.questions.filter((q) => q.category === 'sts' || q.category === 'sas').length;

  return [
    {
      id: 'cp-tp',
      title: 'Capaian & Tujuan Pembelajaran (CP & TP)',
      filenameSuffix: 'CP_dan_TP',
      ready: state.cpText.trim().length > 10 && state.tps.length > 0,
      detail: `${state.tps.length} Tujuan Pembelajaran tersusun`,
    },
    {
      id: 'atp',
      title: 'Alur Tujuan Pembelajaran (ATP)',
      filenameSuffix: 'ATP',
      ready: state.tps.length > 0,
      detail: `Total ${state.tps.reduce((s, t) => s + t.jp, 0)} JP terpetakan`,
    },
    {
      id: 'prota',
      title: 'Program Tahunan (Prota)',
      filenameSuffix: 'Prota',
      ready: state.tps.length > 0,
      detail: `Semester Ganjil & Genap terdistribusi`,
    },
    {
      id: 'promes',
      title: 'Program Semester (Promes)',
      filenameSuffix: 'Promes',
      ready: state.tps.some((t) => t.promesWeeks.length > 0),
      detail: `${calculatePromesTotals(state.tps, state.classMeta.semester).allocatedWeeksCount} minggu efektif terisi`,
    },
    {
      id: 'silabus',
      title: 'Silabus Pembelajaran',
      filenameSuffix: 'Silabus',
      ready: state.tps.length > 0,
      detail: `${state.tps.length} materi pokok & sumber belajar`,
    },
    {
      id: 'modul-ajar',
      title: 'Modul Ajar / RPP',
      filenameSuffix: 'Modul_Ajar',
      ready: Object.keys(state.modulAjarMap).length > 0,
      detail: `${Object.keys(state.modulAjarMap).length} modul siap cetak`,
    },
    {
      id: 'lkpd',
      title: 'Lembar Kerja Peserta Didik (LKPD)',
      filenameSuffix: 'LKPD',
      ready: Object.keys(state.lkpdMap).length > 0,
      detail: `${Object.keys(state.lkpdMap).length} lembar aktivitas siap`,
    },
    {
      id: 'asesmen-sumatif',
      title: 'Asesmen Sumatif (Kisi-kisi, Soal & Kunci)',
      filenameSuffix: 'Asesmen_Sumatif',
      ready: sumatifCount > 0,
      detail: `${sumatifCount} butir soal tervalidasi`,
    },
    {
      id: 'soal-sts-sas',
      title: 'Soal STS dan SAS',
      filenameSuffix: 'Soal_STS_SAS',
      ready: stsSasCount > 0,
      detail: `${stsSasCount} butir soal ujian semester`,
    },
    {
      id: 'presensi',
      title: 'Daftar Presensi Siswa',
      filenameSuffix: 'Presensi',
      ready: rombelAttendance.length > 0,
      detail: `${rombelAttendance.length} pertemuan tercatat`,
    },
    {
      id: 'jurnal',
      title: 'Jurnal Mengajar Harian',
      filenameSuffix: 'Jurnal_Mengajar',
      ready: rombelJournals.length > 0,
      detail: `${rombelJournals.length} entri jurnal tersimpan`,
    },
    {
      id: 'daftar-nilai',
      title: 'Daftar Nilai & Rekap Rapor',
      filenameSuffix: 'Rekap_Nilai_Rapor',
      ready: rombelStudents.length > 0,
      detail: `${rombelStudents.length} peserta didik aktif`,
    },
  ];
}

export function formatIndonesianDate(isoDate: string): string {
  if (!isoDate) return '';
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) {
    return isoDate;
  }
  return `${day} ${months[monthIdx]} ${year}`;
}
