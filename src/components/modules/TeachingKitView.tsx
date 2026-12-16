import { useState, type ChangeEvent } from 'react';
import { ImagePlus, Plus, Printer, Sparkles, Trash2 } from 'lucide-react';
import type { AppState, LkpdContent, ModulAjarContent, QuestionItem } from '../../types/admin';
import { QuestionImageUploader } from '../QuestionImageUploader';
import { readAndCompressQuestionImage } from '../../utils/imageUtils';

interface TeachingKitViewProps {
  mode: 'modul-ajar' | 'lkpd' | 'soal-harian';
  state: AppState;
  selectedTpId: string;
  onSelectTpId: (tpId: string) => void;
  onUpdateModulAjar: (tpId: string, content: ModulAjarContent) => void;
  onUpdateLkpd: (tpId: string, content: LkpdContent) => void;
  onAddQuestion: (q: QuestionItem) => void;
  onUpdateQuestion: (qId: string, patch: Partial<QuestionItem>) => void;
  onDeleteQuestion: (qId: string) => void;
  onOpenPrint: () => void;
  onOpenAiAssist?: () => void;
}

export function TeachingKitView({
  mode,
  state,
  selectedTpId,
  onSelectTpId,
  onUpdateModulAjar,
  onUpdateLkpd,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onOpenPrint,
  onOpenAiAssist,
}: TeachingKitViewProps) {
  const { tps, modulAjarMap, lkpdMap, questions } = state;
  const activeTp = tps.find((t) => t.id === selectedTpId) ?? tps[0];

  const [newStem, setNewStem] = useState('');
  const [newType, setNewType] = useState<'PG' | 'Uraian'>('Uraian');
  const [newOpts, setNewOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [newKey, setNewKey] = useState('');
  const [newExplanation, setNewExplanation] = useState('');
  const [newImageDataUrl, setNewImageDataUrl] = useState<string | undefined>(undefined);
  const [newImageCaption, setNewImageCaption] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);

  if (!activeTp) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-700">
        Belum ada Tujuan Pembelajaran. Tambahkan TP terlebih dahulu pada menu CP dan TP.
      </div>
    );
  }

  const modul: ModulAjarContent = modulAjarMap[activeTp.id] ?? {
    tpId: activeTp.id,
    kompetensiAwal: 'Peserta didik memahami konsep prasyarat dari pertemuan sebelumnya.',
    saranaPrasarana: activeTp.resources,
    modelPembelajaran: 'Problem Based Learning (PBL)',
    pertanyaanPemantik: `Bagaimana konsep ${activeTp.title.toLowerCase()} membantu menyelesaikan persoalan sehari-hari?`,
    pendahuluan: '1. Salam, doa, pemeriksaan kehadiran.\n2. Apersepsi dan penyampaian tujuan pembelajaran.',
    kegiatanInti: activeTp.learningActivities,
    penutup: '1. Kesimpulan bersama dan kuis formatif.\n2. Refleksi pembelajaran dan doa penutup.',
    asesmenDiagnostik: 'Tanya jawab lisan pemantik di awal sesi.',
    asesmenFormatif: activeTp.assessmentMethod,
    pengayaanRemedial: 'Pengayaan soal HOTS; remedial pendampingan bertahap.',
    refleksiGuru: 'Mencatat capaian keterlibatan siswa dan penyesuaian pertemuan berikutnya.',
  };

  const lkpd: LkpdContent = lkpdMap[activeTp.id] ?? {
    tpId: activeTp.id,
    judul: `LKPD ${activeTp.code} — ${activeTp.title}`,
    petunjukKerja: '1. Tuliskan nama kelompok.\n2. Diskusikan dan tuliskan langkah penyelesaian secara runtut.',
    stimulasi: `Amati masalah kontekstual yang berkaitan dengan ${activeTp.title.toLowerCase()}.`,
    aktivitasKelompok: [
      `Identifikasi informasi penting mengenai ${activeTp.topic}.`,
      'Diskusikan strategi penyelesaian bersama kelompok dan sajikan hasilnya.',
    ],
    soalLatihan: [
      `Jelaskan konsep inti dari ${activeTp.title} dengan bahasamu sendiri!`,
      `Selesaikan studi kasus penerapan ${activeTp.title} dalam kehidupan sehari-hari!`,
    ],
    kesimpulanSiswa: 'Tuliskan kesimpulan utama yang kalian pelajari hari ini:',
  };

  const tpHarianQuestions = questions.filter((q) => q.category === 'harian' && q.tpId === activeTp.id);

  const handleAttachExistingImage = async (qId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await readAndCompressQuestionImage(file);
    if (!res.ok) {
      setFormErr(res.error);
      return;
    }
    setFormErr(null);
    onUpdateQuestion(qId, { imageDataUrl: res.dataUrl });
  };

  const handleAddDailyQuestion = () => {
    if (!newStem.trim() || !newKey.trim()) {
      setFormErr('Pertanyaan dan kunci jawaban wajib diisi.');
      return;
    }
    setFormErr(null);
    const letters = ['A', 'B', 'C', 'D'];
    const pgOptions =
      newType === 'PG'
        ? letters.map((L, idx) => {
            const raw = newOpts[idx].trim();
            if (!raw) return `${L}. Pilihan ${L}`;
            return /^[A-D][.)]\s/i.test(raw) ? raw : `${L}. ${raw}`;
          })
        : undefined;

    onAddQuestion({
      id: `q-harian-${Date.now()}`,
      tpId: activeTp.id,
      tpCode: activeTp.code,
      category: 'harian',
      type: newType,
      cognitiveLevel: 'C3',
      indicator: `Menyelesaikan soal latihan pada TP ${activeTp.code} (${activeTp.title})`,
      stem: newStem.trim(),
      options: pgOptions,
      answerKey: newKey.trim(),
      explanation: newExplanation.trim() || 'Sesuai konsep dasar pada tujuan pembelajaran terkait.',
      weight: 20,
      imageDataUrl: newImageDataUrl,
      imageCaption: newImageCaption.trim() || undefined,
    });
    setNewStem('');
    setNewOpts(['', '', '', '']);
    setNewKey('');
    setNewExplanation('');
    setNewImageDataUrl(undefined);
    setNewImageCaption('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'modul-ajar'
              ? 'Modul Ajar / RPP'
              : mode === 'lkpd'
                ? 'Lembar Kerja Peserta Didik (LKPD)'
                : 'Soal Harian dan Kuis'}
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Pilih Tujuan Pembelajaran di bawah — perangkat langsung tersusun dan dapat disunting sebelum dicetak.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenAiAssist && (
            <button
              type="button"
              onClick={onOpenAiAssist}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white/90 px-4 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-50 transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-blue-700" />
              Bantu Buat dengan AI
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPrint}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Cetak / Unduh Word
          </button>
        </div>
      </div>

      {/* TP Selector Strip (matching "tinggal pilih tujuan pembelajarannya" from video) */}
      <div className="glass-panel rounded-2xl p-4 space-y-2.5">
        <div className="text-xs font-bold text-slate-700">Pilih Tujuan Pembelajaran</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {tps.map((tp) => {
            const selected = tp.id === activeTp.id;
            return (
              <button
                key={tp.id}
                type="button"
                onClick={() => onSelectTpId(tp.id)}
                className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  selected
                    ? 'border-blue-700 bg-blue-700 text-white shadow-sm'
                    : 'border-slate-300/75 bg-white/80 text-slate-800 hover:bg-white hover:border-blue-400'
                }`}
              >
                <div className={`font-mono-num text-xs font-bold ${selected ? 'text-blue-100' : 'text-blue-700'}`}>
                  TP {tp.code} · {tp.jp} JP
                </div>
                <div className="mt-0.5 text-xs font-semibold line-clamp-1">{tp.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Modul Ajar Editor */}
      {mode === 'modul-ajar' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="border-b border-slate-900/10 pb-3">
            <div className="text-xs font-semibold text-blue-700">
              TP {activeTp.code} · {activeTp.topic} · {activeTp.jp} JP
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">{activeTp.title}</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="ma-model" className="block text-xs font-semibold text-slate-700 mb-1">
                Model Pembelajaran
              </label>
              <input
                id="ma-model"
                type="text"
                value={modul.modelPembelajaran}
                onChange={(e) => onUpdateModulAjar(activeTp.id, { ...modul, modelPembelajaran: e.target.value })}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ma-sarana" className="block text-xs font-semibold text-slate-700 mb-1">
                Sarana &amp; Prasarana
              </label>
              <input
                id="ma-sarana"
                type="text"
                value={modul.saranaPrasarana}
                onChange={(e) => onUpdateModulAjar(activeTp.id, { ...modul, saranaPrasarana: e.target.value })}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ma-pemantik" className="block text-xs font-semibold text-slate-700 mb-1">
                Pertanyaan Pemantik
              </label>
              <input
                id="ma-pemantik"
                type="text"
                value={modul.pertanyaanPemantik}
                onChange={(e) => onUpdateModulAjar(activeTp.id, { ...modul, pertanyaanPemantik: e.target.value })}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ma-pendahuluan" className="block text-xs font-semibold text-slate-700 mb-1">
                Kegiatan Pendahuluan
              </label>
              <textarea
                id="ma-pendahuluan"
                rows={3}
                value={modul.pendahuluan}
                onChange={(e) => onUpdateModulAjar(activeTp.id, { ...modul, pendahuluan: e.target.value })}
                className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ma-inti" className="block text-xs font-semibold text-slate-700 mb-1">
                Kegiatan Inti
              </label>
              <textarea
                id="ma-inti"
                rows={5}
                value={modul.kegiatanInti}
                onChange={(e) => onUpdateModulAjar(activeTp.id, { ...modul, kegiatanInti: e.target.value })}
                className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ma-penutup" className="block text-xs font-semibold text-slate-700 mb-1">
                Kegiatan Penutup
              </label>
              <textarea
                id="ma-penutup"
                rows={3}
                value={modul.penutup}
                onChange={(e) => onUpdateModulAjar(activeTp.id, { ...modul, penutup: e.target.value })}
                className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed"
              />
            </div>

            <div>
              <label htmlFor="ma-formatif" className="block text-xs font-semibold text-slate-700 mb-1">
                Asesmen Formatif
              </label>
              <textarea
                id="ma-formatif"
                rows={2}
                value={modul.asesmenFormatif}
                onChange={(e) => onUpdateModulAjar(activeTp.id, { ...modul, asesmenFormatif: e.target.value })}
                className="glass-input w-full rounded-xl p-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ma-pengayaan" className="block text-xs font-semibold text-slate-700 mb-1">
                Pengayaan &amp; Remedial
              </label>
              <textarea
                id="ma-pengayaan"
                rows={2}
                value={modul.pengayaanRemedial}
                onChange={(e) => onUpdateModulAjar(activeTp.id, { ...modul, pengayaanRemedial: e.target.value })}
                className="glass-input w-full rounded-xl p-3 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* LKPD Editor */}
      {mode === 'lkpd' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div>
            <label htmlFor="lkpd-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Judul LKPD
            </label>
            <input
              id="lkpd-title"
              type="text"
              value={lkpd.judul}
              onChange={(e) => onUpdateLkpd(activeTp.id, { ...lkpd, judul: e.target.value })}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>

          <div>
            <label htmlFor="lkpd-petunjuk" className="block text-xs font-semibold text-slate-700 mb-1">
              Petunjuk Kerja Peserta Didik
            </label>
            <textarea
              id="lkpd-petunjuk"
              rows={3}
              value={lkpd.petunjukKerja}
              onChange={(e) => onUpdateLkpd(activeTp.id, { ...lkpd, petunjukKerja: e.target.value })}
              className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed"
            />
          </div>

          <div>
            <label htmlFor="lkpd-stimulasi" className="block text-xs font-semibold text-slate-700 mb-1">
              Stimulasi / Masalah Kontekstual
            </label>
            <textarea
              id="lkpd-stimulasi"
              rows={3}
              value={lkpd.stimulasi}
              onChange={(e) => onUpdateLkpd(activeTp.id, { ...lkpd, stimulasi: e.target.value })}
              className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="lkpd-aktivitas" className="block text-xs font-semibold text-slate-700 mb-1">
                Langkah Aktivitas Kelompok (satu poin per baris)
              </label>
              <textarea
                id="lkpd-aktivitas"
                rows={5}
                value={lkpd.aktivitasKelompok.join('\n')}
                onChange={(e) =>
                  onUpdateLkpd(activeTp.id, {
                    ...lkpd,
                    aktivitasKelompok: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                  })
                }
                className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed"
              />
            </div>

            <div>
              <label htmlFor="lkpd-soal" className="block text-xs font-semibold text-slate-700 mb-1">
                Latihan Mandiri (satu soal per baris)
              </label>
              <textarea
                id="lkpd-soal"
                rows={5}
                value={lkpd.soalLatihan.join('\n')}
                onChange={(e) =>
                  onUpdateLkpd(activeTp.id, {
                    ...lkpd,
                    soalLatihan: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                  })
                }
                className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed"
              />
            </div>
          </div>
        </div>
      )}

      {/* Soal Harian & Kuis */}
      {mode === 'soal-harian' && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              Daftar Soal Harian &amp; Kuis — TP {activeTp.code} ({activeTp.title})
            </h2>
            <span className="font-mono-num text-xs font-semibold text-slate-600">
              {tpHarianQuestions.length} butir soal
            </span>
          </div>

          {tpHarianQuestions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-600">
              Belum ada soal harian khusus untuk TP {activeTp.code}. Tambahkan butir soal di bawah.
            </div>
          ) : (
            <div className="space-y-3">
              {tpHarianQuestions.map((q, idx) => (
                <div key={q.id} className="rounded-xl border border-slate-200/90 bg-white/80 p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm font-semibold text-slate-900">
                      <span className="font-mono-num text-blue-700 mr-2">{idx + 1}.</span>
                      {q.stem}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700">
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>{q.imageDataUrl ? 'Ganti' : 'Gambar'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={(e) => void handleAttachExistingImage(q.id, e)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => onDeleteQuestion(q.id)}
                        aria-label={`Hapus soal nomor ${idx + 1}`}
                        className="text-slate-500 hover:text-rose-700 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {q.imageDataUrl && (
                    <div className="pl-6 space-y-1">
                      <div className="relative inline-block">
                        <img
                          src={q.imageDataUrl}
                          alt={q.imageCaption || `Gambar soal ${idx + 1}`}
                          className="max-h-48 max-w-full rounded-lg border border-slate-200 bg-white object-contain p-1"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuestion(q.id, { imageDataUrl: undefined, imageCaption: undefined })
                          }
                          aria-label={`Hapus gambar soal ${idx + 1}`}
                          className="mt-1 block text-[11px] font-semibold text-rose-700 hover:underline"
                        >
                          Hapus gambar
                        </button>
                      </div>
                      {q.imageCaption && (
                        <div className="text-[11px] italic text-slate-600">{q.imageCaption}</div>
                      )}
                    </div>
                  )}
                  {q.options && (
                    <div className="grid grid-cols-1 gap-1 pl-6 text-xs text-slate-700 sm:grid-cols-2">
                      {q.options.map((opt, i) => (
                        <div key={i}>{opt}</div>
                      ))}
                    </div>
                  )}
                  <div className="pl-6 text-xs text-slate-700">
                    <strong className="text-emerald-800">Kunci: {q.answerKey}</strong> · {q.explanation}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add new question */}
          <div className="border-t border-slate-900/10 pt-4 space-y-3">
            <div className="text-xs font-bold text-slate-800">Tambah Butir Soal Harian / Kuis</div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-9">
                <input
                  type="text"
                  value={newStem}
                  onChange={(e) => setNewStem(e.target.value)}
                  placeholder="Tulis pertanyaan soal harian..."
                  aria-label="Pertanyaan soal harian"
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <select
                  aria-label="Bentuk soal"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as 'PG' | 'Uraian')}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                >
                  <option value="Uraian">Uraian</option>
                  <option value="PG">Pilihan Ganda</option>
                </select>
              </div>

              {newType === 'PG' && (
                <div className="md:col-span-12 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(['A', 'B', 'C', 'D'] as const).map((letter, i) => (
                    <input
                      key={letter}
                      type="text"
                      value={newOpts[i]}
                      onChange={(e) => {
                        const copy = [...newOpts] as [string, string, string, string];
                        copy[i] = e.target.value;
                        setNewOpts(copy);
                      }}
                      placeholder={`Opsi ${letter} (opsional)`}
                      aria-label={`Opsi pilihan ${letter}`}
                      className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                    />
                  ))}
                </div>
              )}

              <div className="md:col-span-12">
                <QuestionImageUploader
                  inputId="daily-question-img"
                  imageDataUrl={newImageDataUrl}
                  imageCaption={newImageCaption}
                  onChangeImage={setNewImageDataUrl}
                  onChangeCaption={setNewImageCaption}
                />
              </div>

              <div className="md:col-span-4">
                <input
                  type="text"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="Kunci jawaban"
                  aria-label="Kunci jawaban soal harian"
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-5">
                <input
                  type="text"
                  value={newExplanation}
                  onChange={(e) => setNewExplanation(e.target.value)}
                  placeholder="Pembahasan singkat (opsional)"
                  aria-label="Pembahasan soal harian"
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={handleAddDailyQuestion}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Soal
                </button>
              </div>
            </div>
            {formErr && <p className="text-xs font-medium text-rose-700">{formErr}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
