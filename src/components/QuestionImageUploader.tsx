import { useRef, useState, type ChangeEvent, type ClipboardEvent } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { readAndCompressQuestionImage } from '../utils/imageUtils';

interface QuestionImageUploaderProps {
  imageDataUrl?: string;
  imageCaption?: string;
  onChangeImage: (dataUrl: string | undefined) => void;
  onChangeCaption: (caption: string) => void;
  inputId?: string;
}

export function QuestionImageUploader({
  imageDataUrl,
  imageCaption = '',
  onChangeImage,
  onChangeCaption,
  inputId = 'question-image-upload',
}: QuestionImageUploaderProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setErr(null);
    setBusy(true);
    try {
      const result = await readAndCompressQuestionImage(file);
      if (!result.ok) {
        setErr(result.error);
        return;
      }
      onChangeImage(result.dataUrl);
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processFile(file);
  };

  const handlePaste = async (e: ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          await processFile(file);
          return;
        }
      }
    }
  };

  return (
    <div
      onPaste={handlePaste}
      className="rounded-xl border border-dashed border-slate-300/90 bg-white/75 p-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <ImagePlus className="h-4 w-4 text-blue-700 shrink-0" />
          <span>Gambar / Grafik / Ilustrasi Soal (Opsional — bisa unggah atau Paste Ctrl+V)</span>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            id={inputId}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/90 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            {busy ? 'Memproses...' : imageDataUrl ? 'Ganti Gambar' : 'Sisipkan Gambar'}
          </button>
          {imageDataUrl && (
            <button
              type="button"
              onClick={() => {
                onChangeImage(undefined);
                onChangeCaption('');
              }}
              aria-label="Hapus gambar soal"
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          )}
        </div>
      </div>

      {imageDataUrl && (
        <div className="flex flex-col sm:flex-row items-start gap-3 pt-1">
          <img
            src={imageDataUrl}
            alt={imageCaption || 'Pratinjau gambar soal'}
            className="max-h-40 max-w-full sm:max-w-[240px] rounded-lg border border-slate-200 bg-white object-contain p-1"
          />
          <div className="flex-1 w-full space-y-1">
            <label className="block text-[11px] font-semibold text-slate-600">
              Keterangan / Sumber Gambar (Opsional)
            </label>
            <input
              type="text"
              value={imageCaption}
              onChange={(e) => onChangeCaption(e.target.value)}
              placeholder="Contoh: Gambar 1. Grafik hubungan jarak dan waktu"
              className="glass-input w-full rounded-lg px-3 py-1.5 text-xs"
            />
          </div>
        </div>
      )}

      {err && <p className="text-xs font-medium text-rose-700">{err}</p>}
    </div>
  );
}
