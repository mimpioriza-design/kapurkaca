import { GoogleGenAI } from '@google/genai';

export type AiGenerateTarget = 'tp' | 'modul-ajar' | 'lkpd' | 'soal' | 'jurnal';

export interface TeacherAiContext {
  schoolName: string;
  subject: string;
  phase: string;
  gradeLevel: string;
  activeRombel: string;
  semester: 'Ganjil' | 'Genap';
  academicYear: string;
  activeModule: string;
  tpCode?: string;
  tpTitle?: string;
  tpTopic?: string;
  tpDescription?: string;
  cpExcerpt?: string;
}

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

const DEFAULT_MODEL = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || /^(MY_|YOUR_|PLACEHOLDER)/i.test(apiKey)) {
    throw new Error(
      'GEMINI_API_KEY belum tersedia di server. Silakan periksa API Key di panel Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(raw)) {
    return {
      status: 403,
      message:
        'API Key Gemini tidak valid atau ditolak. Silakan periksa pengaturan API Key di panel Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message:
        'Batas penggunaan API Gemini tercapai untuk sementara. Coba lagi beberapa saat atau gunakan API Key berbayar di Settings > Secrets.',
    };
  }
  if (/GEMINI_API_KEY belum tersedia/i.test(raw)) {
    return { status: 503, message: raw };
  }
  return {
    status: 502,
    message: `Gagal menghubungi layanan Pendamping AI: ${raw.slice(0, 220)}`,
  };
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable = /500|502|503|504|ETIMEDOUT|ECONNRESET|temporarily/i.test(msg);
      if (!retryable || attempt === maxRetries) break;
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastErr;
}

function buildContextBanner(ctx: TeacherAiContext): string {
  return [
    `Satuan Pendidikan: ${ctx.schoolName}`,
    `Mata Pelajaran: ${ctx.subject} | Fase ${ctx.phase} | Kelas ${ctx.gradeLevel} (Rombel ${ctx.activeRombel})`,
    `Semester: ${ctx.semester} · Tahun Ajaran ${ctx.academicYear}`,
    ctx.tpCode && ctx.tpTitle ? `TP Aktif: TP ${ctx.tpCode} — ${ctx.tpTitle} (Topik: ${ctx.tpTopic || '-'})` : '',
    ctx.tpDescription ? `Deskripsi TP: ${ctx.tpDescription}` : '',
    ctx.cpExcerpt ? `Ringkasan CP: ${ctx.cpExcerpt.slice(0, 400)}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function generateStructuredAdminDraft(params: {
  target: AiGenerateTarget;
  instruction: string;
  context: TeacherAiContext;
  questionCategory?: 'harian' | 'sumatif' | 'sts' | 'sas';
  questionCount?: number;
}): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  try {
    const ai = createGeminiClient();
    const ctxBanner = buildContextBanner(params.context);
    const userNote = params.instruction.trim().slice(0, 1200);
    const systemInstruction =
      'Anda adalah Pendamping AI Administrasi Guru Indonesia yang sangat ahli Kurikulum Merdeka (Kemendikdasmen). ' +
      'Selalu jawab dalam Bahasa Indonesia formal, baku, praktis, kontekstual, dan siap pakai untuk dokumen sekolah resmi. ' +
      'Kembalikan HANYA JSON valid yang sepenuhnya mematuhi skema yang diberikan.';

    let prompt = '';
    let schema: Record<string, unknown> = {};

    if (params.target === 'tp') {
      prompt =
        `${ctxBanner}\n\nTugas: Susun 3 butir Tujuan Pembelajaran (TP) baru yang runtut, terukur (KKO Bloom), dan sesuai Kurikulum Merdeka.\n` +
        (userNote ? `Permintaan khusus guru: ${userNote}` : 'Lanjutkan cakupan materi semester aktif secara sistematis.');
      schema = {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                code: { type: 'string', description: 'Kode singkat TP, misal 7.7' },
                title: { type: 'string', description: 'Judul ringkas TP' },
                description: { type: 'string', description: 'Rumusan lengkap TP operasional' },
                topic: { type: 'string', description: 'Lingkup materi pokok' },
                jp: { type: 'integer', description: 'Alokasi JP antara 4 sampai 12' },
                profilPelajar: { type: 'string', description: 'Dimensi Profil Pelajar Pancasila' },
                assessmentMethod: { type: 'string', description: 'Teknik & instrumen asesmen' },
                learningActivities: { type: 'string', description: 'Ringkasan aktivitas inti pembelajaran' },
                resources: { type: 'string', description: 'Sumber belajar utama' },
              },
              required: [
                'code',
                'title',
                'description',
                'topic',
                'jp',
                'profilPelajar',
                'assessmentMethod',
                'learningActivities',
                'resources',
              ],
            },
          },
        },
        required: ['items'],
      };
    } else if (params.target === 'modul-ajar') {
      prompt =
        `${ctxBanner}\n\nTugas: Susun perangkat Modul Ajar / RPP lengkap satu pertemuan untuk TP aktif di atas.\n` +
        (userNote ? `Permintaan khusus guru: ${userNote}` : 'Gunakan sintaks pembelajaran aktif yang mudah diterapkan di kelas.');
      schema = {
        type: 'object',
        properties: {
          kompetensiAwal: { type: 'string' },
          saranaPrasarana: { type: 'string' },
          modelPembelajaran: { type: 'string' },
          pertanyaanPemantik: { type: 'string' },
          pendahuluan: { type: 'string', description: 'Langkah bernomor dengan newline' },
          kegiatanInti: { type: 'string', description: 'Langkah inti bernomor detail dengan newline' },
          penutup: { type: 'string', description: 'Langkah penutup bernomor dengan newline' },
          asesmenDiagnostik: { type: 'string' },
          asesmenFormatif: { type: 'string' },
          pengayaanRemedial: { type: 'string' },
          refleksiGuru: { type: 'string' },
        },
        required: [
          'kompetensiAwal',
          'saranaPrasarana',
          'modelPembelajaran',
          'pertanyaanPemantik',
          'pendahuluan',
          'kegiatanInti',
          'penutup',
          'asesmenDiagnostik',
          'asesmenFormatif',
          'pengayaanRemedial',
          'refleksiGuru',
        ],
      };
    } else if (params.target === 'lkpd') {
      prompt =
        `${ctxBanner}\n\nTugas: Susun Lembar Kerja Peserta Didik (LKPD) kontekstual dan menarik untuk TP aktif di atas.\n` +
        (userNote ? `Permintaan khusus guru: ${userNote}` : 'Sertakan masalah kontekstual, 3 aktivitas kelompok, dan 3 soal latihan mandiri.');
      schema = {
        type: 'object',
        properties: {
          judul: { type: 'string' },
          petunjukKerja: { type: 'string' },
          stimulasi: { type: 'string' },
          aktivitasKelompok: { type: 'array', items: { type: 'string' } },
          soalLatihan: { type: 'array', items: { type: 'string' } },
          kesimpulanSiswa: { type: 'string' },
        },
        required: [
          'judul',
          'petunjukKerja',
          'stimulasi',
          'aktivitasKelompok',
          'soalLatihan',
          'kesimpulanSiswa',
        ],
      };
    } else if (params.target === 'soal') {
      const count = Math.min(8, Math.max(1, params.questionCount ?? 3));
      const catLabel = params.questionCategory ?? 'harian';
      prompt =
        `${ctxBanner}\n\nTugas: Buat ${count} butir soal ${catLabel.toUpperCase()} berkualitas (kombinasi Pilihan Ganda dengan 4 opsi A-D dan/atau Uraian sesuai permintaan guru), lengkap dengan indikator kisi-kisi, level kognitif (C2/C3/C4), kunci jawaban akurat, dan pembahasan ringkas.\n` +
        (userNote ? `Permintaan khusus guru: ${userNote}` : 'Buat soal kontekstual yang jelas dan tidak ambigu.');
      schema = {
        type: 'object',
        properties: {
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', description: 'PG atau Uraian' },
                cognitiveLevel: { type: 'string', description: 'C1, C2, C3, C4, atau C5' },
                indicator: { type: 'string' },
                stem: { type: 'string', description: 'Teks pertanyaan lengkap' },
                options: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Untuk PG isi 4 opsi diawali A., B., C., D.; untuk Uraian isi array kosong []',
                },
                answerKey: { type: 'string', description: 'Untuk PG tulis huruf A/B/C/D atau jawaban singkat; untuk Uraian tulis kunci ringkas' },
                explanation: { type: 'string' },
                weight: { type: 'integer', description: 'Bobot skor misal 20 atau 25' },
              },
              required: [
                'type',
                'cognitiveLevel',
                'indicator',
                'stem',
                'options',
                'answerKey',
                'explanation',
                'weight',
              ],
            },
          },
        },
        required: ['questions'],
      };
    } else {
      prompt =
        `${ctxBanner}\n\nTugas: Susun satu entri Jurnal Mengajar Harian yang profesional dan realistis untuk pertemuan hari ini berdasarkan TP aktif.\n` +
        (userNote ? `Catatan khusus guru: ${userNote}` : 'Cantumkan materi, aktivitas kelas, catatan kehadiran, dan refleksi tindak lanjut.');
      schema = {
        type: 'object',
        properties: {
          period: { type: 'string', description: 'Misal: Jam ke-1 s.d. 2' },
          material: { type: 'string' },
          activity: { type: 'string' },
          attendanceNote: { type: 'string' },
          reflection: { type: 'string' },
        },
        required: ['period', 'material', 'activity', 'attendanceNote', 'reflection'],
      };
    }

    const interaction = await callWithRetry(() =>
      ai.interactions.create({
        model: DEFAULT_MODEL,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
        store: false,
      })
    );

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return { ok: false, status: 502, error: 'Pendamping AI tidak mengembalikan konten. Silakan coba lagi.' };
    }
    const parsed = JSON.parse(rawText);
    return { ok: true, data: parsed };
  } catch (err) {
    const formatted = formatGeminiError(err);
    return { ok: false, status: formatted.status, error: formatted.message };
  }
}

export async function chatWithTeacherAssistant(params: {
  message: string;
  history: ChatTurnInput[];
  context: TeacherAiContext;
}): Promise<{ ok: true; reply: string } | { ok: false; status: number; error: string }> {
  try {
    const ai = createGeminiClient();
    const ctxBanner = buildContextBanner(params.context);
    const systemInstruction =
      'Anda adalah Pendamping AI Administrasi Guru Indonesia untuk aplikasi sekolah KapurKaca (Kurikulum Merdeka). ' +
      'Bantu guru menyusun CP, TP, ATP, Prota, Promes, Silabus, Modul Ajar/RPP, LKPD, Soal Ujian/CBT, Kisi-kisi, Jurnal Mengajar, dan Deskripsi Rapor. ' +
      'Jawab dengan Bahasa Indonesia yang rapi, terstruktur, praktis, tidak bertele-tele, dan langsung siap dipakai guru.\n\n' +
      `Konteks kelas aktif saat ini:\n${ctxBanner}`;

    const recentHistory = params.history
      .slice(-8)
      .filter((t) => typeof t.text === 'string' && t.text.trim().length > 0)
      .map((t) =>
        t.role === 'user'
          ? {
              type: 'user_input' as const,
              content: [{ type: 'text' as const, text: t.text.trim().slice(0, 1800) }],
            }
          : {
              type: 'model_output' as const,
              content: [{ type: 'text' as const, text: t.text.trim().slice(0, 2400) }],
            }
      );

    const inputPayload =
      recentHistory.length > 0
        ? [
            ...recentHistory,
            {
              type: 'user_input' as const,
              content: [{ type: 'text' as const, text: params.message.trim().slice(0, 2000) }],
            },
          ]
        : params.message.trim().slice(0, 2000);

    const interaction = await callWithRetry(() =>
      ai.interactions.create({
        model: DEFAULT_MODEL,
        input: inputPayload,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      })
    );

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return { ok: false, status: 502, error: 'Pendamping AI tidak menghasilkan jawaban. Silakan coba lagi.' };
    }
    return { ok: true, reply };
  } catch (err) {
    const formatted = formatGeminiError(err);
    return { ok: false, status: formatted.status, error: formatted.message };
  }
}
