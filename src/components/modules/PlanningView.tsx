import { useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import type { AppState, LearningObjective } from '../../types/admin';
import { calculatePromesTotals } from '../../utils/calculations';

interface PlanningViewProps {
  mode: 'cp-tp' | 'atp' | 'prota' | 'promes' | 'silabus';
  state: AppState;
  onUpdateCpText: (cpText: string) => void;
  onUpdateTp: (tpId: string, patch: Partial<LearningObjective>) => void;
  onAddTp: (tp: LearningObjective) => void;
  onDeleteTp: (tpId: string) => void;
  onTogglePromesWeek: (tpId: string, week: number) => void;
  onOpenPrint: () => void;
}

const TITLES: Record<PlanningViewProps['mode'], { title: string; subtitle: string }> = {
  'cp-tp': {
    title: 'Capaian Pembelajaran (CP) & Tujuan Pembelajaran (TP)',
    subtitle: 'Rumusan CP dan daftar TP menjadi sumber tunggal untuk ATP, Prota, Promes, Modul Ajar, hingga Rapor.',
  },
  atp: {
    title: 'Alur Tujuan Pembelajaran (ATP)',
    subtitle: 'Tersusun otomatis dari daftar TP lengkap dengan lingkup materi, Profil Pelajar Pancasila, dan alokasi JP.',
  },
  prota: {
    title: 'Program Tahunan (Prota)',
    subtitle: 'Distribusi seluruh Tujuan Pembelajaran pada Semester Ganjil dan Genap selama satu tahun ajaran.',
  },
  promes: {
    title: 'Program Semester (Promes)',
    subtitle: 'Klik kotak minggu efektif (1–16) untuk menjadwalkan setiap Tujuan Pembelajaran sepanjang semester.',
  },
  silabus: {
    title: 'Silabus Pembelajaran',
    subtitle: 'Rincian materi pokok, kegiatan pembelajaran, teknik penilaian, alokasi waktu, dan sumber belajar.',
  },
};

export function PlanningView({
  mode,
  state,
  onUpdateCpText,
  onUpdateTp,
  onAddTp,
  onDeleteTp,
  onTogglePromesWeek,
  onOpenPrint,
}: PlanningViewProps) {
  const { classMeta, tps, cpText } = state;
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newJp, setNewJp] = useState(8);
  const [newSemester, setNewSemester] = useState<1 | 2>(classMeta.semester === 'Ganjil' ? 1 : 2);
  const [formError, setFormError] = useState<string | null>(null);

  const activeSemNum = classMeta.semester === 'Ganjil' ? 1 : 2;
  const semesterTps = tps.filter((t) => t.semester === activeSemNum);
  const promesTotals = calculatePromesTotals(tps, classMeta.semester);

  const handleAddTp = () => {
    if (!newTitle.trim()) {
      setFormError('Judul Tujuan Pembelajaran wajib diisi.');
      return;
    }
    setFormError(null);
    const nextIdx = tps.length + 1;
    const prefix = classMeta.gradeLevel.replace(/\D/g, '') || '7';
    const tp: LearningObjective = {
      id: `tp-${Date.now()}`,
      code: `${prefix}.${nextIdx}`,
      title: newTitle.trim(),
      description: `Peserta didik mampu memahami dan menerapkan konsep ${newTitle.trim().toLowerCase()} dalam pemecahan masalah kontekstual.`,
      topic: newTopic.trim() || newTitle.trim(),
      jp: Math.max(2, newJp),
      semester: newSemester,
      profilPelajar: 'Bernalar Kritis, Mandiri',
      assessmentMethod: 'Tes formatif, LKPD, observasi',
      learningActivities: `Eksplorasi konsep ${newTitle.trim().toLowerCase()}, diskusi kelompok, dan latihan terstruktur.`,
      resources: `Buku Paket ${classMeta.subject} ${classMeta.gradeLevel}, LKPD`,
      promesWeeks: [Math.min(16, nextIdx * 2 - 1), Math.min(16, nextIdx * 2)],
    };
    onAddTp(tp);
    setNewTitle('');
    setNewTopic('');
    setNewJp(8);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{TITLES[mode].title}</h1>
          <p className="mt-1 text-sm text-slate-700">{TITLES[mode].subtitle}</p>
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

      {/* CP & TP Editor */}
      {mode === 'cp-tp' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <label htmlFor="cp-textarea" className="block text-sm font-bold text-slate-900">
              Capaian Pembelajaran ({classMeta.subject} · {classMeta.phase})
            </label>
            <textarea
              id="cp-textarea"
              rows={4}
              value={cpText}
              onChange={(e) => onUpdateCpText(e.target.value)}
              className="glass-input w-full rounded-xl p-3.5 text-sm leading-relaxed"
            />
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Daftar Tujuan Pembelajaran (TP)</h2>
              <span className="font-mono-num text-xs font-semibold text-slate-600">
                {tps.length} TP · Total {tps.reduce((s, t) => s + t.jp, 0)} JP
              </span>
            </div>

            <div className="space-y-3">
              {tps.map((tp) => (
                <div
                  key={tp.id}
                  className="rounded-xl border border-slate-200/90 bg-white/80 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono-num text-sm font-bold text-blue-700 w-12">
                      {tp.code}
                    </span>
                    <input
                      type="text"
                      aria-label={`Judul TP ${tp.code}`}
                      value={tp.title}
                      onChange={(e) => onUpdateTp(tp.id, { title: e.target.value })}
                      className="glass-input flex-1 min-w-[200px] rounded-lg px-3 py-1.5 text-sm font-semibold"
                    />
                    <select
                      aria-label={`Semester TP ${tp.code}`}
                      value={tp.semester}
                      onChange={(e) => onUpdateTp(tp.id, { semester: Number(e.target.value) as 1 | 2 })}
                      className="glass-input rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                    >
                      <option value={1}>Sem 1 (Ganjil)</option>
                      <option value={2}>Sem 2 (Genap)</option>
                    </select>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        aria-label={`Alokasi JP TP ${tp.code}`}
                        min={2}
                        max={40}
                        value={tp.jp}
                        onChange={(e) => onUpdateTp(tp.id, { jp: Math.max(2, Number(e.target.value) || 2) })}
                        className="glass-input w-16 rounded-lg px-2 py-1.5 text-center text-xs font-mono-num font-bold"
                      />
                      <span className="text-xs font-medium text-slate-600">JP</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTp(tp.id)}
                      aria-label={`Hapus TP ${tp.code}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    aria-label={`Deskripsi TP ${tp.code}`}
                    value={tp.description}
                    onChange={(e) => onUpdateTp(tp.id, { description: e.target.value })}
                    className="glass-input w-full rounded-lg px-3 py-2 text-xs leading-relaxed text-slate-700"
                  />
                </div>
              ))}
            </div>

            {/* Add New TP Bar */}
            <div className="border-t border-slate-900/10 pt-4 space-y-2.5">
              <div className="text-xs font-bold text-slate-800">Tambah Tujuan Pembelajaran Baru</div>
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Penyajian data dan statistika dasar"
                  aria-label="Judul Tujuan Pembelajaran baru"
                  className="glass-input flex-1 min-w-[220px] rounded-xl px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="Materi pokok (opsional)"
                  aria-label="Materi pokok baru"
                  className="glass-input w-48 rounded-xl px-3 py-2 text-sm"
                />
                <select
                  aria-label="Semester TP baru"
                  value={newSemester}
                  onChange={(e) => setNewSemester(Number(e.target.value) as 1 | 2)}
                  className="glass-input rounded-xl px-3 py-2 text-sm"
                >
                  <option value={1}>Ganjil</option>
                  <option value={2}>Genap</option>
                </select>
                <input
                  type="number"
                  min={2}
                  max={36}
                  aria-label="JP TP baru"
                  value={newJp}
                  onChange={(e) => setNewJp(Number(e.target.value) || 6)}
                  className="glass-input w-20 rounded-xl px-3 py-2 text-sm font-mono-num text-center"
                />
                <button
                  type="button"
                  onClick={handleAddTp}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Tambah TP
                </button>
              </div>
              {formError && <p className="text-xs font-medium text-rose-700">{formError}</p>}
            </div>
          </div>
        </div>
      )}

      {/* ATP Table */}
      {mode === 'atp' && (
        <div className="glass-panel rounded-2xl p-6 overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-900/15 text-xs font-bold text-slate-700">
                <th className="py-3 pr-4">Kode</th>
                <th className="py-3 pr-4">Materi Pokok</th>
                <th className="py-3 pr-4">Alur Tujuan Pembelajaran</th>
                <th className="py-3 pr-4">Profil Pelajar Pancasila</th>
                <th className="py-3 text-right">Alokasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/10">
              {tps.map((tp) => (
                <tr key={tp.id} className="hover:bg-white/60">
                  <td className="py-3.5 pr-4 font-mono-num font-bold text-blue-700">{tp.code}</td>
                  <td className="py-3.5 pr-4 font-semibold text-slate-900">{tp.topic}</td>
                  <td className="py-3.5 pr-4">
                    <div className="font-semibold text-slate-900">{tp.title}</div>
                    <div className="mt-0.5 text-xs text-slate-600">{tp.description}</div>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-slate-700">{tp.profilPelajar}</td>
                  <td className="py-3.5 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                    {tp.jp} JP
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Prota View */}
      {mode === 'prota' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {([1, 2] as const).map((sem) => {
            const list = tps.filter((t) => t.semester === sem);
            const sumJp = list.reduce((s, t) => s + t.jp, 0);
            return (
              <div key={sem} className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-baseline justify-between border-b border-slate-900/10 pb-3">
                  <h2 className="text-base font-bold text-slate-900">
                    Semester {sem === 1 ? 'Ganjil (I)' : 'Genap (II)'}
                  </h2>
                  <span className="font-mono-num text-sm font-bold text-blue-700">{sumJp} JP</span>
                </div>
                {list.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    Belum ada TP pada semester ini. Tambahkan melalui menu CP dan TP.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-900/10">
                    {list.map((tp) => (
                      <div key={tp.id} className="flex items-start justify-between gap-4 py-3">
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            <span className="font-mono-num text-blue-700 mr-2">{tp.code}</span>
                            {tp.title}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">{tp.topic}</div>
                        </div>
                        <span className="font-mono-num text-sm font-semibold text-slate-800 whitespace-nowrap">
                          {tp.jp} JP
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive 16-Week Promes Matrix (matching the video's iconic blue bar blocks!) */}
      {mode === 'promes' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Matriks Minggu Efektif — Semester {classMeta.semester}
              </h2>
              <p className="text-xs text-slate-600">
                {classMeta.semester === 'Ganjil' ? 'Juli – Desember' : 'Januari – Juni'} · 16 minggu efektif · Klik kotak untuk mengaktifkan atau menonaktifkan jadwal minggu.
              </p>
            </div>
            <div className="font-mono-num text-xs font-semibold text-slate-700">
              {promesTotals.activeCount} TP · {promesTotals.totalJp} JP · {promesTotals.allocatedWeeksCount}/16 minggu terisi
            </div>
          </div>

          <div className="overflow-x-auto pb-2">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr className="text-xs font-semibold text-slate-600">
                  <th className="py-2 pr-4 text-left w-60">Tujuan Pembelajaran</th>
                  {Array.from({ length: 16 }, (_, idx) => idx + 1).map((week) => (
                    <th key={week} className="py-2 text-center font-mono-num w-9">
                      {week}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/10">
                {semesterTps.map((tp) => (
                  <tr key={tp.id}>
                    <td className="py-3 pr-4">
                      <div className="text-sm font-bold text-slate-900">
                        <span className="font-mono-num text-blue-700 mr-1.5">TP {tp.code}</span>
                        <span className="font-medium text-slate-700">· {tp.jp} JP</span>
                      </div>
                      <div className="text-xs text-slate-600 truncate max-w-[230px]">{tp.title}</div>
                    </td>
                    {Array.from({ length: 16 }, (_, idx) => idx + 1).map((week) => {
                      const active = tp.promesWeeks.includes(week);
                      return (
                        <td key={week} className="p-1 text-center">
                          <button
                            type="button"
                            onClick={() => onTogglePromesWeek(tp.id, week)}
                            aria-label={`TP ${tp.code} Minggu ${week} ${active ? 'aktif' : 'kosong'}`}
                            aria-pressed={active}
                            className={`h-9 w-8 rounded-md border transition-colors ${
                              active
                                ? 'border-blue-700 bg-blue-700 text-white shadow-xs hover:bg-blue-800'
                                : 'border-slate-300/80 bg-white/75 text-transparent hover:border-blue-400 hover:bg-blue-50/70'
                            }`}
                          >
                            ✓
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Silabus Editable Table */}
      {mode === 'silabus' && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-900/15 text-xs font-bold text-slate-700">
                  <th className="py-3 pr-3 w-16">TP</th>
                  <th className="py-3 pr-3 w-44">Materi Pokok</th>
                  <th className="py-3 pr-3">Kegiatan Pembelajaran</th>
                  <th className="py-3 pr-3 w-48">Penilaian</th>
                  <th className="py-3 pr-3 w-16 text-center">JP</th>
                  <th className="py-3 w-48">Sumber Belajar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/10 align-top">
                {semesterTps.map((tp) => (
                  <tr key={tp.id}>
                    <td className="py-3.5 pr-3 font-mono-num font-bold text-blue-700">{tp.code}</td>
                    <td className="py-3.5 pr-3">
                      <div className="font-semibold text-slate-900">{tp.topic}</div>
                      <div className="text-xs text-slate-600 mt-0.5">{tp.title}</div>
                    </td>
                    <td className="py-3.5 pr-3">
                      <textarea
                        rows={3}
                        aria-label={`Kegiatan pembelajaran TP ${tp.code}`}
                        value={tp.learningActivities}
                        onChange={(e) => onUpdateTp(tp.id, { learningActivities: e.target.value })}
                        className="glass-input w-full rounded-lg p-2 text-xs leading-relaxed"
                      />
                    </td>
                    <td className="py-3.5 pr-3">
                      <textarea
                        rows={3}
                        aria-label={`Penilaian TP ${tp.code}`}
                        value={tp.assessmentMethod}
                        onChange={(e) => onUpdateTp(tp.id, { assessmentMethod: e.target.value })}
                        className="glass-input w-full rounded-lg p-2 text-xs leading-relaxed"
                      />
                    </td>
                    <td className="py-3.5 pr-3 text-center font-mono-num font-semibold text-slate-900">
                      {tp.jp}
                    </td>
                    <td className="py-3.5">
                      <textarea
                        rows={3}
                        aria-label={`Sumber belajar TP ${tp.code}`}
                        value={tp.resources}
                        onChange={(e) => onUpdateTp(tp.id, { resources: e.target.value })}
                        className="glass-input w-full rounded-lg p-2 text-xs leading-relaxed"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
