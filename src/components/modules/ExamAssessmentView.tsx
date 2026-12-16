import { useState, type ChangeEvent } from 'react';
import { ImagePlus, Plus, Printer, Sparkles, Trash2 } from 'lucide-react';
import type { AppState, ExamBundleTab, QuestionItem } from '../../types/admin';
import { QuestionImageUploader } from '../QuestionImageUploader';
import { readAndCompressQuestionImage } from '../../utils/imageUtils';

interface ExamAssessmentViewProps {
  mode: 'asesmen-sumatif' | 'soal-sts-sas';
  state: AppState;
  activeTab: ExamBundleTab;
  onChangeTab: (tab: ExamBundleTab) => void;
  examFilter: 'sumatif' | 'sts' | 'sas' | 'all-semester';
  onChangeExamFilter: (filter: 'sumatif' | 'sts' | 'sas' | 'all-semester') => void;
  onAddQuestion: (q: QuestionItem) => void;
  onUpdateQuestion: (qId: string, patch: Partial<QuestionItem>) => void;
  onDeleteQuestion: (qId: string) => void;
  onOpenPrint: () => void;
  onOpenAiAssist?: () => void;
}

export function ExamAssessmentView({
  mode,
  state,
  activeTab,
  onChangeTab,
  examFilter,
  onChangeExamFilter,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onOpenPrint,
  onOpenAiAssist,
}: ExamAssessmentViewProps) {
  const { tps, questions } = state;
  const [tpId, setTpId] = useState(tps[0]?.id ?? '');
  const [category, setCategory] = useState<'sumatif' | 'sts' | 'sas'>(
    mode === 'asesmen-sumatif' ? 'sumatif' : 'sts'
  );
  const [type, setType] = useState<'PG' | 'Uraian'>('PG');
  const [indicator, setIndicator] = useState('');
  const [stem, setStem] = useState('');
  const [pgOpts, setPgOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [answerKey, setAnswerKey] = useState('');
  const [explanation, setExplanation] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [imageCaption, setImageCaption] = useState('');
  const [error, setError] = useState<string | null>(null);

  const filteredQuestions =
    mode === 'asesmen-sumatif'
      ? questions.filter((q) => q.category === 'sumatif')
      : questions.filter((q) =>
          examFilter === 'sts'
            ? q.category === 'sts'
            : examFilter === 'sas'
              ? q.category === 'sas'
              : q.category === 'sts' || q.category === 'sas'
        );

  const handleAttachExistingImage = async (qId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await readAndCompressQuestionImage(file);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    onUpdateQuestion(qId, { imageDataUrl: res.dataUrl });
  };

  const handleAdd = () => {
    if (!stem.trim() || !answerKey.trim()) {
      setError('Teks soal dan kunci jawaban wajib diisi.');
      return;
    }
    setError(null);
    const chosenTp = tps.find((t) => t.id === tpId) ?? tps[0];
    const letters = ['A', 'B', 'C', 'D'];
    const options =
      type === 'PG'
        ? letters.map((L, idx) => {
            const raw = pgOpts[idx].trim();
            if (!raw) return `${L}. Pilihan ${L}`;
            return /^[A-D][.)]\s/i.test(raw) ? raw : `${L}. ${raw}`;
          })
        : undefined;

    onAddQuestion({
      id: `q-exam-${Date.now()}`,
      tpId: chosenTp?.id ?? 'tp-1',
      tpCode: chosenTp?.code ?? '7.1',
      category: mode === 'asesmen-sumatif' ? 'sumatif' : category,
      type,
      cognitiveLevel: 'C3',
      indicator: indicator.trim() || `Menyelesaikan soal kompetensi ${chosenTp?.title ?? ''}`,
      stem: stem.trim(),
      options,
      answerKey: answerKey.trim(),
      explanation: explanation.trim() || 'Pembahasan merujuk pada konsep dasar TP terkait.',
      weight: 25,
      imageDataUrl,
      imageCaption: imageCaption.trim() || undefined,
    });
    setIndicator('');
    setStem('');
    setPgOpts(['', '', '', '']);
    setAnswerKey('');
    setExplanation('');
    setImageDataUrl(undefined);
    setImageCaption('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'asesmen-sumatif' ? 'Asesmen Sumatif' : 'Soal STS dan SAS'}
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Lengkap tiga lampiran siap cetak: Kisi-kisi, Soal &amp; Kunci Jawaban, serta Lembar Siswa tanpa kunci.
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
              Bantu Buat Soal AI
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPrint}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Cetak Lampiran Aktif
          </button>
        </div>
      </div>

      {/* 3-Part Bundle Controls (matching video: Kisi-kisi / Soal dan Kunci Jawaban / Lembar Siswa) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-xl bg-white/75 p-1 border border-white/90 shadow-xs"
          role="tablist"
          aria-label="Lampiran perangkat ujian"
        >
          {(
            [
              { id: 'kisi-kisi', label: '1. Kisi-Kisi' },
              { id: 'soal-kunci', label: '2. Soal & Kunci Jawaban' },
              { id: 'lembar-siswa', label: '3. Lembar Siswa' },
            ] as Array<{ id: ExamBundleTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {mode === 'soal-sts-sas' && (
          <div className="inline-flex rounded-xl bg-white/75 p-1 border border-white/90">
            {(
              [
                { id: 'all-semester', label: 'Semua STS + SAS' },
                { id: 'sts', label: 'Khusus STS' },
                { id: 'sas', label: 'Khusus SAS' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeExamFilter(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  examFilter === opt.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Card */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        {activeTab === 'kisi-kisi' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-900/15 text-xs font-bold text-slate-700">
                  <th className="py-3 pr-3 w-12">No</th>
                  <th className="py-3 pr-3 w-20">TP</th>
                  <th className="py-3 pr-4">Indikator Soal</th>
                  <th className="py-3 pr-3 w-20 text-center">Level</th>
                  <th className="py-3 pr-3 w-24 text-center">Bentuk</th>
                  <th className="py-3 text-right w-20">Bobot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/10">
                {filteredQuestions.map((q, idx) => (
                  <tr key={q.id} className="hover:bg-white/55">
                    <td className="py-3 pr-3 font-mono-num text-xs text-slate-600">{idx + 1}</td>
                    <td className="py-3 pr-3 font-mono-num font-bold text-blue-700">{q.tpCode}</td>
                    <td className="py-3 pr-4 text-slate-800">{q.indicator}</td>
                    <td className="py-3 pr-3 text-center font-mono-num text-xs font-semibold text-slate-700">
                      {q.cognitiveLevel}
                    </td>
                    <td className="py-3 pr-3 text-center text-xs font-semibold text-slate-700">{q.type}</td>
                    <td className="py-3 text-right font-mono-num font-semibold text-slate-900">{q.weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(activeTab === 'soal-kunci' || activeTab === 'lembar-siswa') && (
          <div className="space-y-4">
            {activeTab === 'lembar-siswa' && (
              <div className="rounded-xl border border-slate-300/80 bg-white/80 p-4 text-xs text-slate-700">
                Mode <strong>Lembar Siswa</strong> menyembunyikan kunci jawaban dan menyediakan ruang kerja rapi saat dicetak untuk dibagikan di ruang ujian.
              </div>
            )}

            {filteredQuestions.map((q, idx) => (
              <div key={q.id} className="rounded-xl border border-slate-200/90 bg-white/80 p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-sm font-semibold text-slate-900">
                    <span className="font-mono-num text-blue-700 mr-2">{idx + 1}.</span>
                    {q.stem}
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono-num text-xs text-slate-500">
                      TP {q.tpCode} · {q.category.toUpperCase()}
                    </span>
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
                      aria-label={`Hapus butir soal ${idx + 1}`}
                      className="text-slate-400 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {q.imageDataUrl && (
                  <div className="pl-6 space-y-1">
                    <img
                      src={q.imageDataUrl}
                      alt={q.imageCaption || `Gambar soal ${idx + 1}`}
                      className="max-h-52 max-w-full rounded-lg border border-slate-200 bg-white object-contain p-1"
                    />
                    <div className="flex items-center gap-3">
                      {q.imageCaption && (
                        <span className="text-[11px] italic text-slate-600">{q.imageCaption}</span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuestion(q.id, { imageDataUrl: undefined, imageCaption: undefined })
                        }
                        className="text-[11px] font-semibold text-rose-700 hover:underline"
                      >
                        Hapus gambar
                      </button>
                    </div>
                  </div>
                )}

                {q.options && (
                  <div className="grid grid-cols-1 gap-1.5 pl-6 text-xs text-slate-800 sm:grid-cols-2">
                    {q.options.map((opt, i) => (
                      <div key={i}>{opt}</div>
                    ))}
                  </div>
                )}

                {activeTab === 'soal-kunci' && (
                  <div className="ml-6 rounded-lg bg-slate-50/90 border border-slate-200 px-3 py-2 text-xs text-slate-700">
                    <strong className="text-emerald-800">Kunci Jawaban: {q.answerKey}</strong> — {q.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Add Exam Question Form */}
        <div className="border-t border-slate-900/10 pt-5 space-y-3">
          <div className="text-xs font-bold text-slate-800">Tambah Butir Soal Ujian</div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-3">
              <select
                aria-label="Pilih TP soal ujian"
                value={tpId}
                onChange={(e) => setTpId(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
              >
                {tps.map((t) => (
                  <option key={t.id} value={t.id}>
                    TP {t.code} — {t.title}
                  </option>
                ))}
              </select>
            </div>
            {mode === 'soal-sts-sas' && (
              <div className="md:col-span-2">
                <select
                  aria-label="Jenis ujian STS atau SAS"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as 'sts' | 'sas')}
                  className="glass-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  <option value="sts">STS</option>
                  <option value="sas">SAS</option>
                </select>
              </div>
            )}
            <div className="md:col-span-2">
              <select
                aria-label="Bentuk soal ujian"
                value={type}
                onChange={(e) => setType(e.target.value as 'PG' | 'Uraian')}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <option value="PG">Pilihan Ganda</option>
                <option value="Uraian">Uraian</option>
              </select>
            </div>
            <div className={mode === 'soal-sts-sas' ? 'md:col-span-5' : 'md:col-span-7'}>
              <input
                type="text"
                value={indicator}
                onChange={(e) => setIndicator(e.target.value)}
                placeholder="Indikator kisi-kisi soal..."
                aria-label="Indikator kisi-kisi soal"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-12">
              <input
                type="text"
                value={stem}
                onChange={(e) => setStem(e.target.value)}
                placeholder="Tulis teks pertanyaan soal..."
                aria-label="Teks pertanyaan soal ujian"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            {type === 'PG' && (
              <div className="md:col-span-12 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(['A', 'B', 'C', 'D'] as const).map((letter, i) => (
                  <input
                    key={letter}
                    type="text"
                    value={pgOpts[i]}
                    onChange={(e) => {
                      const copy = [...pgOpts] as [string, string, string, string];
                      copy[i] = e.target.value;
                      setPgOpts(copy);
                    }}
                    placeholder={`Opsi ${letter} (opsional)`}
                    aria-label={`Opsi ujian ${letter}`}
                    className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                ))}
              </div>
            )}

            <div className="md:col-span-12">
              <QuestionImageUploader
                inputId={`exam-question-img-${mode}`}
                imageDataUrl={imageDataUrl}
                imageCaption={imageCaption}
                onChangeImage={setImageDataUrl}
                onChangeCaption={setImageCaption}
              />
            </div>

            <div className="md:col-span-4">
              <input
                type="text"
                value={answerKey}
                onChange={(e) => setAnswerKey(e.target.value)}
                placeholder="Kunci jawaban"
                aria-label="Kunci jawaban ujian"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-5">
              <input
                type="text"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Pembahasan singkat"
                aria-label="Pembahasan soal ujian"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-4 w-4" />
                Tambah Soal
              </button>
            </div>
          </div>
          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
        </div>
      </div>
    </div>
  );
}
