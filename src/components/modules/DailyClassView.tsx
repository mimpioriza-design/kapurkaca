import { useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import type {
  AppState,
  AttendanceStatus,
  Student,
  TeachingJournalEntry,
} from '../../types/admin';
import {
  calculateAttendanceSummary,
  calculateStudentFinalGrade,
  clampScore,
  formatIndonesianDate,
} from '../../utils/calculations';

interface DailyClassViewProps {
  mode: 'presensi' | 'jurnal' | 'daftar-nilai';
  state: AppState;
  onSetAttendance: (date: string, studentId: string, status: AttendanceStatus) => void;
  onAddJournal: (entry: TeachingJournalEntry) => void;
  onDeleteJournal: (journalId: string) => void;
  onUpdateStudentScore: (
    studentId: string,
    field: { type: 'tp'; tpId: string } | { type: 'sts' } | { type: 'sas' },
    value: number
  ) => void;
  onAddStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onOpenPrint: () => void;
}

const ATTENDANCE_OPTIONS: Array<{ code: AttendanceStatus; label: string; activeClass: string }> = [
  { code: 'H', label: 'Hadir', activeClass: 'bg-blue-700 text-white border-blue-700' },
  { code: 'S', label: 'Sakit', activeClass: 'bg-amber-600 text-white border-amber-600' },
  { code: 'I', label: 'Izin', activeClass: 'bg-sky-700 text-white border-sky-700' },
  { code: 'A', label: 'Alpa', activeClass: 'bg-rose-700 text-white border-rose-700' },
];

export function DailyClassView({
  mode,
  state,
  onSetAttendance,
  onAddJournal,
  onDeleteJournal,
  onUpdateStudentScore,
  onAddStudent,
  onDeleteStudent,
  onOpenPrint,
}: DailyClassViewProps) {
  const { classMeta, tps, students, attendance, journals } = state;
  const activeRombel = classMeta.activeRombel;
  const activeStudents = students.filter((s) => s.rombel === activeRombel);
  const activeSemNum = classMeta.semester === 'Ganjil' ? 1 : 2;
  const semesterTps = tps.filter((t) => t.semester === activeSemNum);

  const rombelAttendance = attendance.filter((a) => a.rombel === activeRombel);
  const defaultDate = rombelAttendance[rombelAttendance.length - 1]?.date ?? state.profile.signDate;
  const [selectedDate, setSelectedDate] = useState(defaultDate);

  // Journal form state
  const [jDate, setJDate] = useState(state.profile.signDate);
  const [jPeriod, setJPeriod] = useState('Jam ke 1–2');
  const [jTpCode, setJTpCode] = useState(semesterTps[0]?.code ?? tps[0]?.code ?? '7.1');
  const [jMaterial, setJMaterial] = useState(semesterTps[0]?.title ?? '');
  const [jActivity, setJActivity] = useState('');
  const [jAttendanceNote, setJAttendanceNote] = useState('Seluruh siswa hadir.');
  const [jReflection, setJReflection] = useState('');
  const [jError, setJError] = useState<string | null>(null);

  // Add student state
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentNis, setNewStudentNis] = useState('');
  const [newStudentGender, setNewStudentGender] = useState<'L' | 'P'>('L');
  const [stuError, setStuError] = useState<string | null>(null);

  const currentAttendanceRecord =
    rombelAttendance.find((a) => a.date === selectedDate)?.records ?? {};

  const handleSaveJournal = () => {
    if (!jMaterial.trim() || !jActivity.trim()) {
      setJError('Materi dan kegiatan pembelajaran wajib diisi.');
      return;
    }
    setJError(null);
    onAddJournal({
      id: `jrn-${Date.now()}`,
      date: jDate,
      rombel: activeRombel,
      period: jPeriod.trim() || 'Jam ke 1–2',
      tpCode: jTpCode,
      material: jMaterial.trim(),
      activity: jActivity.trim(),
      attendanceNote: jAttendanceNote.trim() || 'Lengkap hadir.',
      reflection: jReflection.trim() || 'Pembelajaran berjalan sesuai rencana.',
    });
    setJActivity('');
    setJReflection('');
  };

  const handleAddStudent = () => {
    if (!newStudentName.trim()) {
      setStuError('Nama peserta didik wajib diisi.');
      return;
    }
    setStuError(null);
    const tpScores: Record<string, number> = {};
    semesterTps.forEach((tp) => {
      tpScores[tp.id] = 80;
    });
    const nisVal =
      newStudentNis.trim() || `2607${String(activeStudents.length + 1).padStart(3, '0')}`;
    onAddStudent({
      id: `stu-${Date.now()}`,
      nis: nisVal,
      nisn: `009${nisVal}`.slice(0, 10),
      name: newStudentName.trim(),
      gender: newStudentGender,
      rombel: activeRombel,
      qrCode: `QR-${nisVal}`,
      tpScores,
      stsScore: 80,
      sasScore: 80,
    });
    setNewStudentName('');
    setNewStudentNis('');
  };

  const rombelJournals = journals.filter((j) => j.rombel === activeRombel);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'presensi'
              ? `Presensi Harian · ${activeRombel}`
              : mode === 'jurnal'
                ? `Jurnal Mengajar · ${activeRombel}`
                : `Daftar Nilai · ${activeRombel}`}
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            {mode === 'presensi'
              ? 'Catat kehadiran siswa per pertemuan. Rekap H/S/I/A dan persentase terhitung otomatis.'
              : mode === 'jurnal'
                ? 'Catat materi, aktivitas, serta refleksi harian setiap selesai mengajar di kelas.'
                : 'Input nilai tiap TP, STS, dan SAS. Nilai akhir, ketuntasan KKTP, serta Deskripsi Rapor langsung diperbarui.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPrint}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
        >
          <Printer className="h-4 w-4" />
          Cetak / Unduh Word
        </button>
      </div>

      {/* PRESENSI VIEW */}
      {mode === 'presensi' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900/10 pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="presensi-date" className="text-xs font-bold text-slate-700">
                Tanggal Pertemuan:
              </label>
              <input
                id="presensi-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="glass-input rounded-xl px-3.5 py-2 text-sm font-mono-num"
              />
              <span className="text-xs font-medium text-slate-600">
                {formatIndonesianDate(selectedDate)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                activeStudents.forEach((s) => onSetAttendance(selectedDate, s.id, 'H'));
              }}
              className="rounded-xl border border-slate-300 bg-white/85 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white"
            >
              Tandai Semua Hadir
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-900/15 text-xs font-bold text-slate-700">
                  <th className="py-3 pr-3 w-12">No</th>
                  <th className="py-3 pr-3 w-24">NIS</th>
                  <th className="py-3 pr-4">Nama Peserta Didik</th>
                  <th className="py-3 pr-4">Status ({selectedDate.slice(5)})</th>
                  <th className="py-3 text-right">Rekap H/S/I/A</th>
                  <th className="py-3 pl-4 text-right">Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/10">
                {activeStudents.map((stu, idx) => {
                  const status = currentAttendanceRecord[stu.id] ?? 'H';
                  const summary = calculateAttendanceSummary(stu.id, activeRombel, attendance);
                  return (
                    <tr key={stu.id} className="hover:bg-white/55">
                      <td className="py-3 pr-3 font-mono-num text-xs text-slate-600">{idx + 1}</td>
                      <td className="py-3 pr-3 font-mono-num text-xs text-slate-600">{stu.nis}</td>
                      <td className="py-3 pr-4 font-semibold text-slate-900">{stu.name}</td>
                      <td className="py-3 pr-4">
                        <div className="inline-flex gap-1.5" role="group" aria-label={`Status hadir ${stu.name}`}>
                          {ATTENDANCE_OPTIONS.map((opt) => {
                            const active = status === opt.code;
                            return (
                              <button
                                key={opt.code}
                                type="button"
                                onClick={() => onSetAttendance(selectedDate, stu.id, opt.code)}
                                aria-label={`${opt.label} untuk ${stu.name}`}
                                aria-pressed={active}
                                className={`h-8 w-9 rounded-lg border text-xs font-bold transition-colors ${
                                  active
                                    ? opt.activeClass
                                    : 'border-slate-300 bg-white/80 text-slate-700 hover:bg-white'
                                }`}
                              >
                                {opt.code}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3 text-right font-mono-num text-xs text-slate-700">
                        {summary.hadir} / {summary.sakit} / {summary.izin} / {summary.alpa}
                      </td>
                      <td className="py-3 pl-4 text-right font-mono-num text-sm font-bold text-slate-900">
                        {summary.percentage}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* JURNAL MENGAJAR VIEW */}
      {mode === 'jurnal' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-panel rounded-2xl p-6 lg:col-span-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-900/10 pb-2.5">
              Catat Jurnal Mengajar Baru
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="j-date" className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal
                </label>
                <input
                  id="j-date"
                  type="date"
                  value={jDate}
                  onChange={(e) => setJDate(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="j-period" className="block text-xs font-semibold text-slate-700 mb-1">
                  Jam Pelajaran
                </label>
                <input
                  id="j-period"
                  type="text"
                  value={jPeriod}
                  onChange={(e) => setJPeriod(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="j-tp" className="block text-xs font-semibold text-slate-700 mb-1">
                Pilih Tujuan Pembelajaran
              </label>
              <select
                id="j-tp"
                value={jTpCode}
                onChange={(e) => {
                  setJTpCode(e.target.value);
                  const found = tps.find((t) => t.code === e.target.value);
                  if (found) setJMaterial(found.title);
                }}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm"
              >
                {tps.map((tp) => (
                  <option key={tp.id} value={tp.code}>
                    TP {tp.code} — {tp.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="j-material" className="block text-xs font-semibold text-slate-700 mb-1">
                Materi Pokok
              </label>
              <input
                id="j-material"
                type="text"
                value={jMaterial}
                onChange={(e) => setJMaterial(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="j-activity" className="block text-xs font-semibold text-slate-700 mb-1">
                Kegiatan Pembelajaran di Kelas
              </label>
              <textarea
                id="j-activity"
                rows={3}
                value={jActivity}
                onChange={(e) => setJActivity(e.target.value)}
                placeholder="Contoh: Diskusi kelompok LKPD, latihan soal 1–5, dan presentasi."
                className="glass-input w-full rounded-xl p-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="j-att" className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Kehadiran
              </label>
              <input
                id="j-att"
                type="text"
                value={jAttendanceNote}
                onChange={(e) => setJAttendanceNote(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="j-ref" className="block text-xs font-semibold text-slate-700 mb-1">
                Refleksi / Tindak Lanjut
              </label>
              <textarea
                id="j-ref"
                rows={2}
                value={jReflection}
                onChange={(e) => setJReflection(e.target.value)}
                placeholder="Catatan ketercapaian atau rencana remedial..."
                className="glass-input w-full rounded-xl p-3 text-sm"
              />
            </div>

            {jError && <p className="text-xs font-medium text-rose-700">{jError}</p>}

            <button
              type="button"
              onClick={handleSaveJournal}
              className="w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              Simpan Jurnal Mengajar
            </button>
          </div>

          <div className="glass-panel rounded-2xl p-6 lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-2.5">
              <h2 className="text-base font-bold text-slate-900">Riwayat Jurnal Mengajar</h2>
              <span className="font-mono-num text-xs font-semibold text-slate-600">
                {rombelJournals.length} pertemuan
              </span>
            </div>

            {rombelJournals.length === 0 ? (
              <p className="text-sm text-slate-600">
                Belum ada catatan jurnal untuk rombel {activeRombel}.
              </p>
            ) : (
              <div className="divide-y divide-slate-900/10">
                {rombelJournals.map((entry) => (
                  <article key={entry.id} className="py-4 first:pt-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-blue-700">
                          {formatIndonesianDate(entry.date)} · {entry.period} · TP {entry.tpCode}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 mt-0.5">{entry.material}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteJournal(entry.id)}
                        aria-label={`Hapus jurnal ${entry.material}`}
                        className="text-slate-500 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-700">{entry.activity}</p>
                    <p className="text-xs text-slate-600">
                      Absensi: {entry.attendanceNote} · Refleksi: {entry.reflection}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DAFTAR NILAI VIEW */}
      {mode === 'daftar-nilai' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-900/15 text-xs font-bold text-slate-700">
                  <th className="py-3 pr-3 w-10">No</th>
                  <th className="py-3 pr-4">Nama Peserta Didik</th>
                  {semesterTps.map((tp) => (
                    <th key={tp.id} className="py-3 px-2 text-center font-mono-num">
                      TP {tp.code}
                    </th>
                  ))}
                  <th className="py-3 px-2 text-center font-mono-num">STS</th>
                  <th className="py-3 px-2 text-center font-mono-num">SAS</th>
                  <th className="py-3 px-3 text-right font-mono-num">Nilai Akhir</th>
                  <th className="py-3 pl-3 text-right">Status</th>
                  <th className="py-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/10">
                {activeStudents.map((stu, idx) => {
                  const summary = calculateStudentFinalGrade(stu, semesterTps, classMeta.kktp);
                  return (
                    <tr key={stu.id} className="hover:bg-white/55">
                      <td className="py-2.5 pr-3 font-mono-num text-xs text-slate-600">{idx + 1}</td>
                      <td className="py-2.5 pr-4">
                        <div className="font-semibold text-slate-900">{stu.name}</div>
                        <div className="font-mono-num text-[11px] text-slate-500">{stu.nis}</div>
                      </td>
                      {semesterTps.map((tp) => (
                        <td key={tp.id} className="py-2.5 px-1.5 text-center">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            aria-label={`Nilai TP ${tp.code} ${stu.name}`}
                            value={stu.tpScores[tp.id] ?? 0}
                            onChange={(e) =>
                              onUpdateStudentScore(
                                stu.id,
                                { type: 'tp', tpId: tp.id },
                                clampScore(Number(e.target.value))
                              )
                            }
                            className="glass-input w-16 rounded-lg px-2 py-1.5 text-center font-mono-num text-xs font-semibold"
                          />
                        </td>
                      ))}
                      <td className="py-2.5 px-1.5 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Nilai STS ${stu.name}`}
                          value={stu.stsScore}
                          onChange={(e) =>
                            onUpdateStudentScore(stu.id, { type: 'sts' }, clampScore(Number(e.target.value)))
                          }
                          className="glass-input w-16 rounded-lg px-2 py-1.5 text-center font-mono-num text-xs font-semibold"
                        />
                      </td>
                      <td className="py-2.5 px-1.5 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Nilai SAS ${stu.name}`}
                          value={stu.sasScore}
                          onChange={(e) =>
                            onUpdateStudentScore(stu.id, { type: 'sas' }, clampScore(Number(e.target.value)))
                          }
                          className="glass-input w-16 rounded-lg px-2 py-1.5 text-center font-mono-num text-xs font-semibold"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-sm font-bold text-blue-700">
                        {summary.finalScore} ({summary.predicate})
                      </td>
                      <td
                        className={`py-2.5 pl-3 text-right text-xs font-semibold ${
                          summary.isComplete ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {summary.isComplete ? 'Tuntas' : 'Perlu Bimbingan'}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(stu.id)}
                          aria-label={`Hapus siswa ${stu.name}`}
                          className="text-slate-400 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Add Student Inline Form */}
          <div className="border-t border-slate-900/10 pt-4 space-y-2.5">
            <div className="text-xs font-bold text-slate-800">Tambah Peserta Didik ke {activeRombel}</div>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                placeholder="Nama lengkap siswa"
                aria-label="Nama lengkap siswa baru"
                className="glass-input flex-1 min-w-[200px] rounded-xl px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={newStudentNis}
                onChange={(e) => setNewStudentNis(e.target.value)}
                placeholder="NIS (opsional)"
                aria-label="NIS siswa baru"
                className="glass-input w-36 rounded-xl px-3 py-2 text-sm font-mono-num"
              />
              <select
                aria-label="Jenis kelamin siswa baru"
                value={newStudentGender}
                onChange={(e) => setNewStudentGender(e.target.value as 'L' | 'P')}
                className="glass-input rounded-xl px-3 py-2 text-sm"
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
              <button
                type="button"
                onClick={handleAddStudent}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Tambah Siswa
              </button>
            </div>
            {stuError && <p className="text-xs font-medium text-rose-700">{stuError}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
