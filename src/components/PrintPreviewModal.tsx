import { useEffect, useRef, useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import type { AppState, AttendanceRollupFilter, ExamBundleTab, ModuleId, SignatoryMode } from '../types/admin';
import { exportElementToWordDoc } from '../utils/wordExport';
import { PrintDocumentSheet } from './PrintDocumentSheet';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: AppState;
  docId: ModuleId;
  selectedTpId?: string;
  examTab?: ExamBundleTab;
  examFilter?: 'sumatif' | 'sts' | 'sas' | 'all-semester';
  attendanceFilter?: AttendanceRollupFilter;
  onUpdateSignatoryMode: (mode: SignatoryMode) => void;
}

export function PrintPreviewModal({
  isOpen,
  onClose,
  state,
  docId,
  selectedTpId,
  examTab,
  examFilter,
  attendanceFilter,
  onUpdateSignatoryMode,
}: PrintPreviewModalProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const defaultLandscape =
    docId === 'promes' ||
    docId === 'daftar-nilai' ||
    docId === 'rekap-rapor' ||
    docId === 'presensi' ||
    docId === 'rekap-absensi' ||
    docId === 'database-siswa';
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(
    defaultLandscape ? 'landscape' : 'portrait'
  );
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  useEffect(() => {
    setOrientation(defaultLandscape ? 'landscape' : 'portrait');
  }, [docId, defaultLandscape]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePrint = () => {
    const styleId = 'dynamic-page-orientation';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: A4 ${orientation}; margin: 12mm 14mm; } }`;
    window.print();
  };

  const handleDownloadWord = () => {
    const filename = `${docId}_${state.classMeta.subject}_${state.classMeta.activeRombel}_${state.classMeta.academicYear}`;
    const ok = exportElementToWordDoc(sheetRef.current, filename, orientation);
    if (ok) {
      setExportMessage('Berkas Word (.doc) berhasil diunduh.');
      setTimeout(() => setExportMessage(null), 3000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Cetak Dokumen Resmi A4"
      className="fixed inset-0 z-50 flex flex-col bg-slate-900/45 backdrop-blur-md print-only-container"
    >
      {/* Top Toolbar (hidden on print) */}
      <div className="no-print glass-topbar flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-base font-bold text-slate-900 whitespace-nowrap">
            Pratinjau Cetak Resmi A4
          </h2>

          {/* Orientation Segmented Control */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/75 p-1" role="group" aria-label="Orientasi kertas">
            <button
              type="button"
              onClick={() => setOrientation('portrait')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                orientation === 'portrait'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Potret (A4)
            </button>
            <button
              type="button"
              onClick={() => setOrientation('landscape')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                orientation === 'landscape'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lanskap (A4)
            </button>
          </div>

          {/* Quick Signatory Switcher */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/75 p-1" role="group" aria-label="Penandatangan pengesahan">
            {(
              [
                { id: 'kepala-sekolah', label: 'TTD Kepala Sekolah' },
                { id: 'yayasan', label: 'TTD Yayasan' },
                { id: 'keduanya', label: 'Keduanya' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSignatoryMode(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  state.profile.signatoryMode === opt.id
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {exportMessage && (
            <span className="text-xs font-medium text-emerald-700">{exportMessage}</span>
          )}
          <button
            type="button"
            onClick={handleDownloadWord}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white/90 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-white transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Unduh Word (.doc)
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Cetak / Simpan PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau cetak"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white/85 text-slate-700 hover:bg-white hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable A4 Preview Canvas */}
      <div className="flex-1 overflow-y-auto p-6 md:p-10 print-only-container">
        <div ref={sheetRef}>
          <PrintDocumentSheet
            state={state}
            docId={docId}
            selectedTpId={selectedTpId}
            examTab={examTab}
            examFilter={examFilter}
            attendanceFilter={attendanceFilter}
            orientation={orientation}
          />
        </div>
      </div>
    </div>
  );
}
