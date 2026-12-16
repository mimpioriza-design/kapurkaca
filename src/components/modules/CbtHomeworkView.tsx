import { useState } from 'react';
import {
  BookOpenCheck,
  Check,
  Copy,
  Laptop,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
} from 'lucide-react';
import type {
  AppState,
  CbtExam,
  HomeworkSubmission,
  HomeworkTask,
} from '../../types/admin';

interface CbtHomeworkViewProps {
  mode: 'cbt-ujian' | 'pr-tugas';
  state: AppState;
  canInspectStudentPortal?: boolean;
  onUpdateCbtExams: (exams: CbtExam[]) => void;
  onSyncCbtScoreToGradebook: (studentId: string, score: number, target: 'sts' | 'sas') => void;
  onUpdateHomeworks: (homeworks: HomeworkTask[]) => void;
  onGradeHomeworkSubmission: (submissionId: string, grade: number, feedback: string) => void;
  onOpenStudentPortalWithToken?: (token: string) => void;
}

export function CbtHomeworkView({
  mode,
  state,
  canInspectStudentPortal = false,
  onUpdateCbtExams,
  onSyncCbtScoreToGradebook,
  onUpdateHomeworks,
  onGradeHomeworkSubmission,
  onOpenStudentPortalWithToken,
}: CbtHomeworkViewProps) {
  const { classMeta, questions, cbtExams, cbtSubmissions, homeworks, homeworkSubmissions } = state;

  // CBT form
  const [examTitle, setExamTitle] = useState('');
  const [examDuration, setExamDuration] = useState(45);
  const [examToken, setExamToken] = useState(() => `CBT${Math.floor(1000 + Math.random() * 9000)}`);
  const [selectedQIds, setSelectedQIds] = useState<string[]>(() =>
    questions.slice(0, 5).map((q) => q.id)
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Homework form
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwDue, setHwDue] = useState('2026-10-25');
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { grade: number; feedback: string }>>(
    {}
  );

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3200);
  };

  const toggleQuestion = (qId: string) => {
    setSelectedQIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const handleCreateExam = () => {
    if (!examTitle.trim() || selectedQIds.length === 0) return;
    const newExam: CbtExam = {
      id: `cbt-${Date.now()}`,
      title: examTitle.trim(),
      subject: classMeta.subject,
      rombel: classMeta.activeRombel,
      token: examToken.trim().toUpperCase() || `CBT${Date.now().toString().slice(-4)}`,
      durationMinutes: Math.max(5, examDuration),
      status: 'active',
      questionIds: selectedQIds,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateCbtExams([newExam, ...cbtExams]);
    setExamTitle('');
    setExamToken(`CBT${Math.floor(1000 + Math.random() * 9000)}`);
    flash(`Ujian CBT "${newExam.title}" aktif dengan token ${newExam.token}.`);
  };

  const handleCopyShareLink = async (exam: CbtExam) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?cbt=${encodeURIComponent(
      exam.token
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(exam.id);
      flash(`Tautan CBT (${shareUrl}) berhasil disalin untuk dibagikan ke siswa.`);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      flash(`Bagikan tautan ini ke siswa: ${shareUrl} (Token: ${exam.token})`);
    }
  };

  const handleCycleStatus = (exam: CbtExam) => {
    const next: CbtExam['status'] =
      exam.status === 'active' ? 'closed' : exam.status === 'closed' ? 'draft' : 'active';
    onUpdateCbtExams(cbtExams.map((e) => (e.id === exam.id ? { ...e, status: next } : e)));
  };

  const handleDeleteExam = (examId: string) => {
    onUpdateCbtExams(cbtExams.filter((e) => e.id !== examId));
  };

  const handleCreateHomework = () => {
    if (!hwTitle.trim() || !hwDesc.trim()) return;
    const newHw: HomeworkTask = {
      id: `hw-${Date.now()}`,
      title: hwTitle.trim(),
      subject: classMeta.subject,
      rombel: classMeta.activeRombel,
      description: hwDesc.trim(),
      dueDate: hwDue,
      status: 'open',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateHomeworks([newHw, ...homeworks]);
    setHwTitle('');
    setHwDesc('');
    flash(`PR "${newHw.title}" berhasil dipublikasikan ke Portal Siswa.`);
  };

  const handleSaveGrade = (sub: HomeworkSubmission) => {
    const draft = gradeDrafts[sub.id] ?? {
      grade: sub.grade ?? 88,
      feedback: sub.teacherFeedback ?? 'Bagus, langkah pengerjaan sudah runtut.',
    };
    onGradeHomeworkSubmission(sub.id, draft.grade, draft.feedback);
    flash(`Nilai PR untuk ${sub.studentName} (${draft.grade}) berhasil disimpan.`);
  };

  if (mode === 'cbt-ujian') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            CBT Ujian Online (Dapat Dibagikan ke Siswa)
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Buat paket ujian CBT dari bank soal, salin tautan &amp; token untuk siswa, pantau hasil otomatis, dan sinkronkan langsung ke daftar nilai STS/SAS.
          </p>
        </div>

        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-sm font-medium text-emerald-800">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Create CBT Exam */}
          <div className="glass-panel rounded-2xl p-6 xl:col-span-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-900/10 pb-3">
              <Laptop className="h-5 w-5 text-blue-700" />
              <h2 className="text-base font-bold text-slate-900">Buat Paket Ujian CBT Baru</h2>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="cbt-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Ujian CBT
                </label>
                <input
                  id="cbt-title"
                  type="text"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="Contoh: Ulangan Harian Bab 2"
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cbt-token" className="block text-xs font-semibold text-slate-700 mb-1">
                    Token Masuk Siswa
                  </label>
                  <input
                    id="cbt-token"
                    type="text"
                    value={examToken}
                    onChange={(e) => setExamToken(e.target.value.toUpperCase())}
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono-num font-bold uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="cbt-dur" className="block text-xs font-semibold text-slate-700 mb-1">
                    Durasi (Menit)
                  </label>
                  <input
                    id="cbt-dur"
                    type="number"
                    min={5}
                    max={180}
                    value={examDuration}
                    onChange={(e) => setExamDuration(Number(e.target.value) || 30)}
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Pilih Soal dari Bank Soal ({selectedQIds.length} dipilih)
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-xl border border-slate-900/10 bg-white/70 p-2.5">
                  {questions.map((q) => (
                    <label
                      key={q.id}
                      className="flex items-start gap-2 rounded-lg p-1.5 hover:bg-white cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={selectedQIds.includes(q.id)}
                        onChange={() => toggleQuestion(q.id)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                      />
                      <span className="text-slate-800">
                        <strong className="font-mono-num">
                          [{q.type} · TP {q.tpCode}
                          {q.imageDataUrl ? ' · Gambar' : ''}]
                        </strong>{' '}
                        {q.stem}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreateExam}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-4 w-4" />
                Aktifkan &amp; Terbitkan CBT
              </button>
            </div>
          </div>

          {/* Active Exams & Results */}
          <div className="xl:col-span-7 space-y-6">
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Daftar Paket CBT ({cbtExams.length})
              </h2>
              <div className="space-y-3">
                {cbtExams.map((exam) => {
                  const subCount = cbtSubmissions.filter((s) => s.examId === exam.id).length;
                  return (
                    <div
                      key={exam.id}
                      className="rounded-xl border border-slate-900/10 bg-white/80 p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900">{exam.title}</div>
                        <div className="text-xs text-slate-600 mt-0.5 font-mono-num">
                          Token: <strong className="text-blue-700">{exam.token}</strong> ·{' '}
                          {exam.questionIds.length} soal · {exam.durationMinutes} menit · {subCount} peserta selesai · Status:{' '}
                          <strong
                            className={
                              exam.status === 'active'
                                ? 'text-emerald-700'
                                : exam.status === 'closed'
                                  ? 'text-rose-700'
                                  : 'text-slate-600'
                            }
                          >
                            {exam.status === 'active'
                              ? 'Aktif'
                              : exam.status === 'closed'
                                ? 'Ditutup'
                                : 'Draf'}
                          </strong>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyShareLink(exam)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                        >
                          {copiedId === exam.id ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          Salin Link Share
                        </button>
                        {canInspectStudentPortal && onOpenStudentPortalWithToken && (
                          <button
                            type="button"
                            onClick={() => onOpenStudentPortalWithToken(exam.token)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 whitespace-nowrap"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            Pratinjau CBT
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCycleStatus(exam)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Ubah Status
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExam(exam.id)}
                          aria-label={`Hapus CBT ${exam.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Submissions Table */}
            <div className="glass-panel rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                Hasil Pengerjaan CBT Siswa ({cbtSubmissions.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-900/10 text-xs font-bold text-slate-700">
                    <tr>
                      <th className="py-2 pr-3">Nama &amp; NISN Siswa</th>
                      <th className="py-2 px-3">Ujian</th>
                      <th className="py-2 px-3 text-center">Benar</th>
                      <th className="py-2 px-3 text-center">Layar Penuh</th>
                      <th className="py-2 px-3 text-center">Skor</th>
                      <th className="py-2 pl-3 text-right">Sinkron ke Nilai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/8">
                    {cbtSubmissions.map((sub) => {
                      const examTitleStr =
                        cbtExams.find((e) => e.id === sub.examId)?.title ?? sub.examId;
                      return (
                        <tr key={sub.id}>
                          <td className="py-2.5 pr-3 font-semibold text-slate-900">
                            <div>
                              {sub.studentName}{' '}
                              <span className="text-xs font-normal text-slate-500">({sub.rombel})</span>
                            </div>
                            {sub.studentNisn && (
                              <div className="text-[11px] font-mono-num font-normal text-slate-500">
                                NISN {sub.studentNisn}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-700">{examTitleStr}</td>
                          <td className="py-2.5 px-3 text-center font-mono-num text-xs">
                            {sub.correctCount}/{sub.totalQuestions}
                          </td>
                          <td className="py-2.5 px-3 text-center text-xs font-semibold">
                            {sub.exitAttempts && sub.exitAttempts > 0 ? (
                              <span className="text-rose-700 font-mono-num">
                                Keluar {sub.exitAttempts}x
                              </span>
                            ) : (
                              <span className="text-emerald-700">Aman</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono-num font-bold text-blue-700">
                            {sub.score}
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onSyncCbtScoreToGradebook(sub.studentId, sub.score, 'sts');
                                  flash(`Skor ${sub.score} disinkronkan ke nilai STS ${sub.studentName}.`);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <RefreshCw className="h-3 w-3" />
                                Ke STS
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onSyncCbtScoreToGradebook(sub.studentId, sub.score, 'sas');
                                  flash(`Skor ${sub.score} disinkronkan ke nilai SAS ${sub.studentName}.`);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                              >
                                <RefreshCw className="h-3 w-3" />
                                Ke SAS
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {cbtSubmissions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-xs text-slate-500">
                          Belum ada siswa yang mengumpulkan ujian CBT.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // PR / TUGAS MODE
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          PR &amp; Tugas Siswa ({classMeta.activeRombel})
        </h1>
        <p className="mt-1 text-sm text-slate-700">
          Terbitkan pekerjaan rumah ke Portal Siswa dan berikan nilai serta umpan balik atas jawaban yang dikumpulkan siswa.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="glass-panel rounded-2xl p-6 xl:col-span-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-900/10 pb-3">
            <BookOpenCheck className="h-5 w-5 text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">Terbitkan PR / Tugas Baru</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="hw-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Judul PR / Tugas
              </label>
              <input
                id="hw-title"
                type="text"
                value={hwTitle}
                onChange={(e) => setHwTitle(e.target.value)}
                placeholder="Contoh: PR Latihan Soal Aljabar"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="hw-due" className="block text-xs font-semibold text-slate-700 mb-1">
                Batas Pengumpulan
              </label>
              <input
                id="hw-due"
                type="date"
                value={hwDue}
                onChange={(e) => setHwDue(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="hw-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Instruksi / Soal PR
              </label>
              <textarea
                id="hw-desc"
                rows={4}
                value={hwDesc}
                onChange={(e) => setHwDesc(e.target.value)}
                placeholder="Tuliskan soal atau instruksi tugas yang harus dikerjakan siswa..."
                className="glass-input w-full rounded-xl p-3 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={handleCreateHomework}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <Plus className="h-4 w-4" />
              Publikasikan PR ke Siswa
            </button>
          </div>

          <div className="border-t border-slate-900/10 pt-4 space-y-2">
            <div className="text-xs font-bold text-slate-800">Daftar PR Aktif ({homeworks.length})</div>
            {homeworks.map((hw) => (
              <div
                key={hw.id}
                className="rounded-xl border border-slate-900/10 bg-white/75 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{hw.title}</span>
                  <span className="font-mono-num text-slate-600">Tenggat {hw.dueDate}</span>
                </div>
                <p className="text-slate-600">{hw.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 xl:col-span-7 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Pengumpulan PR Siswa ({homeworkSubmissions.length})
          </h2>

          <div className="space-y-3">
            {homeworkSubmissions.map((sub) => {
              const hw = homeworks.find((h) => h.id === sub.homeworkId);
              const draft = gradeDrafts[sub.id] ?? {
                grade: sub.grade ?? 88,
                feedback: sub.teacherFeedback ?? '',
              };
              return (
                <div
                  key={sub.id}
                  className="rounded-xl border border-slate-900/10 bg-white/80 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {sub.studentName} ({sub.rombel})
                      </div>
                      <div className="text-xs text-slate-600">
                        {hw?.title ?? 'Tugas'} · Dikumpulkan {sub.submittedAt}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        sub.status === 'graded' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {sub.status === 'graded' ? `Dinilai: ${sub.grade}` : 'Menunggu Penilaian'}
                    </span>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs text-slate-800 whitespace-pre-line">
                    {sub.answerText}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={draft.grade}
                      onChange={(e) =>
                        setGradeDrafts((prev) => ({
                          ...prev,
                          [sub.id]: { ...draft, grade: Number(e.target.value) || 0 },
                        }))
                      }
                      className="glass-input w-20 rounded-lg px-2.5 py-1.5 text-xs font-mono-num font-bold"
                      aria-label={`Nilai PR ${sub.studentName}`}
                    />
                    <input
                      type="text"
                      value={draft.feedback}
                      onChange={(e) =>
                        setGradeDrafts((prev) => ({
                          ...prev,
                          [sub.id]: { ...draft, feedback: e.target.value },
                        }))
                      }
                      placeholder="Catatan umpan balik guru..."
                      className="glass-input flex-1 min-w-[180px] rounded-lg px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveGrade(sub)}
                      className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                    >
                      Simpan Nilai
                    </button>
                  </div>
                </div>
              );
            })}
            {homeworkSubmissions.length === 0 && (
              <div className="py-8 text-center text-sm text-slate-500">
                Belum ada pengumpulan PR dari siswa.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
