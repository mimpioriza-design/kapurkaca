import type {
  AppState,
  AttendanceEntry,
  AttendanceRollupFilter,
  LearningObjective,
  QuestionItem,
  Student,
} from '../types/admin';
import { calculateStudentFinalGrade } from './calculations';

export const STUDENT_CSV_HEADERS = ['NISN', 'NIS', 'Nama', 'L/P', 'Rombel', 'No_WA_Ortu', 'Kode_QR'] as const;

export function buildStudentCsvTemplate(defaultRombel: string): string {
  const rows = [
    STUDENT_CSV_HEADERS.join(','),
    `0091234901,2607101,"Nadia Putri Maharani",P,"${defaultRombel}",081234567890,QR-2607101`,
    `0091234902,2607102,"Rizky Aditya Pratama",L,"${defaultRombel}",081298765432,QR-2607102`,
  ];
  return rows.join('\n');
}

export interface CsvImportResult {
  validStudents: Student[];
  errors: string[];
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === ',' || ch === ';') && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseStudentCsvImport(
  csvText: string,
  fallbackRombel: string,
  tps: LearningObjective[]
): CsvImportResult {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      validStudents: [],
      errors: ['File CSV kosong atau hanya berisi header. Gunakan template resmi sistem.'],
    };
  }

  const headerCells = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const nisnIdx = headerCells.findIndex((h) => h === 'nisn' || h.includes('nisn'));
  const nisIdx = headerCells.findIndex((h) => h === 'nis' || (h.includes('nis') && !h.includes('nisn')));
  const nameIdx = headerCells.findIndex((h) => h.includes('nama'));
  const genderIdx = headerCells.findIndex((h) => h === 'l/p' || h.includes('kelamin') || h === 'jk');
  const rombelIdx = headerCells.findIndex((h) => h.includes('rombel') || h.includes('kelas'));
  const waIdx = headerCells.findIndex((h) => h.includes('wa') || h.includes('hp') || h.includes('telp'));
  const qrIdx = headerCells.findIndex((h) => h.includes('qr'));

  if ((nisIdx === -1 && nisnIdx === -1) || nameIdx === -1) {
    return {
      validStudents: [],
      errors: ['Format header tidak selaras. Minimal harus memiliki kolom NIS/NISN dan Nama sesuai template.'],
    };
  }

  const validStudents: Student[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const rawNis = nisIdx >= 0 ? (cols[nisIdx] ?? '').trim() : '';
    const rawNisn = nisnIdx >= 0 ? (cols[nisnIdx] ?? '').trim() : '';
    const nis = rawNis || rawNisn;
    const nisn = rawNisn || `009${nis.replace(/\D/g, '').padStart(7, '0').slice(-7)}`;
    const name = (cols[nameIdx] ?? '').trim();
    const rawGender = (genderIdx >= 0 ? cols[genderIdx] : 'L')?.trim().toUpperCase();
    const gender: 'L' | 'P' = rawGender === 'P' ? 'P' : 'L';
    const rombel = (rombelIdx >= 0 && cols[rombelIdx] ? cols[rombelIdx] : fallbackRombel).trim();
    const parentWa = waIdx >= 0 ? (cols[waIdx] ?? '').trim() : '';
    const qrCode =
      (qrIdx >= 0 && cols[qrIdx] ? cols[qrIdx] : `QR-${nis || Date.now() + i}`).trim();

    if (!nis || !name) {
      errors.push(`Baris ${i + 1}: NIS/NISN dan Nama tidak boleh kosong.`);
      continue;
    }

    const tpScores: Record<string, number> = {};
    tps.forEach((tp) => {
      tpScores[tp.id] = 0;
    });

    validStudents.push({
      id: `stu-imp-${nis.replace(/[^a-zA-Z0-9]/g, '')}-${i}`,
      nis,
      nisn,
      name,
      gender,
      rombel,
      qrCode,
      parentWa,
      tpScores,
      stsScore: 0,
      sasScore: 0,
    });
  }

  return { validStudents, errors };
}

/**
 * Menyaring entri presensi berdasarkan permintaan pengguna: per bulan, semester, tahun, atau rentang tanggal.
 */
export function filterAttendanceByPeriod(
  entries: AttendanceEntry[],
  rombel: string,
  filter: AttendanceRollupFilter
): AttendanceEntry[] {
  return entries
    .filter((entry) => {
      if (rombel !== 'SEMUA' && entry.rombel !== rombel) return false;
      if (filter.mode === 'bulan') {
        return entry.date.startsWith(filter.month);
      }
      if (filter.mode === 'tahun') {
        return entry.date.startsWith(filter.year);
      }
      if (filter.mode === 'semester') {
        const monthNum = Number(entry.date.slice(5, 7));
        const yearMatch = entry.date.startsWith(filter.year);
        if (!yearMatch) return false;
        return filter.semester === 'Ganjil' ? monthNum >= 7 && monthNum <= 12 : monthNum >= 1 && monthNum <= 6;
      }
      // rentang
      if (filter.startDate && entry.date < filter.startDate) return false;
      if (filter.endDate && entry.date > filter.endDate) return false;
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function buildAttendancePeriodLabel(filter: AttendanceRollupFilter): string {
  const monthNames = [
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
  if (filter.mode === 'bulan') {
    const [yr, mo] = filter.month.split('-');
    const idx = Number(mo) - 1;
    return `Bulan ${monthNames[idx] ?? mo} ${yr}`;
  }
  if (filter.mode === 'semester') {
    return `Semester ${filter.semester} Tahun ${filter.year}`;
  }
  if (filter.mode === 'tahun') {
    return `Rekap Tahunan ${filter.year}`;
  }
  return `Periode ${filter.startDate || '-'} s.d. ${filter.endDate || '-'}`;
}

/**
 * Mencari siswa berdasarkan hasil pindai QR code (NIS atau Kode QR).
 */
export function findStudentByQrCode(students: Student[], rawCode: string): Student | undefined {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) return undefined;
  return students.find((s) => {
    const qr = (s.qrCode || `QR-${s.nis}`).toUpperCase();
    return qr === normalized || s.nis.toUpperCase() === normalized;
  });
}

/**
 * Penilaian otomatis CBT untuk soal pilihan ganda dan pencocokan kunci jawaban uraian singkat.
 */
export function gradeCbtAttempt(
  questions: QuestionItem[],
  answers: Record<string, string>
): { score: number; correctCount: number; totalQuestions: number } {
  if (questions.length === 0) {
    return { score: 0, correctCount: 0, totalQuestions: 0 };
  }

  let correctCount = 0;
  for (const q of questions) {
    const rawAns = (answers[q.id] ?? '').trim().toUpperCase();
    const expected = q.answerKey.trim().toUpperCase();
    if (!rawAns) continue;

    if (q.type === 'PG') {
      const firstLetter = rawAns.charAt(0);
      if (firstLetter === expected.charAt(0) || rawAns === expected) {
        correctCount += 1;
      }
    } else {
      if (rawAns === expected || rawAns.includes(expected) || expected.includes(rawAns)) {
        correctCount += 1;
      }
    }
  }

  const score = Math.round((correctCount / questions.length) * 100);
  return { score, correctCount, totalQuestions: questions.length };
}

/**
 * Membangun tautan WhatsApp (wa.me) untuk siswa menghubungi wali kelasnya.
 */
export function normalizeIndonesianWaNumber(phoneRaw: string): string {
  let digits = phoneRaw.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  } else if (!digits.startsWith('62') && digits.length >= 9) {
    digits = `62${digits}`;
  }
  return digits;
}

export function buildWhatsAppLink(
  phoneRaw: string,
  studentName: string,
  rombel: string,
  schoolName: string,
  customTopic?: string
): string {
  const digits = normalizeIndonesianWaNumber(phoneRaw);
  const topic = customTopic?.trim() || 'izin bertanya mengenai tugas/pembelajaran hari ini';
  const text = `Assalamu'alaikum / Selamat pagi Bapak/Ibu Wali Kelas ${rombel} ${schoolName}. Saya ${studentName} (${rombel}) ingin ${topic}. Terima kasih.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/**
 * Membangun tautan WhatsApp terstruktur dari formulir perihal + inti pesan siswa ke wali kelas.
 */
export function buildStructuredWhatsAppLink(params: {
  phoneRaw: string;
  schoolName: string;
  studentName: string;
  studentNisn: string;
  rombel: string;
  category: string;
  subject: string;
  body: string;
}): string {
  const digits = normalizeIndonesianWaNumber(params.phoneRaw);
  const lines = [
    `Assalamu'alaikum / Selamat pagi Bapak/Ibu Wali Kelas ${params.rombel} ${params.schoolName}.`,
    '',
    `*[${params.category.toUpperCase()}]*`,
    `Perihal: ${params.subject.trim()}`,
    `Nama Siswa: ${params.studentName}`,
    `NISN / Kelas: ${params.studentNisn} / ${params.rombel}`,
    '',
    `Pesan:`,
    params.body.trim(),
    '',
    'Terima kasih.',
  ];
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

/**
 * Menyusun data grafik untuk Dashboard Kepala Sekolah per sekolah:
 * - Tren kehadiran per bulan
 * - Rata-rata nilai per TP & STS/SAS
 * - Ringkasan per rombel
 */
export function computePrincipalAnalytics(state: AppState) {
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthBuckets = new Map<string, { hadir: number; sakit: number; izin: number; alpa: number; total: number }>();

  state.attendance.forEach((entry) => {
    const key = entry.date.slice(0, 7); // YYYY-MM
    const bucket = monthBuckets.get(key) ?? { hadir: 0, sakit: 0, izin: 0, alpa: 0, total: 0 };
    Object.values(entry.records).forEach((st) => {
      bucket.total += 1;
      if (st === 'H') bucket.hadir += 1;
      else if (st === 'S') bucket.sakit += 1;
      else if (st === 'I') bucket.izin += 1;
      else if (st === 'A') bucket.alpa += 1;
    });
    monthBuckets.set(key, bucket);
  });

  const attendanceTrend = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, b]) => {
      const mIdx = Number(key.slice(5, 7)) - 1;
      return {
        bulan: `${monthNames[mIdx] ?? key.slice(5, 7)} ${key.slice(2, 4)}`,
        hadirPersen: b.total > 0 ? Math.round((b.hadir / b.total) * 100) : 0,
        hadir: b.hadir,
        tidakHadir: b.sakit + b.izin + b.alpa,
      };
    });

  const activeSemNum = state.classMeta.semester === 'Ganjil' ? 1 : 2;
  const semesterTps = state.tps.filter((t) => t.semester === activeSemNum);

  const tpAverages = semesterTps.map((tp) => {
    const scores = state.students
      .map((s) => s.tpScores[tp.id])
      .filter((v): v is number => typeof v === 'number' && v > 0);
    const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    return {
      label: `TP ${tp.code}`,
      judul: tp.title,
      rataRata: avg,
      kktp: state.classMeta.kktp,
    };
  });

  const rombelSummary = state.classMeta.rombels.map((rombel) => {
    const stuList = state.students.filter((s) => s.rombel === rombel);
    const finals = stuList.map((s) => calculateStudentFinalGrade(s, semesterTps, state.classMeta.kktp));
    const avgFinal =
      finals.length > 0 ? Math.round(finals.reduce((sum, f) => sum + f.finalScore, 0) / finals.length) : 0;
    const tuntasCount = finals.filter((f) => f.isComplete).length;
    return {
      rombel,
      jumlahSiswa: stuList.length,
      rataNilai: avgFinal,
      tuntasPersen: stuList.length > 0 ? Math.round((tuntasCount / stuList.length) * 100) : 0,
    };
  });

  return {
    attendanceTrend,
    tpAverages,
    rombelSummary,
  };
}
