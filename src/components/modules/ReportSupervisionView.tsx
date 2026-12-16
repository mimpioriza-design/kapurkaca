import { useState } from 'react';
import { CheckCircle2, Download, Printer, RotateCcw } from 'lucide-react';
import type { AppState, ModuleId } from '../../types/admin';
import {
  calculateAttendanceSummary,
  calculateStudentFinalGrade,
  generateRaporDescription,
  getSupervisionReadiness,
} from '../../utils/calculations';
import { exportStudentsToCsv } from '../../utils/wordExport';

interface ReportSupervisionViewProps {
  mode: 'deskripsi-rapor' | 'rekap-rapor' | 'supervisi';
  state: AppState;
  onUpdateStudentDescription: (studentId: string, customDescription: string | undefined) => void;
  onOpenPrint: (docId: ModuleId) => void;
}

export function ReportSupervisionView({
  mode,
  state,
  onUpdateStudentDescription,
  onOpenPrint,
}: ReportSupervisionViewProps) {
  const { classMeta, tps, students, attendance } = state;
  const activeRombel = classMeta.activeRombel;
  const activeStudents = students.filter((s) => s.rombel === activeRombel);
  const activeSemNum = classMeta.semester === 'Ganjil' ? 1 : 2;
  const semesterTps = tps.filter((t) => t.semester === activeSemNum);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const supervisionDocs = getSupervisionReadiness(state);
  const readyCount = supervisionDocs.filter((d) => d.ready).length;

  const handleExportCsv = () => {
    const rows = activeStudents.map((stu, idx) => {
      const grade = calculateStudentFinalGrade(stu, semesterTps, classMeta.kktp);
      const att = calculateAttendanceSummary(stu.id, activeRombel, attendance);
      const desc = generateRaporDescription(stu, semesterTps, classMeta.kktp);
      return {
        No: idx + 1,
        NIS: stu.nis,
        Nama: stu.name,
        Rombel: stu.rombel,
        Rata_TP: grade.tpAverage,
        STS: stu.stsScore,
        SAS: stu.sasScore,
        Nilai_Akhir: grade.finalScore,
        Predikat: grade.predicate,
        Kehadiran_Persen: att.percentage,
        Deskripsi_Rapor: desc,
      };
    });
    const ok = exportStudentsToCsv(
      rows,
      `Rekap_Nilai_eRapor_${classMeta.subject}_${activeRombel}_${classMeta.academicYear}`
    );
    if (ok) {
      setExportNotice('File CSV rekap e-Rapor berhasil diunduh.');
      setTimeout(() => setExportNotice(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'deskripsi-rapor'
              ? `Deskripsi Rapor · ${activeRombel}`
              : mode === 'rekap-rapor'
                ? `Rekap Nilai Rapor · ${activeRombel}`
                : 'Paket Siap Supervisi'}
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            {mode === 'deskripsi-rapor'
              ? 'Deskripsi capaian tiap peserta didik tersusun otomatis dari nilai TP tertinggi dan terendah, serta dapat disunting bebas.'
              : mode === 'rekap-rapor'
                ? 'Leger nilai akhir semester lengkap dengan predikat, kehadiran, dan tombol ekspor e-Rapor.'
                : 'Seluruh berkas administrasi satu semester terhimpun rapi, siap cetak gabungan berkop surat atau unduh Word.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {mode === 'rekap-rapor' && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/90 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-white transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Ekspor CSV e-Rapor
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenPrint(mode)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            {mode === 'supervisi' ? 'Cetak & Unduh Paket Gabungan' : 'Cetak / Unduh Word'}
          </button>
        </div>
      </div>

      {exportNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {exportNotice}
        </div>
      )}

      {/* DESKRIPSI RAPOR */}
      {mode === 'deskripsi-rapor' && (
        <div className="space-y-3.5">
          {activeStudents.map((stu) => {
            const summary = calculateStudentFinalGrade(stu, semesterTps, classMeta.kktp);
            const description = generateRaporDescription(stu, semesterTps, classMeta.kktp);
            const hasOverride = Boolean(stu.customDescription && stu.customDescription.trim().length > 0);

            return (
              <div key={stu.id} className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{stu.name}</h2>
                    <div className="text-xs text-slate-600">
                      NIS {stu.nis} · Tertinggi: {summary.highestTp ? `TP ${summary.highestTp.code} (${summary.highestTp.score})` : '-'} · Terendah: {summary.lowestTp ? `TP ${summary.lowestTp.code} (${summary.lowestTp.score})` : '-'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {hasOverride && (
                      <button
                        type="button"
                        onClick={() => onUpdateStudentDescription(stu.id, undefined)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset Otomatis
                      </button>
                    )}
                    <div className="font-mono-num text-xl font-bold text-blue-700">
                      {summary.finalScore}
                    </div>
                  </div>
                </div>

                <textarea
                  rows={2}
                  aria-label={`Deskripsi rapor ${stu.name}`}
                  value={description}
                  onChange={(e) => onUpdateStudentDescription(stu.id, e.target.value)}
                  className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed text-slate-800"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* REKAP NILAI RAPOR */}
      {mode === 'rekap-rapor' && (
        <div className="glass-panel rounded-2xl p-6 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-900/15 text-xs font-bold text-slate-700">
                <th className="py-3 pr-3 w-10">No</th>
                <th className="py-3 pr-3 w-24">NIS</th>
                <th className="py-3 pr-4">Nama Peserta Didik</th>
                <th className="py-3 px-2 text-right font-mono-num">Rata TP</th>
                <th className="py-3 px-2 text-right font-mono-num">STS</th>
                <th className="py-3 px-2 text-right font-mono-num">SAS</th>
                <th className="py-3 px-3 text-right font-mono-num">Nilai Rapor</th>
                <th className="py-3 px-2 text-center">Predikat</th>
                <th className="py-3 px-3 text-right font-mono-num">Kehadiran</th>
                <th className="py-3 pl-3 text-right">Ketuntasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/10">
              {activeStudents.map((stu, idx) => {
                const grade = calculateStudentFinalGrade(stu, semesterTps, classMeta.kktp);
                const att = calculateAttendanceSummary(stu.id, activeRombel, attendance);
                return (
                  <tr key={stu.id} className="hover:bg-white/55">
                    <td className="py-3 pr-3 font-mono-num text-xs text-slate-600">{idx + 1}</td>
                    <td className="py-3 pr-3 font-mono-num text-xs text-slate-600">{stu.nis}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{stu.name}</td>
                    <td className="py-3 px-2 text-right font-mono-num text-slate-700">{grade.tpAverage}</td>
                    <td className="py-3 px-2 text-right font-mono-num text-slate-700">{stu.stsScore}</td>
                    <td className="py-3 px-2 text-right font-mono-num text-slate-700">{stu.sasScore}</td>
                    <td className="py-3 px-3 text-right font-mono-num text-base font-bold text-blue-700">
                      {grade.finalScore}
                    </td>
                    <td className="py-3 px-2 text-center font-mono-num font-bold text-slate-900">
                      {grade.predicate}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-xs text-slate-700">
                      {att.percentage}%
                    </td>
                    <td
                      className={`py-3 pl-3 text-right text-xs font-semibold ${
                        grade.isComplete ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {grade.isComplete ? 'Tuntas' : 'Bimbingan'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* PAKET SIAP SUPERVISI */}
      {mode === 'supervisi' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-900/10 pb-3.5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Daftar Kelengkapan Berkas Supervisi</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Setiap berkas dapat dicetak satuan atau diunduh sekaligus sebagai file Word berkop surat &amp; tanda tangan pengesahan.
              </p>
            </div>
            <span className="font-mono-num text-sm font-bold text-emerald-700">
              {readyCount} dari {supervisionDocs.length} berkas siap
            </span>
          </div>

          <div className="divide-y divide-slate-900/10">
            {supervisionDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <CheckCircle2
                    className={`h-5 w-5 shrink-0 mt-0.5 ${
                      doc.ready ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">{doc.title}</div>
                    <div className="text-xs text-slate-600">
                      {doc.ready ? 'Sudah siap' : 'Belum lengkap'} · {doc.detail}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPrint(doc.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/85 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white transition-colors whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak / Word
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
