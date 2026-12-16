import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Download,
  ImageUp,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
  Table2,
  UserCheck,
} from 'lucide-react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import type {
  AppState,
  AttendancePeriodMode,
  AttendanceRollupFilter,
  AttendanceStatus,
} from '../../types/admin';
import {
  buildAttendancePeriodLabel,
  filterAttendanceByPeriod,
  findStudentByQrCode,
} from '../../utils/schoolLogic';
import { downloadCsv } from '../../utils/wordExport';

interface QrAttendanceViewProps {
  state: AppState;
  initialTab?: 'scanner' | 'kartu-qr' | 'rekap';
  attendanceFilter: AttendanceRollupFilter;
  onUpdateAttendanceFilter: (patch: Partial<AttendanceRollupFilter>) => void;
  onRecordQrScan: (
    date: string,
    rombel: string,
    studentId: string,
    status: AttendanceStatus,
    scanTime?: string
  ) => void;
  onOpenPrintRekap: () => void;
}

type BarcodeDetectorLike = {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
};

export function QrAttendanceView({
  state,
  initialTab = 'scanner',
  attendanceFilter,
  onUpdateAttendanceFilter,
  onRecordQrScan,
  onOpenPrintRekap,
}: QrAttendanceViewProps) {
  const { classMeta, students, attendance } = state;
  const activeStudents = students.filter((s) => s.rombel === classMeta.activeRombel);

  const [tab, setTab] = useState<'scanner' | 'kartu-qr' | 'rekap'>(initialTab);
  const [scanDate, setScanDate] = useState<string>(() => {
    const rombelDates = attendance
      .filter((a) => a.rombel === classMeta.activeRombel)
      .map((a) => a.date)
      .sort();
    return rombelDates[rombelDates.length - 1] ?? new Date().toISOString().slice(0, 10);
  });
  const [manualCode, setManualCode] = useState('');
  const [scanFeedback, setScanFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [rekapRombel, setRekapRombel] = useState<string>(classMeta.activeRombel);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const lastDecodedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const handleScanCodeRef = useRef<(raw: string) => void>(() => {});

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setRekapRombel(classMeta.activeRombel);
  }, [classMeta.activeRombel]);

  // Generate real scannable QR images for active rombel students
  useEffect(() => {
    let cancelled = false;
    async function generateAll() {
      const next: Record<string, string> = {};
      for (const stu of activeStudents) {
        const payload = stu.qrCode || `QR-${stu.nis}`;
        try {
          next[stu.id] = await QRCode.toDataURL(payload, {
            width: 180,
            margin: 1,
            color: { dark: '#0f172a', light: '#ffffff' },
          });
        } catch {
          // ignore individual failure
        }
      }
      if (!cancelled) {
        setQrMap(next);
      }
    }
    void generateAll();
    return () => {
      cancelled = true;
    };
  }, [activeStudents.map((s) => `${s.id}:${s.qrCode || s.nis}`).join('|')]);

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopCamera = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const handleScanCode = (raw: string) => {
    const found = findStudentByQrCode(students, raw);
    if (!found) {
      setScanFeedback({
        type: 'error',
        message: `Kode QR "${raw}" tidak ditemukan pada database siswa sekolah ini.`,
      });
      return;
    }
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    onRecordQrScan(scanDate, found.rombel, found.id, 'H', hhmm);
    setScanFeedback({
      type: 'success',
      message: `Hadir tercatat: ${found.name} (${found.rombel}) · Pukul ${hhmm} WIB`,
    });
    setManualCode('');
  };

  handleScanCodeRef.current = handleScanCode;

  // Bind MediaStream to <video> and run universal QR decoder (BarcodeDetector + jsQR fallback)
  useEffect(() => {
    if (!cameraActive || !streamRef.current) return;
    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.srcObject = streamRef.current;
      void videoEl.play().catch(() => {
        // Autoplay fallback handled by muted + playsInline
      });
    }

    const BarcodeCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;
    let nativeDetector: BarcodeDetectorLike | null = null;
    if (BarcodeCtor) {
      try {
        nativeDetector = new BarcodeCtor({ formats: ['qr_code'] });
      } catch {
        nativeDetector = null;
      }
    }

    const onDetected = (rawVal: string) => {
      const cleaned = rawVal.trim();
      if (!cleaned) return;
      const now = Date.now();
      if (
        lastDecodedRef.current.code === cleaned &&
        now - lastDecodedRef.current.at < 2500
      ) {
        return;
      }
      lastDecodedRef.current = { code: cleaned, at: now };
      handleScanCodeRef.current(cleaned);
    };

    timerRef.current = window.setInterval(async () => {
      const vid = videoRef.current;
      if (!vid || vid.readyState < 2 || vid.videoWidth === 0 || vid.videoHeight === 0) return;

      if (nativeDetector) {
        try {
          const barcodes = await nativeDetector.detect(vid);
          if (barcodes.length > 0 && barcodes[0].rawValue) {
            onDetected(barcodes[0].rawValue);
            return;
          }
        } catch {
          nativeDetector = null;
        }
      }

      // Universal jsQR frame decoding (works across Safari, Firefox, Chrome, Desktop & Mobile)
      const canvas = canvasRef.current;
      if (!canvas) return;
      const targetW = Math.min(vid.videoWidth, 640);
      const scale = targetW / vid.videoWidth;
      const targetH = Math.max(1, Math.round(vid.videoHeight * scale));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(vid, 0, 0, targetW, targetH);
      const imageData = ctx.getImageData(0, 0, targetW, targetH);
      const decoded = jsQR(imageData.data, targetW, targetH, {
        inversionAttempts: 'attemptBoth',
      });
      if (decoded?.data) {
        onDetected(decoded.data);
      }
    }, 320);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [cameraActive]);

  const acquireCameraStream = async (preferredFacing: 'environment' | 'user') => {
    const attempts: MediaStreamConstraints[] = [
      {
        video: {
          facingMode: { ideal: preferredFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      },
      { video: { facingMode: preferredFacing }, audio: false },
      { video: true, audio: false },
    ];

    let lastErr: unknown = null;
    for (const constraints of attempts) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        lastErr = err;
        const errName = (err as { name?: string })?.name ?? '';
        if (errName === 'NotAllowedError' || errName === 'SecurityError') {
          throw err;
        }
      }
    }
    throw lastErr;
  };

  const startCamera = async (overrideFacing?: 'environment' | 'user') => {
    const targetFacing = overrideFacing ?? facingMode;
    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setScanFeedback({
        type: 'error',
        message:
          'Akses kamera memerlukan koneksi HTTPS aman. Gunakan "Pindai Foto QR", scanner USB, atau klik cepat di sebelah kanan.',
      });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanFeedback({
        type: 'info',
        message:
          'Peramban tidak menyediakan API kamera. Gunakan tombol "Pindai Foto QR", scanner USB, atau klik Scan QR cepat di kanan.',
      });
      return;
    }

    stopCamera();
    setCameraBusy(true);
    try {
      const stream = await acquireCameraStream(targetFacing);
      streamRef.current = stream;
      setCameraActive(true);
      setScanFeedback({
        type: 'info',
        message:
          'Kamera pemindai QR aktif (mendukung semua peramban). Arahkan Kartu QR Siswa ke kotak hijau.',
      });
    } catch (err) {
      const errName = (err as { name?: string })?.name ?? '';
      let msg =
        'Gagal membuka kamera. Pastikan izin kamera pada peramban diizinkan, atau gunakan "Pindai Foto QR" / klik Scan QR cepat.';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        msg =
          'Izin kamera ditolak oleh peramban. Klik ikon gembok/kamera di bilah alamat untuk mengizinkan kamera lalu coba lagi, atau gunakan "Pindai Foto QR".';
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        msg =
          'Perangkat ini tidak memiliki kamera aktif. Gunakan "Pindai Foto QR", scanner barcode USB, atau klik Scan QR cepat di kanan.';
      } else if (errName === 'NotReadableError') {
        msg =
          'Kamera sedang dipakai aplikasi lain. Tutup aplikasi kamera lain lalu coba lagi.';
      }
      setScanFeedback({ type: 'error', message: msg });
    } finally {
      setCameraBusy(false);
    }
  };

  const handleToggleFacing = () => {
    const next: 'environment' | 'user' = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraActive) {
      void startCamera(next);
    }
  };

  const handleDecodeQrImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Gagal memuat gambar QR.'));
        el.src = url;
      });

      const maxDim = 1000;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Kanvas tidak tersedia.');
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const decoded = jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
      if (!decoded?.data) {
        setScanFeedback({
          type: 'error',
          message: 'Tidak menemukan kode QR yang terbaca pada foto tersebut. Pastikan kartu QR jelas dan tidak buram.',
        });
        return;
      }
      handleScanCode(decoded.data);
    } catch {
      setScanFeedback({
        type: 'error',
        message: 'Gagal memproses gambar QR. Coba unggah foto lain atau ketik kode QR secara manual.',
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const currentDayEntry = attendance.find(
    (a) => a.date === scanDate && a.rombel === classMeta.activeRombel
  );

  // Filtered entries for Rekap tab
  const filteredEntries = filterAttendanceByPeriod(attendance, rekapRombel, attendanceFilter);
  const rekapStudents =
    rekapRombel === 'SEMUA' ? students : students.filter((s) => s.rombel === rekapRombel);
  const periodLabel = buildAttendancePeriodLabel(attendanceFilter);

  const handleExportRekapCsv = () => {
    const header = [
      'No',
      'NIS',
      'Nama Siswa',
      'L/P',
      'Rombel',
      ...filteredEntries.map((e) => e.date),
      'Hadir',
      'Sakit',
      'Izin',
      'Alpa',
      'Persentase',
    ];
    const rows = rekapStudents.map((stu, idx) => {
      let h = 0;
      let s = 0;
      let i = 0;
      let a = 0;
      const dateVals = filteredEntries.map((entry) => {
        const st = entry.records[stu.id] ?? '-';
        if (st === 'H') h++;
        else if (st === 'S') s++;
        else if (st === 'I') i++;
        else if (st === 'A') a++;
        return st;
      });
      const total = h + s + i + a;
      const pct = total > 0 ? Math.round((h / total) * 100) : 0;
      return [idx + 1, stu.nis, stu.name, stu.gender, stu.rombel, ...dateVals, h, s, i, a, `${pct}%`];
    });
    downloadCsv(`rekap_absensi_${rekapRombel}_${attendanceFilter.mode}`, [header, ...rows]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Absensi QR (QRIS-Style) &amp; Rekap Fleksibel
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Pindai kartu QR siswa secara cepat, cetak kartu QR kelas, dan rekap kehadiran per bulan hingga per tahun bertanda tangan Guru &amp; Kepala Sekolah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportRekapCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/85 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-white transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Unduh Rekap CSV
          </button>
          <button
            type="button"
            onClick={onOpenPrintRekap}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Cetak Rekap (TTD Guru &amp; Kepsek)
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="glass-panel rounded-2xl p-2 inline-flex flex-wrap gap-1.5" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'scanner'}
          onClick={() => setTab('scanner')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'scanner' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-700 hover:bg-white/75'
          }`}
        >
          <ScanLine className="h-4 w-4" />
          Pemindai QR Siswa
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'kartu-qr'}
          onClick={() => setTab('kartu-qr')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'kartu-qr' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-700 hover:bg-white/75'
          }`}
        >
          <QrCode className="h-4 w-4" />
          Kartu QR Siswa ({activeStudents.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'rekap'}
          onClick={() => setTab('rekap')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'rekap' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-700 hover:bg-white/75'
          }`}
        >
          <Table2 className="h-4 w-4" />
          Rekap Bulanan / Tahunan
        </button>
      </div>

      {/* TAB 1: QR SCANNER */}
      {tab === 'scanner' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Scanner Frame */}
          <div className="glass-panel rounded-2xl p-6 lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Pemindai QR Kehadiran</h2>
                <p className="text-xs text-slate-600">Rombel aktif: {classMeta.activeRombel}</p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="qr-scan-date" className="text-xs font-semibold text-slate-700">
                  Tanggal:
                </label>
                <input
                  id="qr-scan-date"
                  type="date"
                  value={scanDate}
                  onChange={(e) => setScanDate(e.target.value)}
                  className="glass-input rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                />
              </div>
            </div>

            {/* Camera viewport */}
            <div className="relative flex h-60 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-900/90 text-white">
              <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
              {cameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-40 w-40 rounded-2xl border-2 border-emerald-400 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]" />
                  </div>
                </>
              ) : (
                <div className="px-6 text-center space-y-2.5">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                    <QrCode className="h-6 w-6 text-emerald-300" />
                  </div>
                  <div className="text-sm font-semibold">Bingkai Pindai QRIS / Kartu Siswa</div>
                  <p className="text-xs text-slate-300 max-w-xs mx-auto">
                    Aktifkan kamera HP/laptop, pindai dari foto kartu QR, atau arahkan barcode scanner USB ke kolom di bawah.
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {!cameraActive ? (
                  <button
                    type="button"
                    disabled={cameraBusy}
                    onClick={() => void startCamera()}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
                  >
                    <Camera className="h-4 w-4" />
                    {cameraBusy ? 'Membuka Kamera...' : 'Aktifkan Kamera QR'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 whitespace-nowrap"
                    >
                      <CameraOff className="h-4 w-4" />
                      Matikan Kamera
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleFacing}
                      title="Ganti kamera depan / belakang"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {facingMode === 'environment' ? 'Kamera Depan' : 'Kamera Belakang'}
                    </button>
                  </>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleDecodeQrImageFile}
                  className="hidden"
                  aria-label="Unggah atau foto kartu QR siswa"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap"
                >
                  <ImageUp className="h-4 w-4 text-blue-700" />
                  Pindai Foto QR
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (manualCode.trim()) handleScanCode(manualCode);
                }}
                className="flex min-w-0 items-center gap-2"
              >
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Scan / ketik Kode QR atau NIS (cth: QR-2607001)"
                  className="glass-input min-w-0 flex-1 rounded-xl px-3 py-2 text-sm font-mono-num"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  Catat Hadir
                </button>
              </form>
            </div>

            {scanFeedback && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                  scanFeedback.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50/90 text-emerald-800'
                    : scanFeedback.type === 'error'
                      ? 'border-rose-200 bg-rose-50/90 text-rose-800'
                      : 'border-blue-200 bg-blue-50/90 text-blue-800'
                }`}
              >
                {scanFeedback.message}
              </div>
            )}
          </div>

          {/* Quick QR Scan & Live Status List */}
          <div className="glass-panel rounded-2xl p-6 lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Status Kehadiran Tanggal {scanDate}
                </h2>
                <p className="text-xs text-slate-600">
                  Klik &ldquo;Scan QR&rdquo; untuk simulasi pindai cepat atau ubah status S/I/A secara manual.
                </p>
              </div>
              <div className="text-right font-mono-num text-xs font-bold text-emerald-700">
                {activeStudents.filter((s) => currentDayEntry?.records[s.id] === 'H').length} /{' '}
                {activeStudents.length} Hadir
              </div>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {activeStudents.map((stu) => {
                const status = currentDayEntry?.records[stu.id];
                const scanTime = currentDayEntry?.scanLogs?.[stu.id];
                const qrVal = stu.qrCode || `QR-${stu.nis}`;
                return (
                  <div
                    key={stu.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-900/10 bg-white/75 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">{stu.name}</span>
                        {status === 'H' && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-600 font-mono-num">
                        {qrVal} · NIS {stu.nis}
                        {scanTime ? ` · Pindai ${scanTime} WIB` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleScanCode(qrVal)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Scan QR
                      </button>
                      {(['H', 'S', 'I', 'A'] as AttendanceStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onRecordQrScan(scanDate, stu.rombel, stu.id, st)}
                          className={`h-7 w-7 rounded-lg text-xs font-bold transition-colors ${
                            status === st
                              ? st === 'H'
                                ? 'bg-blue-700 text-white'
                                : st === 'S'
                                  ? 'bg-amber-600 text-white'
                                  : st === 'I'
                                    ? 'bg-sky-600 text-white'
                                    : 'bg-rose-600 text-white'
                              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KARTU QR SISWA */}
      {tab === 'kartu-qr' && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-700">
              Kartu QR resmi siap dicetak untuk kelas <strong className="text-slate-900">{classMeta.activeRombel}</strong>. Siswa cukup memindai kartu ini setiap masuk kelas.
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Halaman Kartu QR
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {activeStudents.map((stu) => {
              const qrCodeText = stu.qrCode || `QR-${stu.nis}`;
              return (
                <div
                  key={stu.id}
                  className="glass-panel rounded-2xl p-4 flex flex-col items-center text-center space-y-2.5"
                >
                  <div className="w-full border-b border-slate-900/10 pb-2">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-blue-700">
                      {state.profile.schoolName}
                    </div>
                    <div className="text-[11px] text-slate-600">Kartu Presensi QR Siswa</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                    {qrMap[stu.id] ? (
                      <img
                        src={qrMap[stu.id]}
                        alt={`QR ${stu.name}`}
                        className="h-36 w-36 object-contain"
                      />
                    ) : (
                      <div className="flex h-36 w-36 items-center justify-center text-xs text-slate-500">
                        Memuat QR...
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{stu.name}</div>
                    <div className="text-xs text-slate-600 font-mono-num">
                      NIS {stu.nis} · {stu.rombel}
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold font-mono-num text-blue-700">
                      {qrCodeText}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: REKAP ABSENSI FLEKSIBEL (BULANAN / SEMESTER / TAHUNAN / RENTANG) */}
      {tab === 'rekap' && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
              <div>
                <label htmlFor="rekap-mode" className="block text-xs font-semibold text-slate-700 mb-1">
                  Periode Rekap
                </label>
                <select
                  id="rekap-mode"
                  value={attendanceFilter.mode}
                  onChange={(e) =>
                    onUpdateAttendanceFilter({ mode: e.target.value as AttendancePeriodMode })
                  }
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm font-semibold"
                >
                  <option value="bulan">Per Bulan</option>
                  <option value="semester">Per Semester</option>
                  <option value="tahun">Per Tahun Penuh</option>
                  <option value="rentang">Rentang Tanggal Bebas</option>
                </select>
              </div>

              <div>
                <label htmlFor="rekap-rombel" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kelas / Rombel
                </label>
                <select
                  id="rekap-rombel"
                  value={rekapRombel}
                  onChange={(e) => setRekapRombel(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                >
                  {classMeta.rombels.map((r) => (
                    <option key={r} value={r}>
                      Kelas {r}
                    </option>
                  ))}
                  <option value="SEMUA">Semua Rombel</option>
                </select>
              </div>

              {attendanceFilter.mode === 'bulan' && (
                <div>
                  <label htmlFor="rekap-month" className="block text-xs font-semibold text-slate-700 mb-1">
                    Pilih Bulan
                  </label>
                  <input
                    id="rekap-month"
                    type="month"
                    value={attendanceFilter.month}
                    onChange={(e) => onUpdateAttendanceFilter({ month: e.target.value })}
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
                  />
                </div>
              )}

              {(attendanceFilter.mode === 'tahun' || attendanceFilter.mode === 'semester') && (
                <div>
                  <label htmlFor="rekap-year" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tahun
                  </label>
                  <input
                    id="rekap-year"
                    type="text"
                    value={attendanceFilter.year}
                    onChange={(e) => onUpdateAttendanceFilter({ year: e.target.value })}
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
                    placeholder="2026"
                  />
                </div>
              )}

              {attendanceFilter.mode === 'semester' && (
                <div>
                  <label htmlFor="rekap-sem" className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    id="rekap-sem"
                    value={attendanceFilter.semester}
                    onChange={(e) =>
                      onUpdateAttendanceFilter({ semester: e.target.value as 'Ganjil' | 'Genap' })
                    }
                    className="glass-input w-full rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="Ganjil">Ganjil (Jul – Des)</option>
                    <option value="Genap">Genap (Jan – Jun)</option>
                  </select>
                </div>
              )}

              {attendanceFilter.mode === 'rentang' && (
                <>
                  <div>
                    <label htmlFor="rekap-start" className="block text-xs font-semibold text-slate-700 mb-1">
                      Dari Tanggal
                    </label>
                    <input
                      id="rekap-start"
                      type="date"
                      value={attendanceFilter.startDate}
                      onChange={(e) => onUpdateAttendanceFilter({ startDate: e.target.value })}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label htmlFor="rekap-end" className="block text-xs font-semibold text-slate-700 mb-1">
                      Sampai Tanggal
                    </label>
                    <input
                      id="rekap-end"
                      type="date"
                      value={attendanceFilter.endDate}
                      onChange={(e) => onUpdateAttendanceFilter({ endDate: e.target.value })}
                      className="glass-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
                    />
                  </div>
                </>
              )}

              <div className="flex items-end">
                <div className="w-full rounded-xl border border-blue-200/80 bg-blue-50/75 px-3 py-2 text-xs">
                  <div className="font-semibold text-blue-800">{periodLabel}</div>
                  <div className="text-slate-700 font-mono-num">
                    {filteredEntries.length} pertemuan tercatat
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-900/10 bg-slate-900/[0.04] text-xs font-bold text-slate-800">
                  <tr>
                    <th className="px-3 py-3 text-center w-10">No</th>
                    <th className="px-3 py-3">NIS</th>
                    <th className="px-3 py-3">Nama Peserta Didik</th>
                    <th className="px-3 py-3 text-center">Rombel</th>
                    {filteredEntries.map((entry) => (
                      <th
                        key={`${entry.date}-${entry.rombel}`}
                        className="px-2 py-3 text-center font-mono-num text-[11px] whitespace-nowrap"
                      >
                        {entry.date.slice(5)}
                      </th>
                    ))}
                    <th className="px-2.5 py-3 text-center">H</th>
                    <th className="px-2.5 py-3 text-center">S</th>
                    <th className="px-2.5 py-3 text-center">I</th>
                    <th className="px-2.5 py-3 text-center">A</th>
                    <th className="px-3 py-3 text-center">Hadir %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/8">
                  {rekapStudents.map((stu, idx) => {
                    let h = 0;
                    let s = 0;
                    let i = 0;
                    let a = 0;
                    filteredEntries.forEach((entry) => {
                      const st = entry.records[stu.id];
                      if (st === 'H') h++;
                      else if (st === 'S') s++;
                      else if (st === 'I') i++;
                      else if (st === 'A') a++;
                    });
                    const total = h + s + i + a;
                    const pct = total > 0 ? Math.round((h / total) * 100) : 0;
                    return (
                      <tr key={stu.id} className="hover:bg-white/50">
                        <td className="px-3 py-2.5 text-center font-mono-num text-xs text-slate-600">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2.5 font-mono-num text-xs text-slate-700">{stu.nis}</td>
                        <td className="px-3 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                          {stu.name}
                        </td>
                        <td className="px-3 py-2.5 text-center text-xs text-slate-700">{stu.rombel}</td>
                        {filteredEntries.map((entry) => {
                          const st = entry.records[stu.id] ?? '-';
                          return (
                            <td
                              key={`${stu.id}-${entry.date}-${entry.rombel}`}
                              className={`px-2 py-2.5 text-center text-xs font-bold font-mono-num ${
                                st === 'H'
                                  ? 'text-emerald-700'
                                  : st === 'S'
                                    ? 'text-amber-700'
                                    : st === 'I'
                                      ? 'text-sky-700'
                                      : st === 'A'
                                        ? 'text-rose-700'
                                        : 'text-slate-400'
                              }`}
                            >
                              {st}
                            </td>
                          );
                        })}
                        <td className="px-2.5 py-2.5 text-center font-mono-num font-bold text-emerald-700">
                          {h}
                        </td>
                        <td className="px-2.5 py-2.5 text-center font-mono-num text-amber-700">{s}</td>
                        <td className="px-2.5 py-2.5 text-center font-mono-num text-sky-700">{i}</td>
                        <td className="px-2.5 py-2.5 text-center font-mono-num text-rose-700">{a}</td>
                        <td className="px-3 py-2.5 text-center font-mono-num font-bold text-slate-900">
                          {pct}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
