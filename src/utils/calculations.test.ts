import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAttendanceSummary,
  calculatePromesTotals,
  calculateStudentFinalGrade,
  createParallelRombels,
  formatIndonesianDate,
  generateRaporDescription,
} from './calculations';
import type { AttendanceEntry, LearningObjective, Student } from '../types/admin';

const sampleTps: LearningObjective[] = [
  {
    id: 'tp-1',
    code: '7.1',
    title: 'Operasi bilangan bulat',
    description: 'Menyelesaikan operasi hitung bilangan bulat.',
    topic: 'Bilangan Bulat',
    jp: 12,
    semester: 1,
    profilPelajar: 'Bernalar Kritis',
    assessmentMethod: 'Tes tertulis',
    learningActivities: 'Diskusi',
    resources: 'Buku Paket',
    promesWeeks: [1, 2, 3],
  },
  {
    id: 'tp-2',
    code: '7.2',
    title: 'Pecahan dan desimal',
    description: 'Mengoperasikan pecahan dan desimal.',
    topic: 'Pecahan',
    jp: 10,
    semester: 1,
    profilPelajar: 'Mandiri',
    assessmentMethod: 'LKPD',
    learningActivities: 'Eksplorasi',
    resources: 'Modul',
    promesWeeks: [4, 5, 6],
  },
];

const sampleStudent: Student = {
  id: 's1',
  nis: '2026001',
  nisn: '0092026001',
  name: 'Andi Pratama',
  gender: 'L',
  rombel: 'VII A',
  tpScores: { 'tp-1': 92, 'tp-2': 72 },
  stsScore: 84,
  sasScore: 88,
};

test('calculateStudentFinalGrade computes weighted final score, predicate, and mastery', () => {
  // tpAvg = (92+72)/2 = 82; final = 82*0.5 + 84*0.25 + 88*0.25 = 41 + 21 + 22 = 84
  const result = calculateStudentFinalGrade(sampleStudent, sampleTps, 75);
  assert.equal(result.tpAverage, 82);
  assert.equal(result.finalScore, 84);
  assert.equal(result.predicate, 'B');
  assert.equal(result.isComplete, true);
  assert.equal(result.highestTp?.code, '7.1');
  assert.equal(result.lowestTp?.code, '7.2');
});

test('generateRaporDescription reflects highest strength and lowest guidance area', () => {
  const desc = generateRaporDescription(sampleStudent, sampleTps, 75);
  assert.match(desc, /sangat baik dalam operasi bilangan bulat/i);
  assert.match(desc, /memerlukan bimbingan terarah dalam pecahan dan desimal/i);
});

test('generateRaporDescription honors custom override text when provided', () => {
  const custom = generateRaporDescription(
    { ...sampleStudent, customDescription: 'Ananda sangat aktif dalam diskusi kelas.' },
    sampleTps,
    75
  );
  assert.equal(custom, 'Ananda sangat aktif dalam diskusi kelas.');
});

test('calculateAttendanceSummary tallies H/S/I/A and attendance percentage accurately', () => {
  const entries: AttendanceEntry[] = [
    { date: '2026-07-14', rombel: 'VII A', records: { s1: 'H' } },
    { date: '2026-07-16', rombel: 'VII A', records: { s1: 'H' } },
    { date: '2026-07-21', rombel: 'VII A', records: { s1: 'S' } },
    { date: '2026-07-23', rombel: 'VII A', records: { s1: 'H' } },
    { date: '2026-07-23', rombel: 'VII B', records: { s1: 'A' } }, // ignored different rombel
  ];
  const summary = calculateAttendanceSummary('s1', 'VII A', entries);
  assert.equal(summary.hadir, 3);
  assert.equal(summary.sakit, 1);
  assert.equal(summary.izin, 0);
  assert.equal(summary.alpa, 0);
  assert.equal(summary.totalMeetings, 4);
  assert.equal(summary.percentage, 75);
});

test('calculatePromesTotals sums JP and distinct allocated weeks for active semester', () => {
  const totals = calculatePromesTotals(sampleTps, 'Ganjil');
  assert.equal(totals.activeCount, 2);
  assert.equal(totals.totalJp, 22);
  assert.equal(totals.allocatedWeeksCount, 6);
});

test('createParallelRombels adds selected parallel classes without duplicates', () => {
  const rombels = createParallelRombels('VII', ['VII A'], ['A', 'B', 'C']);
  assert.deepEqual(rombels, ['VII A', 'VII B', 'VII C']);
});

test('formatIndonesianDate formats ISO date into Indonesian long date', () => {
  assert.equal(formatIndonesianDate('2026-10-12'), '12 Oktober 2026');
});
