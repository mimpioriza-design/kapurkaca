import { useState } from 'react';
import {
  CheckCircle2,
  MailOpen,
  MessageCircle,
  Search,
  Send,
} from 'lucide-react';
import type { AppState, MessageCategory, StudentMessage } from '../../types/admin';
import { normalizeIndonesianWaNumber } from '../../utils/schoolLogic';

interface MessageDirectoryViewProps {
  state: AppState;
  onUpdateMessage: (messageId: string, patch: Partial<StudentMessage>) => void;
}

const CATEGORIES: Array<'SEMUA' | MessageCategory> = [
  'SEMUA',
  'Izin Tidak Masuk',
  'Sakit',
  'Konsultasi Tugas/Nilai',
  'Kendala CBT',
  'Lainnya',
];

export function MessageDirectoryView({ state, onUpdateMessage }: MessageDirectoryViewProps) {
  const { messages, students, profile } = state;
  const [categoryFilter, setCategoryFilter] = useState<'SEMUA' | MessageCategory>('SEMUA');
  const [search, setSearch] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const visibleMessages = messages.filter((m) => {
    if (categoryFilter !== 'SEMUA' && m.category !== categoryFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      m.studentName.toLowerCase().includes(q) ||
      m.studentNisn.toLowerCase().includes(q) ||
      m.subject.toLowerCase().includes(q) ||
      m.body.toLowerCase().includes(q)
    );
  });

  const handleSendReply = (msg: StudentMessage) => {
    const reply = (replyDrafts[msg.id] ?? '').trim();
    if (!reply) return;
    onUpdateMessage(msg.id, {
      waliReply: reply,
      status: 'dibalas',
      repliedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });
    setReplyDrafts((prev) => ({ ...prev, [msg.id]: '' }));
    setNotice(`Balasan untuk ${msg.studentName} telah dicatat ke Direktori Pesan Siswa & Wali Kelas.`);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleMarkRead = (msg: StudentMessage) => {
    onUpdateMessage(msg.id, { status: 'dibaca' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Direktori Pesan Siswa &amp; Wali Kelas
        </h1>
        <p className="mt-1 text-sm text-slate-700">
          Seluruh pesan izin, sakit, maupun konsultasi yang dikirim siswa ke WhatsApp Wali Kelas otomatis terdokumentasi rapi di direktori sekolah {profile.schoolName}.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/95 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Filter Bar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, NISN, perihal, atau isi pesan..."
            className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-300 bg-white/80 text-slate-700 hover:bg-white'
              }`}
            >
              {cat === 'SEMUA' ? `Semua (${messages.length})` : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Messages List */}
      <div className="space-y-4">
        {visibleMessages.map((msg) => {
          const stu = students.find((s) => s.id === msg.studentId || s.nisn === msg.studentNisn);
          const replyWaDigits = stu?.parentWa ? normalizeIndonesianWaNumber(stu.parentWa) : '';
          const replyWaUrl = replyWaDigits
            ? `https://wa.me/${replyWaDigits}?text=${encodeURIComponent(
                `Halo ${msg.studentName} / Orang Tua (${msg.rombel}), terkait pesan "${msg.subject}": ${
                  replyDrafts[msg.id]?.trim() || msg.waliReply || 'Pesan telah kami terima.'
                } — ${profile.teacherName}, Wali Kelas ${profile.schoolName}.`
              )}`
            : null;

          return (
            <div key={msg.id} className="glass-panel rounded-2xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-900/10 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-blue-700">[{msg.category}]</span>
                    <span className="text-base font-bold text-slate-900">{msg.subject}</span>
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5 font-mono-num">
                    Dari: <strong className="text-slate-800">{msg.studentName}</strong> · NISN{' '}
                    {msg.studentNisn} · Kelas {msg.rombel} · Dikirim {msg.sentAt}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-bold ${
                      msg.status === 'dibalas'
                        ? 'text-emerald-700'
                        : msg.status === 'dibaca'
                          ? 'text-blue-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {msg.status === 'dibalas'
                      ? 'Sudah Dibalas'
                      : msg.status === 'dibaca'
                        ? 'Sudah Dibaca'
                        : 'Baru Masuk'}
                  </span>
                  {msg.status === 'terkirim' && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(msg)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <MailOpen className="h-3.5 w-3.5" />
                      Tandai Dibaca
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-900/10 bg-white/80 p-3.5 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                {msg.body}
              </div>

              {msg.waliReply && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-950 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Balasan Wali Kelas ({msg.repliedAt || 'tercatat'}):
                  </div>
                  <div>{msg.waliReply}</div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={replyDrafts[msg.id] ?? ''}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                  }
                  placeholder="Tulis balasan wali kelas (akan tampil di direktori pesan siswa)..."
                  className="glass-input flex-1 min-w-[220px] rounded-xl px-3.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleSendReply(msg)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" />
                  Catat Balasan
                </button>
                {replyWaUrl && (
                  <a
                    href={replyWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Balas via WA
                  </a>
                )}
              </div>
            </div>
          );
        })}

        {visibleMessages.length === 0 && (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-600">
            Belum ada pesan siswa pada kategori ini.
          </div>
        )}
      </div>
    </div>
  );
}
