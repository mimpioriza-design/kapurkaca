import { useState, type ChangeEvent } from 'react';
import {
  CheckSquare,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AppState, Student } from '../../types/admin';
import { calculateStudentFinalGrade } from '../../utils/calculations';
import { buildStudentCsvTemplate, parseStudentCsvImport } from '../../utils/schoolLogic';
import { downloadCsv } from '../../utils/wordExport';

interface StudentDatabaseViewProps {
  state: AppState;
  onUpdateStudents: (students: Student[]) => void;
  onOpenPrintDatabase: () => void;
}

export function StudentDatabaseView({
  state,
  onUpdateStudents,
  onOpenPrintDatabase,
}: StudentDatabaseViewProps) {
  const { students, classMeta, tps } = state;
  const activeSemesterNum = classMeta.semester === 'Ganjil' ? 1 : 2;
  const semesterTps = tps.filter((t) => t.semester === activeSemesterNum);

  const [search, setSearch] = useState('');
  const [rombelFilter, setRombelFilter] = useState<string>('SEMUA');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<Student>>({});

  // Bulk edit panel state
  const [showBulkEdit, setShowBulkEdit] = useState(false);
  const [bulkRombel, setBulkRombel] = useState('');
  const [bulkScoreDelta, setBulkScoreDelta] = useState(0);

  // Import CSV panel state
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [csvRawText, setCsvRawText] = useState('');
  const [importResult, setImportResult] = useState<ReturnType<typeof parseStudentCsvImport> | null>(
    null
  );
  const [notice, setNotice] = useState<string | null>(null);

  const visibleStudents = students.filter((s) => {
    if (rombelFilter !== 'SEMUA' && s.rombel !== rombelFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.nisn.toLowerCase().includes(q) ||
      s.nis.toLowerCase().includes(q) ||
      s.rombel.toLowerCase().includes(q) ||
      (s.qrCode ?? '').toLowerCase().includes(q)
    );
  });

  const allVisibleSelected =
    visibleStudents.length > 0 && visibleStudents.every((s) => selectedIds.includes(s.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleStudents.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...visibleStudents.map((s) => s.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    const targetSet = new Set(selectedIds);
    onUpdateStudents(students.filter((s) => !targetSet.has(s.id)));
    setSelectedIds([]);
    flashNotice(`${targetSet.size} data siswa terpilih telah dihapus.`);
  };

  const handleApplyBulkEdit = () => {
    if (selectedIds.length === 0) return;
    const targetSet = new Set(selectedIds);
    const updated = students.map((stu) => {
      if (!targetSet.has(stu.id)) return stu;
      const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
      return {
        ...stu,
        rombel: bulkRombel ? bulkRombel : stu.rombel,
        stsScore: bulkScoreDelta !== 0 ? clamp(stu.stsScore + bulkScoreDelta) : stu.stsScore,
        sasScore: bulkScoreDelta !== 0 ? clamp(stu.sasScore + bulkScoreDelta) : stu.sasScore,
      };
    });
    onUpdateStudents(updated);
    setShowBulkEdit(false);
    setBulkRombel('');
    setBulkScoreDelta(0);
    flashNotice(`${selectedIds.length} data siswa berhasil diperbarui secara massal.`);
  };

  const handleDownloadSelectedCsv = (onlySelected: boolean) => {
    const targetList =
      onlySelected && selectedIds.length > 0
        ? students.filter((s) => selectedIds.includes(s.id))
        : visibleStudents;
    const header = [
      'NISN',
      'NIS',
      'Nama',
      'L/P',
      'Rombel',
      'No_WA_Ortu',
      'Kode_QR',
      'STS',
      'SAS',
      'Nilai Akhir',
      'Predikat',
    ];
    const rows = targetList.map((s) => {
      const grade = calculateStudentFinalGrade(s, semesterTps, classMeta.kktp);
      return [
        s.nisn,
        s.nis,
        s.name,
        s.gender,
        s.rombel,
        s.parentWa ?? '',
        s.qrCode ?? `QR-${s.nis}`,
        s.stsScore,
        s.sasScore,
        grade.finalScore,
        grade.predicate,
      ];
    });
    downloadCsv(
      onlySelected ? `database_siswa_terpilih_${state.profile.schoolName}` : `database_siswa_${state.profile.schoolName}`,
      [header, ...rows]
    );
    flashNotice(`${targetList.length} data siswa berhasil diunduh ke CSV.`);
  };

  const handleDownloadTemplate = () => {
    const csvContent = buildStudentCsvTemplate(classMeta.activeRombel);
    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template_impor_siswa_${classMeta.activeRombel.replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    flashNotice('Format template CSV resmi berhasil diunduh.');
  };

  const handleCsvFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setCsvRawText(text);
      setImportResult(parseStudentCsvImport(text, classMeta.activeRombel, tps));
    };
    reader.readAsText(file);
  };

  const handleValidateCsvText = (text: string) => {
    setCsvRawText(text);
    if (!text.trim()) {
      setImportResult(null);
      return;
    }
    setImportResult(parseStudentCsvImport(text, classMeta.activeRombel, tps));
  };

  const handleConfirmImport = () => {
    if (!importResult || importResult.validStudents.length === 0) return;
    const existingNis = new Set(students.map((s) => s.nis));
    const uniqueNew = importResult.validStudents.filter((s) => !existingNis.has(s.nis));
    onUpdateStudents([...students, ...uniqueNew]);
    setShowImportPanel(false);
    setCsvRawText('');
    setImportResult(null);
    flashNotice(
      `${uniqueNew.length} siswa baru berhasil diimpor ke database (${importResult.validStudents.length - uniqueNew.length} duplikat NIS dilewati).`
    );
  };

  const handleAddSingleStudent = () => {
    const num = students.length + 1;
    const nis = `2607${String(200 + num)}`;
    const nisn = `009${nis}`.slice(0, 10);
    const tpScores: Record<string, number> = {};
    tps.forEach((tp) => {
      tpScores[tp.id] = 80;
    });
    const newStu: Student = {
      id: `stu-${Date.now()}`,
      nis,
      nisn,
      name: `Siswa Baru ${num}`,
      gender: 'L',
      rombel: rombelFilter === 'SEMUA' ? classMeta.activeRombel : rombelFilter,
      qrCode: `QR-${nis}`,
      parentWa: '081200000000',
      tpScores,
      stsScore: 80,
      sasScore: 80,
    };
    onUpdateStudents([newStu, ...students]);
    setEditingId(newStu.id);
    setEditDraft(newStu);
  };

  const startInlineEdit = (stu: Student) => {
    setEditingId(stu.id);
    setEditDraft({ ...stu });
  };

  const saveInlineEdit = () => {
    if (!editingId) return;
    onUpdateStudents(
      students.map((s) =>
        s.id === editingId
          ? {
              ...s,
              nisn: editDraft.nisn ?? s.nisn,
              nis: editDraft.nis ?? s.nis,
              name: editDraft.name ?? s.name,
              gender: (editDraft.gender as 'L' | 'P') ?? s.gender,
              rombel: editDraft.rombel ?? s.rombel,
              parentWa: editDraft.parentWa ?? s.parentWa,
              qrCode: editDraft.qrCode ?? s.qrCode,
              stsScore: Number(editDraft.stsScore ?? s.stsScore),
              sasScore: Number(editDraft.sasScore ?? s.sasScore),
            }
          : s
      )
    );
    setEditingId(null);
    setEditDraft({});
    flashNotice('Perubahan data siswa berhasil disimpan.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Database Siswa &amp; Nilai (Checkbox &amp; Impor CSV)
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Centang baris siswa untuk edit massal, hapus, atau unduh. Gunakan format template CSV resmi agar impor data langsung selaras dengan sistem.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowImportPanel((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-600/40 bg-blue-50/85 px-4 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-100/80 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            Impor Data Siswa (CSV)
          </button>
          <button
            type="button"
            onClick={handleAddSingleStudent}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/85 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-white whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Tambah Siswa
          </button>
          <button
            type="button"
            onClick={onOpenPrintDatabase}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Cetak Database A4
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* CSV IMPORT DRAWER */}
      {showImportPanel && (
        <div className="glass-panel rounded-2xl p-6 space-y-4 border-blue-400/50">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/10 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Impor Data Siswa Selaras Format Sistem
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Kolom resmi: <code className="font-mono-num text-blue-800">NISN, NIS, Nama, L/P, Rombel, No_WA_Ortu, Kode_QR</code>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Unduh Format Template Resmi (.csv)
              </button>
              <button
                type="button"
                onClick={() => setShowImportPanel(false)}
                aria-label="Tutup panel impor"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white/70 p-5 text-center hover:border-blue-500 transition-colors">
                <Upload className="h-6 w-6 text-blue-700 mb-1.5" />
                <span className="text-sm font-semibold text-slate-800">
                  Pilih file CSV dari komputer (.csv)
                </span>
                <span className="text-xs text-slate-500 mt-0.5">
                  Atau tempel (paste) isi CSV pada kotak di bawah ini
                </span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleCsvFileUpload}
                  className="sr-only"
                />
              </label>

              <textarea
                rows={5}
                value={csvRawText}
                onChange={(e) => handleValidateCsvText(e.target.value)}
                placeholder={buildStudentCsvTemplate(classMeta.activeRombel)}
                className="glass-input w-full rounded-xl p-3 text-xs font-mono-num"
              />
            </div>

            <div className="rounded-xl border border-slate-900/10 bg-white/75 p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-xs font-bold text-slate-900 mb-2">Pratinjau Validasi Impor</div>
                {!importResult ? (
                  <p className="text-xs text-slate-600">
                    Unggah file CSV atau klik &ldquo;Muat Contoh Template&rdquo; untuk memeriksa keselarasan kolom sebelum disimpan.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-emerald-700">
                      Siap diimpor: {importResult.validStudents.length} siswa valid
                    </div>
                    {importResult.errors.length > 0 && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800 space-y-1">
                        {importResult.errors.map((err, i) => (
                          <div key={i}>{err}</div>
                        ))}
                      </div>
                    )}
                    {importResult.validStudents.length > 0 && (
                      <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-100 text-slate-700">
                            <tr>
                              <th className="px-2 py-1 text-left">NIS</th>
                              <th className="px-2 py-1 text-left">Nama</th>
                              <th className="px-2 py-1 text-center">Rombel</th>
                              <th className="px-2 py-1 text-left">Kode QR</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {importResult.validStudents.map((s) => (
                              <tr key={s.id}>
                                <td className="px-2 py-1 font-mono-num">{s.nis}</td>
                                <td className="px-2 py-1 font-medium">{s.name}</td>
                                <td className="px-2 py-1 text-center">{s.rombel}</td>
                                <td className="px-2 py-1 font-mono-num">{s.qrCode}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleValidateCsvText(buildStudentCsvTemplate(classMeta.activeRombel))}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Muat Contoh Template
                </button>
                <button
                  type="button"
                  disabled={!importResult || importResult.validStudents.length === 0}
                  onClick={handleConfirmImport}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-45 whitespace-nowrap"
                >
                  <CheckSquare className="h-4 w-4" />
                  Konfirmasi Impor ({importResult?.validStudents.length ?? 0})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FILTER & SEARCH BAR */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari NIS, nama siswa, rombel, atau kode QR..."
              className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <select
            value={rombelFilter}
            onChange={(e) => setRombelFilter(e.target.value)}
            aria-label="Filter rombel"
            className="glass-input rounded-xl px-3 py-2 text-sm font-medium"
          >
            <option value="SEMUA">Semua Rombel ({students.length})</option>
            {classMeta.rombels.map((r) => (
              <option key={r} value={r}>
                Kelas {r} ({students.filter((s) => s.rombel === r).length})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => handleDownloadSelectedCsv(false)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/85 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          Unduh Semua CSV
        </button>
      </div>

      {/* CONTEXTUAL BULK ACTION BAR */}
      {selectedIds.length > 0 && (
        <div className="rounded-2xl border border-blue-300 bg-blue-50/95 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="text-sm font-bold text-blue-900">
            {selectedIds.length} siswa dipilih dengan checkbox
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBulkEdit((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Massal
            </button>
            <button
              type="button"
              onClick={() => handleDownloadSelectedCsv(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Terpilih (.csv)
            </button>
            <button
              type="button"
              onClick={handleDeleteSelected}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Terpilih
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* BULK EDIT INLINE DRAWER */}
      {showBulkEdit && selectedIds.length > 0 && (
        <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-end gap-4 border-blue-300">
          <div>
            <label htmlFor="bulk-rombel" className="block text-xs font-semibold text-slate-700 mb-1">
              Pindahkan Rombel (opsional)
            </label>
            <select
              id="bulk-rombel"
              value={bulkRombel}
              onChange={(e) => setBulkRombel(e.target.value)}
              className="glass-input rounded-xl px-3 py-2 text-sm"
            >
              <option value="">-- Tidak Diubah --</option>
              {classMeta.rombels.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bulk-delta" className="block text-xs font-semibold text-slate-700 mb-1">
              Penyesuaian Skor STS &amp; SAS (+/-)
            </label>
            <input
              id="bulk-delta"
              type="number"
              value={bulkScoreDelta}
              onChange={(e) => setBulkScoreDelta(Number(e.target.value) || 0)}
              className="glass-input w-36 rounded-xl px-3 py-2 text-sm font-mono-num"
              placeholder="0"
            />
          </div>

          <button
            type="button"
            onClick={handleApplyBulkEdit}
            className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            Terapkan ke {selectedIds.length} Siswa
          </button>
        </div>
      )}

      {/* STUDENT & GRADE CHECKBOX DATABASE TABLE */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-900/10 bg-slate-900/[0.04] text-xs font-bold text-slate-800">
              <tr>
                <th className="px-3 py-3 text-center w-10">
                  <input
                    type="checkbox"
                    aria-label="Pilih semua siswa"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-slate-400 text-blue-700"
                  />
                </th>
                <th className="px-3 py-3">NISN / NIS</th>
                <th className="px-3 py-3">Nama Peserta Didik</th>
                <th className="px-2.5 py-3 text-center">L/P</th>
                <th className="px-3 py-3 text-center">Rombel</th>
                <th className="px-3 py-3">Kode QR</th>
                <th className="px-3 py-3">No. WA Ortu</th>
                <th className="px-2.5 py-3 text-center">STS</th>
                <th className="px-2.5 py-3 text-center">SAS</th>
                <th className="px-2.5 py-3 text-center">Akhir</th>
                <th className="px-3 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/8">
              {visibleStudents.map((stu) => {
                const isSelected = selectedIds.includes(stu.id);
                const isEditing = editingId === stu.id;
                const grade = calculateStudentFinalGrade(stu, semesterTps, classMeta.kktp);

                return (
                  <tr
                    key={stu.id}
                    className={isSelected ? 'bg-blue-50/75' : 'hover:bg-white/50'}
                  >
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        aria-label={`Pilih ${stu.name}`}
                        checked={isSelected}
                        onChange={() => toggleRow(stu.id)}
                        className="h-4 w-4 rounded border-slate-400 text-blue-700"
                      />
                    </td>
                    <td className="px-3 py-2.5 font-mono-num text-xs">
                      {isEditing ? (
                        <div className="space-y-1">
                          <input
                            type="text"
                            value={editDraft.nisn ?? ''}
                            onChange={(e) => setEditDraft((d) => ({ ...d, nisn: e.target.value }))}
                            placeholder="NISN"
                            className="glass-input w-28 rounded px-2 py-1 text-xs"
                          />
                          <input
                            type="text"
                            value={editDraft.nis ?? ''}
                            onChange={(e) => setEditDraft((d) => ({ ...d, nis: e.target.value }))}
                            placeholder="NIS"
                            className="glass-input w-28 rounded px-2 py-1 text-xs"
                          />
                        </div>
                      ) : (
                        <div>
                          <div className="font-semibold text-slate-900">{stu.nisn}</div>
                          <div className="text-[11px] text-slate-500">NIS {stu.nis}</div>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.name ?? ''}
                          onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                          className="glass-input w-44 rounded px-2 py-1 text-xs"
                        />
                      ) : (
                        stu.name
                      )}
                    </td>
                    <td className="px-2.5 py-2.5 text-center text-xs">
                      {isEditing ? (
                        <select
                          value={editDraft.gender ?? 'L'}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, gender: e.target.value as 'L' | 'P' }))
                          }
                          className="glass-input rounded px-1.5 py-1 text-xs"
                        >
                          <option value="L">L</option>
                          <option value="P">P</option>
                        </select>
                      ) : (
                        stu.gender
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs font-medium">
                      {isEditing ? (
                        <select
                          value={editDraft.rombel ?? stu.rombel}
                          onChange={(e) => setEditDraft((d) => ({ ...d, rombel: e.target.value }))}
                          className="glass-input rounded px-2 py-1 text-xs"
                        >
                          {classMeta.rombels.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        stu.rombel
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono-num text-xs text-blue-700">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.qrCode ?? ''}
                          onChange={(e) => setEditDraft((d) => ({ ...d, qrCode: e.target.value }))}
                          className="glass-input w-28 rounded px-2 py-1 text-xs"
                        />
                      ) : (
                        stu.qrCode || `QR-${stu.nis}`
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono-num text-xs text-slate-600">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.parentWa ?? ''}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, parentWa: e.target.value }))
                          }
                          className="glass-input w-28 rounded px-2 py-1 text-xs"
                        />
                      ) : (
                        stu.parentWa || '-'
                      )}
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-mono-num text-xs">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={editDraft.stsScore ?? 0}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, stsScore: Number(e.target.value) || 0 }))
                          }
                          className="glass-input w-14 rounded px-1.5 py-1 text-xs text-center"
                        />
                      ) : (
                        stu.stsScore
                      )}
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-mono-num text-xs">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={editDraft.sasScore ?? 0}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, sasScore: Number(e.target.value) || 0 }))
                          }
                          className="glass-input w-14 rounded px-1.5 py-1 text-xs text-center"
                        />
                      ) : (
                        stu.sasScore
                      )}
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-mono-num text-xs font-bold text-slate-900">
                      {grade.finalScore} ({grade.predicate})
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={saveInlineEdit}
                            className="rounded-lg bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-800"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startInlineEdit(stu)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {visibleStudents.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-sm text-slate-600">
                    Tidak ada data siswa yang cocok dengan filter pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
