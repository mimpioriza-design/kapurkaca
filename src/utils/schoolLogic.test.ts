import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStructuredWhatsAppLink,
  buildStudentCsvTemplate,
  buildWhatsAppLink,
  filterAttendanceByPeriod,
  findStudentByQrCode,
  gradeCbtAttempt,
  parseStudentCsvImport,
} from './schoolLogic';
import type { AttendanceEntry, LearningObjective, QuestionItem, Student } from '../types/admin';

const sampleTps: LearningObjective[] = [
  {
    id: 'tp-1',
    code: '7.1',
    title: 'Operasi bilangan bulat',
    description: 'Menghitung bilangan bulat',
    topic: 'Bilangan',
    jp: 10,
    semester: 1,
    profilPelajar: 'Mandiri',
    assessmentMethod: 'Tes',
    learningActivities: 'Diskusi',
    resources: 'Buku',
    promesWeeks: [1, 2],
  },
];

test('parseStudentCsvImport parses template CSV cleanly and rejects invalid rows', () => {
  const csv = buildStudentCsvTemplate('VII A');
  const parsed = parseStudentCsvImport(csv, 'VII A', sampleTps);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.validStudents.length, 2);
  assert.equal(parsed.validStudents[0].nisn, '0091234901');
  assert.equal(parsed.validStudents[0].nis, '2607101');
  assert.equal(parsed.validStudents[0].gender, 'P');
  assert.equal(parsed.validStudents[0].qrCode, 'QR-2607101');

  const broken = parseStudentCsvImport('NIS,Nama\n,TanpaNIS', 'VII A', sampleTps);
  assert.equal(broken.validStudents.length, 0);
  assert.equal(broken.errors.length, 1);
});

test('filterAttendanceByPeriod filters by month, semester, year, and date range', () => {
  const entries: AttendanceEntry[] = [
    { date: '2026-08-10', rombel: 'VII A', records: { s1: 'H' } },
    { date: '2026-10-12', rombel: 'VII A', records: { s1: 'S' } },
    { date: '2026-02-15', rombel: 'VII A', records: { s1: 'H' } },
    { date: '2025-10-12', rombel: 'VII A', records: { s1: 'H' } },
  ];

  const octOnly = filterAttendanceByPeriod(entries, 'VII A', {
    mode: 'bulan',
    month: '2026-10',
    year: '2026',
    startDate: '',
    endDate: '',
    semester: 'Ganjil',
  });
  assert.equal(octOnly.length, 1);
  assert.equal(octOnly[0].date, '2026-10-12');

  const year2026 = filterAttendanceByPeriod(entries, 'VII A', {
    mode: 'tahun',
    month: '2026-10',
    year: '2026',
    startDate: '',
    endDate: '',
    semester: 'Ganjil',
  });
  assert.equal(year2026.length, 3);

  const semGanjil = filterAttendanceByPeriod(entries, 'VII A', {
    mode: 'semester',
    month: '2026-10',
    year: '2026',
    startDate: '',
    endDate: '',
    semester: 'Ganjil',
  });
  assert.equal(semGanjil.length, 2);
});

test('findStudentByQrCode matches QR code or NIS case-insensitively', () => {
  const students: Student[] = [
    {
      id: 's1',
      nis: '2607001',
      nisn: '0092607001',
      name: 'Andi Pratama',
      gender: 'L',
      rombel: 'VII A',
      qrCode: 'QR-2607001',
      tpScores: {},
      stsScore: 80,
      sasScore: 85,
    },
  ];
  assert.equal(findStudentByQrCode(students, 'qr-2607001')?.id, 's1');
  assert.equal(findStudentByQrCode(students, '2607001')?.id, 's1');
  assert.equal(findStudentByQrCode(students, 'UNKNOWN'), undefined);
});

test('gradeCbtAttempt accurately scores PG and Uraian questions', () => {
  const questions: QuestionItem[] = [
    {
      id: 'q1',
      tpId: 'tp-1',
      tpCode: '7.1',
      category: 'sumatif',
      type: 'PG',
      cognitiveLevel: 'C2',
      indicator: 'Indikator 1',
      stem: '2 + 2 = ?',
      options: ['A. 3', 'B. 4'],
      answerKey: 'B',
      explanation: '4',
      weight: 50,
    },
    {
      id: 'q2',
      tpId: 'tp-1',
      tpCode: '7.1',
      category: 'sumatif',
      type: 'Uraian',
      cognitiveLevel: 'C3',
      indicator: 'Indikator 2',
      stem: 'Hasil 10 - 4',
      answerKey: '6',
      explanation: '6',
      weight: 50,
    },
  ];
  const full = gradeCbtAttempt(questions, { q1: 'B. 4', q2: '6' });
  assert.equal(full.score, 100);
  assert.equal(full.correctCount, 2);

  const half = gradeCbtAttempt(questions, { q1: 'A. 3', q2: '6' });
  assert.equal(half.score, 50);
  assert.equal(half.correctCount, 1);
});

test('buildWhatsAppLink normalizes Indonesian phone numbers and encodes student message', () => {
  const link = buildWhatsAppLink('0812-3456-7890', 'Andi Pratama', 'VII A', 'SMP Nusantara');
  assert.ok(link.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(decodeURIComponent(link).includes('Andi Pratama'));
  assert.ok(decodeURIComponent(link).includes('VII A'));
});

test('buildStructuredWhatsAppLink formats category, perihal, NISN, and body for Wali Kelas', () => {
  const link = buildStructuredWhatsAppLink({
    phoneRaw: '0812-2233-4455',
    studentName: 'Andi Pratama',
    studentNisn: '0092607001',
    rombel: 'VII A',
    schoolName: 'SMP NUSANTARA MANDIRI',
    category: 'Izin Tidak Masuk',
    subject: 'Izin Acara Keluarga',
    body: 'Mohon izin tidak mengikuti pelajaran hari Jumat karena acara keluarga.',
  });
  assert.ok(link.startsWith('https://wa.me/6281222334455?text='));
  const decoded = decodeURIComponent(link);
  assert.ok(decoded.includes('0092607001'));
  assert.ok(decoded.includes('[IZIN TIDAK MASUK]'));
  assert.ok(decoded.includes('Izin Acara Keluarga'));
  assert.ok(decoded.includes('acara keluarga'));
});
