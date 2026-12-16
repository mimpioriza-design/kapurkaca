import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type {
  AppState,
  AuthSession,
  LearningObjective,
  LkpdContent,
  ModulAjarContent,
  ModuleId,
  QuestionItem,
  TeachingJournalEntry,
} from '../types/admin';

type AiGenerateTarget = 'tp' | 'modul-ajar' | 'lkpd' | 'soal' | 'jurnal';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface GeneratedTpItem {
  code: string;
  title: string;
  description: string;
  topic: string;
  jp: number;
  profilPelajar: string;
  assessmentMethod: string;
  learningActivities: string;
  resources: string;
}

interface GeneratedQuestionItem {
  type: 'PG' | 'Uraian';
  cognitiveLevel: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
  indicator: string;
  stem: string;
  options: string[];
  answerKey: string;
  explanation: string;
  weight: number;
}

interface TeacherAiDrawerProps {
  open: boolean;
  onClose: () => void;
  session: AuthSession;
  state: AppState;
  activeModule: ModuleId;
  selectedTpId: string;
  onApplyTps: (items: LearningObjective[]) => void;
  onApplyModulAjar: (tpId: string, content: ModulAjarContent) => void;
  onApplyLkpd: (tpId: string, content: LkpdContent) => void;
  onApplyQuestions: (items: QuestionItem[]) => void;
  onApplyJournal: (entry: TeachingJournalEntry) => void;
  onNavigateModule: (id: ModuleId) => void;
}

function inferDefaultTarget(moduleId: ModuleId): AiGenerateTarget {
  if (moduleId === 'modul-ajar') return 'modul-ajar';
  if (moduleId === 'lkpd') return 'lkpd';
  if (
    moduleId === 'soal-harian' ||
    moduleId === 'asesmen-sumatif' ||
    moduleId === 'soal-sts-sas' ||
    moduleId === 'cbt-ujian'
  ) {
    return 'soal';
  }
  if (moduleId === 'jurnal') return 'jurnal';
  return 'tp';
}

function inferDefaultQuestionCategory(moduleId: ModuleId): 'harian' | 'sumatif' | 'sts' | 'sas' {
  if (moduleId === 'asesmen-sumatif') return 'sumatif';
  if (moduleId === 'soal-sts-sas') return 'sts';
  return 'harian';
}

const TARGET_LABELS: Record<AiGenerateTarget, string> = {
  tp: 'Tujuan Pembelajaran (CP/TP)',
  'modul-ajar': 'Modul Ajar / RPP',
  lkpd: 'LKPD Siswa',
  soal: 'Bank Soal & Kunci Jawaban',
  jurnal: 'Jurnal Mengajar Harian',
};

const QUICK_CHATS = [
  'Buatkan ice breaking 5 menit yang relevan dengan TP aktif',
  'Sarankan strategi diferensiasi untuk siswa cepat & butuh bimbingan',
  'Bantu susun catatan refleksi supervisi akademik yang profesional',
];

export function TeacherAiDrawer({
  open,
  onClose,
  session,
  state,
  activeModule,
  selectedTpId,
  onApplyTps,
  onApplyModulAjar,
  onApplyLkpd,
  onApplyQuestions,
  onApplyJournal,
  onNavigateModule,
}: TeacherAiDrawerProps) {
  const activeTp = state.tps.find((t) => t.id === selectedTpId) ?? state.tps[0];

  const [tab, setTab] = useState<'buat' | 'tanya'>('buat');
  const [target, setTarget] = useState<AiGenerateTarget>(() => inferDefaultTarget(activeModule));
  const [questionCategory, setQuestionCategory] = useState<'harian' | 'sumatif' | 'sts' | 'sas'>(
    () => inferDefaultQuestionCategory(activeModule)
  );
  const [questionCount, setQuestionCount] = useState(3);
  const [instruction, setInstruction] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genResult, setGenResult] = useState<{ target: AiGenerateTarget; data: unknown } | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

  // Chat tab state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setTarget(inferDefaultTarget(activeModule));
      setQuestionCategory(inferDefaultQuestionCategory(activeModule));
      setGenError(null);
      setAppliedNotice(null);
    }
  }, [open, activeModule]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  if (!open) return null;

  const buildContextPayload = () => ({
    schoolName: state.profile.schoolName,
    subject: state.classMeta.subject,
    phase: state.classMeta.phase,
    gradeLevel: state.classMeta.gradeLevel,
    activeRombel: state.classMeta.activeRombel,
    semester: state.classMeta.semester,
    academicYear: state.classMeta.academicYear,
    activeModule,
    tpCode: activeTp?.code,
    tpTitle: activeTp?.title,
    tpTopic: activeTp?.topic,
    tpDescription: activeTp?.description,
    cpExcerpt: state.cpText.slice(0, 400),
  });

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setGenError(null);
    setAppliedNotice(null);
    setGenLoading(true);
    try {
      const resp = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          target,
          instruction,
          context: buildContextPayload(),
          questionCategory,
          questionCount,
        }),
      });
      const json = (await resp.json()) as { ok?: boolean; data?: unknown; error?: string };
      if (!resp.ok || !json.ok) {
        setGenError(json.error || 'Gagal menyusun draf dengan Pendamping AI.');
        return;
      }
      setGenResult({ target, data: json.data });
    } catch {
      setGenError('Tidak dapat terhubung ke server Pendamping AI.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleApplyResult = () => {
    if (!genResult) return;
    const semesterNum: 1 | 2 = state.classMeta.semester === 'Ganjil' ? 1 : 2;
    const tpIdToUse = activeTp?.id ?? state.tps[0]?.id ?? 'tp-1';
    const tpCodeToUse = activeTp?.code ?? state.tps[0]?.code ?? '7.1';

    if (genResult.target === 'tp') {
      const payload = genResult.data as { items?: GeneratedTpItem[] };
      const items = Array.isArray(payload.items) ? payload.items : [];
      if (items.length === 0) return;
      const mapped: LearningObjective[] = items.map((it, idx) => ({
        id: `tp-ai-${Date.now()}-${idx}`,
        code: String(it.code || `${state.classMeta.gradeLevel}.${state.tps.length + idx + 1}`),
        title: String(it.title || 'Tujuan Pembelajaran Baru'),
        description: String(it.description || it.title || ''),
        topic: String(it.topic || state.classMeta.subject),
        jp: Math.max(2, Math.min(16, Number(it.jp) || 6)),
        semester: semesterNum,
        profilPelajar: String(it.profilPelajar || 'Bernalar Kritis, Mandiri'),
        assessmentMethod: String(it.assessmentMethod || 'Observasi & Tes Tertulis'),
        learningActivities: String(it.learningActivities || 'Diskusi kelompok dan pemecahan masalah.'),
        resources: String(it.resources || 'Buku Paket Kurikulum Merdeka'),
        promesWeeks: [Math.min(16, idx * 2 + 1), Math.min(16, idx * 2 + 2)],
      }));
      onApplyTps(mapped);
      onNavigateModule('cp-tp');
      setAppliedNotice(`${mapped.length} Tujuan Pembelajaran baru berhasil ditambahkan ke menu CP dan TP.`);
    } else if (genResult.target === 'modul-ajar') {
      const d = genResult.data as Omit<ModulAjarContent, 'tpId'>;
      onApplyModulAjar(tpIdToUse, {
        tpId: tpIdToUse,
        kompetensiAwal: String(d.kompetensiAwal || ''),
        saranaPrasarana: String(d.saranaPrasarana || ''),
        modelPembelajaran: String(d.modelPembelajaran || 'Problem Based Learning'),
        pertanyaanPemantik: String(d.pertanyaanPemantik || ''),
        pendahuluan: String(d.pendahuluan || ''),
        kegiatanInti: String(d.kegiatanInti || ''),
        penutup: String(d.penutup || ''),
        asesmenDiagnostik: String(d.asesmenDiagnostik || ''),
        asesmenFormatif: String(d.asesmenFormatif || ''),
        pengayaanRemedial: String(d.pengayaanRemedial || ''),
        refleksiGuru: String(d.refleksiGuru || ''),
      });
      onNavigateModule('modul-ajar');
      setAppliedNotice(`Draf Modul Ajar / RPP berhasil diterapkan ke TP ${tpCodeToUse}.`);
    } else if (genResult.target === 'lkpd') {
      const d = genResult.data as Omit<LkpdContent, 'tpId'>;
      onApplyLkpd(tpIdToUse, {
        tpId: tpIdToUse,
        judul: String(d.judul || `LKPD TP ${tpCodeToUse}`),
        petunjukKerja: String(d.petunjukKerja || ''),
        stimulasi: String(d.stimulasi || ''),
        aktivitasKelompok: Array.isArray(d.aktivitasKelompok) ? d.aktivitasKelompok.map(String) : [],
        soalLatihan: Array.isArray(d.soalLatihan) ? d.soalLatihan.map(String) : [],
        kesimpulanSiswa: String(d.kesimpulanSiswa || ''),
      });
      onNavigateModule('lkpd');
      setAppliedNotice(`Draf LKPD berhasil diterapkan ke TP ${tpCodeToUse}.`);
    } else if (genResult.target === 'soal') {
      const payload = genResult.data as { questions?: GeneratedQuestionItem[] };
      const rawQs = Array.isArray(payload.questions) ? payload.questions : [];
      if (rawQs.length === 0) return;
      const mapped: QuestionItem[] = rawQs.map((q, idx) => {
        const isPg = String(q.type).toUpperCase() === 'PG';
        const validLevels = new Set(['C1', 'C2', 'C3', 'C4', 'C5']);
        const cog = validLevels.has(q.cognitiveLevel) ? q.cognitiveLevel : 'C3';
        return {
          id: `q-ai-${Date.now()}-${idx}`,
          tpId: tpIdToUse,
          tpCode: tpCodeToUse,
          category: questionCategory,
          type: isPg ? 'PG' : 'Uraian',
          cognitiveLevel: cog,
          indicator: String(q.indicator || `Menyelesaikan soal TP ${tpCodeToUse}`),
          stem: String(q.stem || ''),
          options:
            isPg && Array.isArray(q.options) && q.options.length > 0
              ? q.options.map(String)
              : isPg
                ? ['A. Opsi A', 'B. Opsi B', 'C. Opsi C', 'D. Opsi D']
                : undefined,
          answerKey: String(q.answerKey || 'A'),
          explanation: String(q.explanation || ''),
          weight: Math.max(5, Math.min(50, Number(q.weight) || 20)),
        };
      });
      onApplyQuestions(mapped);
      onNavigateModule(
        questionCategory === 'harian'
          ? 'soal-harian'
          : questionCategory === 'sumatif'
            ? 'asesmen-sumatif'
            : 'soal-sts-sas'
      );
      setAppliedNotice(
        `${mapped.length} butir soal ${questionCategory.toUpperCase()} berhasil ditambahkan (juga siap dipilih di CBT).`
      );
    } else if (genResult.target === 'jurnal') {
      const d = genResult.data as Partial<TeachingJournalEntry>;
      onApplyJournal({
        id: `jrn-ai-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        rombel: state.classMeta.activeRombel,
        period: String(d.period || 'Jam ke-1 s.d. 2'),
        tpCode: tpCodeToUse,
        material: String(d.material || activeTp?.title || ''),
        activity: String(d.activity || ''),
        attendanceNote: String(d.attendanceNote || 'Seluruh peserta didik hadir lengkap.'),
        reflection: String(d.reflection || ''),
      });
      onNavigateModule('jurnal');
      setAppliedNotice('Entri Jurnal Mengajar baru berhasil ditambahkan.');
    }
  };

  const handleSendChat = async (customText?: string) => {
    const text = (customText ?? chatInput).trim();
    if (!text || chatLoading) return;
    setChatError(null);
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);

    try {
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          message: text,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          context: buildContextPayload(),
        }),
      });
      const json = (await resp.json()) as { ok?: boolean; reply?: string; error?: string };
      if (!resp.ok || !json.ok || !json.reply) {
        setChatError(json.error || 'Pendamping AI belum dapat merespons.');
        return;
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: json.reply! },
      ]);
    } catch {
      setChatError('Tidak dapat terhubung ke server Pendamping AI.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pendamping AI Administrasi Guru"
      className="no-print fixed inset-0 z-50 flex justify-end"
    >
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-white/80 bg-white/92 backdrop-blur-xl shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-900/10 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Sparkles className="h-4 w-4 text-blue-700 shrink-0" />
              <span>Pendamping AI Administrasi Guru</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 truncate">
              {state.classMeta.subject} · Kelas {state.classMeta.activeRombel} · Semester {state.classMeta.semester}
              {activeTp ? ` · TP ${activeTp.code}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pendamping AI"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-900/[0.06] p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'buat'}
              onClick={() => setTab('buat')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                tab === 'buat' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-700 hover:bg-white/75'
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" />
              Buat &amp; Terapkan Perangkat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'tanya'}
              onClick={() => setTab('tanya')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                tab === 'tanya' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-700 hover:bg-white/75'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Tanya Pendamping AI
            </button>
          </div>
        </div>

        {/* TAB 1: STRUCTURED GENERATOR */}
        {tab === 'buat' && (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            <form onSubmit={handleGenerate} className="space-y-3.5">
              <div>
                <label htmlFor="ai-target" className="block text-xs font-semibold text-slate-700 mb-1">
                  Perangkat yang Ingin Dibuat
                </label>
                <select
                  id="ai-target"
                  value={target}
                  onChange={(e) => {
                    setTarget(e.target.value as AiGenerateTarget);
                    setGenResult(null);
                    setAppliedNotice(null);
                  }}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                >
                  {(Object.keys(TARGET_LABELS) as AiGenerateTarget[]).map((k) => (
                    <option key={k} value={k}>
                      {TARGET_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              {target === 'soal' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ai-q-cat" className="block text-xs font-semibold text-slate-700 mb-1">
                      Kategori Soal
                    </label>
                    <select
                      id="ai-q-cat"
                      value={questionCategory}
                      onChange={(e) =>
                        setQuestionCategory(e.target.value as 'harian' | 'sumatif' | 'sts' | 'sas')
                      }
                      className="glass-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
                    >
                      <option value="harian">Soal Harian / Kuis</option>
                      <option value="sumatif">Asesmen Sumatif</option>
                      <option value="sts">Soal STS</option>
                      <option value="sas">Soal SAS</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ai-q-cnt" className="block text-xs font-semibold text-slate-700 mb-1">
                      Jumlah Butir Soal
                    </label>
                    <select
                      id="ai-q-cnt"
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                      className="glass-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
                    >
                      {[2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} butir soal
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="ai-instruction" className="block text-xs font-semibold text-slate-700 mb-1">
                  Arahan Tambahan Guru (Opsional)
                </label>
                <textarea
                  id="ai-instruction"
                  rows={3}
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  placeholder="Contoh: Fokus soal cerita kontekstual level C3-C4, atau gunakan model Discovery Learning..."
                  className="glass-input w-full rounded-xl p-3 text-sm leading-relaxed"
                />
              </div>

              <button
                type="submit"
                disabled={genLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {genLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyusun Draf dengan AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Susun Draf {TARGET_LABELS[target]}
                  </>
                )}
              </button>
            </form>

            {genError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                {genError}
              </div>
            )}

            {appliedNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{appliedNotice}</span>
              </div>
            )}

            {genResult && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-blue-900">
                    Pratinjau Draf AI — {TARGET_LABELS[genResult.target]}
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyResult}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Terapkan Langsung
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto rounded-xl border border-white bg-white/90 p-3.5 text-xs text-slate-800 space-y-2.5 leading-relaxed">
                  {genResult.target === 'tp' &&
                    ((genResult.data as { items?: GeneratedTpItem[] }).items ?? []).map((it, i) => (
                      <div key={i} className="border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                        <div className="font-bold text-blue-800">
                          TP {it.code} — {it.title} ({it.jp} JP)
                        </div>
                        <p className="text-slate-700 mt-0.5">{it.description}</p>
                      </div>
                    ))}

                  {genResult.target === 'modul-ajar' && (() => {
                    const m = genResult.data as Partial<ModulAjarContent>;
                    return (
                      <div className="space-y-2">
                        <div><strong>Model:</strong> {m.modelPembelajaran}</div>
                        <div><strong>Pemantik:</strong> {m.pertanyaanPemantik}</div>
                        <div><strong>Pendahuluan:</strong><div className="whitespace-pre-line text-slate-700">{m.pendahuluan}</div></div>
                        <div><strong>Kegiatan Inti:</strong><div className="whitespace-pre-line text-slate-700">{m.kegiatanInti}</div></div>
                        <div><strong>Penutup:</strong><div className="whitespace-pre-line text-slate-700">{m.penutup}</div></div>
                      </div>
                    );
                  })()}

                  {genResult.target === 'lkpd' && (() => {
                    const l = genResult.data as Partial<LkpdContent>;
                    return (
                      <div className="space-y-2">
                        <div className="font-bold text-slate-900">{l.judul}</div>
                        <div><strong>Stimulasi:</strong> {l.stimulasi}</div>
                        <div>
                          <strong>Aktivitas Kelompok:</strong>
                          <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                            {(l.aktivitasKelompok ?? []).map((a, i) => <li key={i}>{a}</li>)}
                          </ul>
                        </div>
                        <div>
                          <strong>Latihan Mandiri:</strong>
                          <ol className="list-decimal pl-4 mt-0.5 space-y-0.5">
                            {(l.soalLatihan ?? []).map((s, i) => <li key={i}>{s}</li>)}
                          </ol>
                        </div>
                      </div>
                    );
                  })()}

                  {genResult.target === 'soal' &&
                    ((genResult.data as { questions?: GeneratedQuestionItem[] }).questions ?? []).map(
                      (q, i) => (
                        <div key={i} className="border-b border-slate-100 pb-2.5 last:border-0 last:pb-0 space-y-1">
                          <div className="font-semibold text-slate-900">
                            {i + 1}. [{q.type} · {q.cognitiveLevel}] {q.stem}
                          </div>
                          {q.options && q.options.length > 0 && (
                            <div className="pl-3 text-slate-700 space-y-0.5">
                              {q.options.map((o, j) => <div key={j}>{o}</div>)}
                            </div>
                          )}
                          <div className="text-emerald-800">
                            <strong>Kunci: {q.answerKey}</strong> — {q.explanation}
                          </div>
                        </div>
                      )
                    )}

                  {genResult.target === 'jurnal' && (() => {
                    const j = genResult.data as Partial<TeachingJournalEntry>;
                    return (
                      <div className="space-y-1.5">
                        <div><strong>Jam:</strong> {j.period}</div>
                        <div><strong>Materi:</strong> {j.material}</div>
                        <div><strong>Aktivitas:</strong> {j.activity}</div>
                        <div><strong>Refleksi:</strong> {j.reflection}</div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CHAT CONSULTATION */}
        {tab === 'tanya' && (
          <div className="flex flex-1 flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {messages.length === 0 ? (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/85 p-4 text-xs text-slate-700 leading-relaxed">
                    Halo, saya <strong>Pendamping AI KapurKaca</strong>. Tanyakan apa saja tentang penyusunan CP/TP, ATP, Modul Ajar, rubrik penilaian, soal HOTS, atau catatan supervisi untuk{' '}
                    <strong>{state.classMeta.subject} Kelas {state.classMeta.activeRombel}</strong>.
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500">Contoh Pertanyaan Cepat</div>
                    {QUICK_CHATS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void handleSendChat(prompt)}
                        className="block w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-left text-xs font-medium text-slate-800 hover:border-blue-300 hover:bg-blue-50/60 transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'ml-8 bg-blue-700 text-white'
                        : 'mr-4 border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    <div>{m.text}</div>
                    {m.role === 'assistant' && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          onClick={() => void handleCopyText(m.id, m.text)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                        >
                          {copiedMsgId === m.id ? (
                            <>
                              <Check className="h-3 w-3" /> Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Salin
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}

              {chatLoading && (
                <div className="mr-8 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-700" />
                  Pendamping AI sedang menyusun saran...
                </div>
              )}

              {chatError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                  {chatError}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendChat();
              }}
              className="border-t border-slate-900/10 p-4 flex items-center gap-2 bg-white/85"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Tanya ide pembelajaran, rubrik, atau soal..."
                aria-label="Pesan ke Pendamping AI"
                className="glass-input min-w-0 flex-1 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                aria-label="Kirim pesan ke Pendamping AI"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
}
