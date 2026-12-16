import { useState, type ChangeEvent } from 'react';
import { Check, Plus, Printer, Trash2, Upload } from 'lucide-react';
import type { AppState, ClassMeta, EmblemStyle, SchoolProfile, SignatoryMode } from '../../types/admin';
import { SUBJECT_PRESETS } from '../../data/presets';
import { createParallelRombels } from '../../utils/calculations';
import { OfficialKopSurat, OfficialSignatureBlock } from '../PrintDocumentSheet';
import { SchoolEmblemSvg } from '../SchoolEmblems';

interface ClassSetupViewProps {
  mode: 'data-kelas' | 'template-sekolah';
  state: AppState;
  onUpdateProfile: (patch: Partial<SchoolProfile>) => void;
  onUpdateClassMeta: (patch: Partial<ClassMeta>) => void;
  onSwitchPreset: (presetKey: string) => void;
  onAddParallelRombels: (letters: string[]) => void;
  onOpenPrint: () => void;
}

const PARALLEL_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function ClassSetupView({
  mode,
  state,
  onUpdateProfile,
  onUpdateClassMeta,
  onSwitchPreset,
  onAddParallelRombels,
  onOpenPrint,
}: ClassSetupViewProps) {
  const { profile, classMeta } = state;
  const [showRombelDrawer, setShowRombelDrawer] = useState(false);
  const [selectedLetters, setSelectedLetters] = useState<string[]>(['B', 'C']);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleImageUpload = (
    e: ChangeEvent<HTMLInputElement>,
    field:
      | 'leftLogoDataUrl'
      | 'rightLogoDataUrl'
      | 'teacherSignatureDataUrl'
      | 'principalSignatureDataUrl'
      | 'foundationSignatureDataUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateProfile({ [field]: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleLetter = (letter: string) => {
    setSelectedLetters((prev) =>
      prev.includes(letter) ? prev.filter((item) => item !== letter) : [...prev, letter]
    );
  };

  const applyParallelRombels = () => {
    if (selectedLetters.length === 0) return;
    onAddParallelRombels(selectedLetters);
    setShowRombelDrawer(false);
    setSavedNotice(`Rombel paralel berhasil ditambahkan untuk tingkat ${classMeta.gradeLevel}.`);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const previewRombels = createParallelRombels(classMeta.gradeLevel, classMeta.rombels, selectedLetters);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'data-kelas' ? 'Data Kelas Saya' : 'Template Administrasi & Kop Surat Sekolah'}
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            {mode === 'data-kelas'
              ? 'Isi sekali di sini — seluruh CP, TP, ATP, Prota, Promes, Modul Ajar, hingga Rapor otomatis menyesuaikan.'
              : 'Atur kop surat, logo sekolah/yayasan, serta tanda tangan pengesahan agar setiap hasil cetak rapi dan resmi.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPrint}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
        >
          <Printer className="h-4 w-4" />
          Pratinjau Cetak Kop &amp; TTD
        </button>
      </div>

      {savedNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {savedNotice}
        </div>
      )}

      {mode === 'data-kelas' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary Form */}
          <div className="glass-panel rounded-2xl p-6 lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 pb-3">
              <h2 className="text-base font-bold text-slate-900">Identitas Kelas &amp; Kurikulum</h2>
              <span className="text-xs font-medium text-blue-700">Tersimpan otomatis</span>
            </div>

            <div>
              <label htmlFor="preset-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Paket Kurikulum Merdeka Siap Pakai (CP, TP, Modul, Bank Soal)
              </label>
              <select
                id="preset-select"
                value={state.selectedPresetKey}
                onChange={(e) => onSwitchPreset(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium"
              >
                {SUBJECT_PRESETS.map((preset) => (
                  <option key={preset.key} value={preset.key}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="school-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Satuan Pendidikan (Nama Sekolah)
                </label>
                <input
                  id="school-name"
                  type="text"
                  value={profile.schoolName}
                  onChange={(e) => onUpdateProfile({ schoolName: e.target.value })}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  placeholder="Contoh: SMP Negeri 1 Nusantara"
                />
              </div>

              <div>
                <label htmlFor="subject-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mata Pelajaran
                </label>
                <input
                  id="subject-input"
                  type="text"
                  value={classMeta.subject}
                  onChange={(e) => onUpdateClassMeta({ subject: e.target.value })}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="phase-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Fase Kurikulum
                </label>
                <select
                  id="phase-input"
                  value={classMeta.phase}
                  onChange={(e) => onUpdateClassMeta({ phase: e.target.value })}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                >
                  {['Fase A (SD 1-2)', 'Fase B (SD 3-4)', 'Fase C (SD 5-6)', 'Fase D', 'Fase E (SMA 10)', 'Fase F (SMA 11-12)'].map(
                    (ph) => (
                      <option key={ph} value={ph}>
                        {ph}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="grade-level" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tingkat Kelas
                </label>
                <input
                  id="grade-level"
                  type="text"
                  value={classMeta.gradeLevel}
                  onChange={(e) => onUpdateClassMeta({ gradeLevel: e.target.value })}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  placeholder="VII / VIII / IX / X"
                />
              </div>

              <div>
                <label htmlFor="academic-year" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tahun Ajaran
                </label>
                <input
                  id="academic-year"
                  type="text"
                  value={classMeta.academicYear}
                  onChange={(e) => onUpdateClassMeta({ academicYear: e.target.value })}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                  placeholder="2026/2027"
                />
              </div>

              <div>
                <label htmlFor="semester-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Semester Aktif
                </label>
                <select
                  id="semester-select"
                  value={classMeta.semester}
                  onChange={(e) =>
                    onUpdateClassMeta({ semester: e.target.value as 'Ganjil' | 'Genap' })
                  }
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option value="Ganjil">Ganjil (Juli – Desember)</option>
                  <option value="Genap">Genap (Januari – Juni)</option>
                </select>
              </div>

              <div>
                <label htmlFor="kktp-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  KKTP / KKM Minimal
                </label>
                <input
                  id="kktp-input"
                  type="number"
                  min={50}
                  max={100}
                  value={classMeta.kktp}
                  onChange={(e) => onUpdateClassMeta({ kktp: Number(e.target.value) || 75 })}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                />
              </div>

              <div>
                <label htmlFor="teacher-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Guru Pengampu
                </label>
                <input
                  id="teacher-name"
                  type="text"
                  value={profile.teacherName}
                  onChange={(e) => onUpdateProfile({ teacherName: e.target.value })}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="teacher-nip" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  NIP / NUPTK Guru
                </label>
                <input
                  id="teacher-nip"
                  type="text"
                  value={profile.teacherNip}
                  onChange={(e) => onUpdateProfile({ teacherNip: e.target.value })}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="teacher-wa" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nomor WhatsApp Wali Kelas / Guru (untuk tombol WA di Portal Siswa)
                </label>
                <input
                  id="teacher-wa"
                  type="text"
                  value={profile.teacherWa}
                  onChange={(e) => onUpdateProfile({ teacherWa: e.target.value })}
                  placeholder="Contoh: 081234567890"
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                />
              </div>
            </div>
          </div>

          {/* Parallel Rombel Manager (exact 3-tap flow from video!) */}
          <div className="glass-panel rounded-2xl p-6 lg:col-span-5 space-y-5">
            <div className="border-b border-slate-900/10 pb-3">
              <h2 className="text-base font-bold text-slate-900">Rombel Paralel</h2>
              <p className="mt-1 text-xs text-slate-600">
                Mengajar beberapa kelas paralel? Tambah rombel dalam tiga ketukan tanpa mengetik ulang perangkat.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">Pilih Rombel Aktif</div>
              <div className="grid grid-cols-3 gap-2">
                {classMeta.rombels.map((rombel) => {
                  const isActive = classMeta.activeRombel === rombel;
                  return (
                    <button
                      key={rombel}
                      type="button"
                      onClick={() => onUpdateClassMeta({ activeRombel: rombel })}
                      className={`rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${
                        isActive
                          ? 'bg-blue-700 text-white shadow-sm'
                          : 'border border-slate-300/80 bg-white/80 text-slate-800 hover:bg-white'
                      }`}
                    >
                      {rombel}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowRombelDrawer((v) => !v)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-600/40 bg-blue-50/70 px-4 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-100/80 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Tambah rombel paralel
            </button>

            {showRombelDrawer && (
              <div className="rounded-xl border border-slate-300/80 bg-white/85 p-4 space-y-3.5">
                <div className="text-xs font-semibold text-slate-800">
                  Pilih huruf rombel paralel tingkat {classMeta.gradeLevel}:
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {PARALLEL_LETTERS.map((letter) => {
                    const fullName = `${classMeta.gradeLevel} ${letter}`;
                    const alreadyExists = classMeta.rombels.includes(fullName);
                    const isPicked = selectedLetters.includes(letter) || alreadyExists;
                    return (
                      <button
                        key={letter}
                        type="button"
                        disabled={alreadyExists}
                        onClick={() => toggleLetter(letter)}
                        className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                          alreadyExists
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            : isPicked
                              ? 'bg-blue-700 text-white'
                              : 'border border-slate-300 bg-white text-slate-800 hover:border-blue-500'
                        }`}
                      >
                        {fullName} {alreadyExists ? '✓' : ''}
                      </button>
                    );
                  })}
                </div>
                <div className="text-xs text-slate-600">
                  Hasil rombel: <strong className="text-slate-900">{previewRombels.join(', ')}</strong>
                </div>
                <button
                  type="button"
                  onClick={applyParallelRombels}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Check className="h-4 w-4" />
                  Simpan Rombel Terpilih
                </button>
              </div>
            )}

            <div className="border-t border-slate-900/10 pt-4 text-xs text-slate-600 space-y-1.5">
              <div className="font-semibold text-slate-800">Sinkronisasi Otomatis</div>
              <p>
                Setiap rombel paralel memiliki daftar siswa, presensi, jurnal mengajar, nilai, dan deskripsi rapor tersendiri sementara perangkat CP, TP, ATP, Prota, dan Promes dapat dipakai bersama.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Template Administrasi Kelas: Kop Surat, Logo & Tanda Tangan Kepala Sekolah / Yayasan */
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="glass-panel rounded-2xl p-6 xl:col-span-6 space-y-6">
            {/* Kop Surat Config */}
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-900/10 pb-2.5">
                1. Kop Surat &amp; Logo Resmi
              </h2>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="inst-line" className="block text-xs font-semibold text-slate-700 mb-1">
                    Baris Instansi / Nama Yayasan / Dinas Pendidikan
                  </label>
                  <input
                    id="inst-line"
                    type="text"
                    value={profile.institutionLine}
                    onChange={(e) => onUpdateProfile({ institutionLine: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="kop-school" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Sekolah (Baris Utama Kop)
                  </label>
                  <input
                    id="kop-school"
                    type="text"
                    value={profile.schoolName}
                    onChange={(e) => onUpdateProfile({ schoolName: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-semibold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="kop-address" className="block text-xs font-semibold text-slate-700 mb-1">
                    Alamat Lengkap Sekolah
                  </label>
                  <input
                    id="kop-address"
                    type="text"
                    value={profile.address}
                    onChange={(e) => onUpdateProfile({ address: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="kop-contact" className="block text-xs font-semibold text-slate-700 mb-1">
                    Telepon, Email &amp; Situs Web
                  </label>
                  <input
                    id="kop-contact"
                    type="text"
                    value={profile.contactLine}
                    onChange={(e) => onUpdateProfile({ contactLine: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="kop-npsn" className="block text-xs font-semibold text-slate-700 mb-1">
                    NPSN
                  </label>
                  <input
                    id="kop-npsn"
                    type="text"
                    value={profile.npsn}
                    onChange={(e) => onUpdateProfile({ npsn: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label htmlFor="kop-akred" className="block text-xs font-semibold text-slate-700 mb-1">
                    Akreditasi
                  </label>
                  <input
                    id="kop-akred"
                    type="text"
                    value={profile.accreditation}
                    onChange={(e) => onUpdateProfile({ accreditation: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Built-in Emblem + Custom Upload */}
              <div className="space-y-2.5 pt-1">
                <div className="text-xs font-semibold text-slate-700">Logo Kop Surat (Pilih Bawaan atau Unggah PNG/JPG)</div>
                <div className="flex flex-wrap items-center gap-3">
                  {(['nusantara', 'yayasan', 'pendidikan'] as EmblemStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => onUpdateProfile({ emblemStyle: style, leftLogoDataUrl: null })}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        !profile.leftLogoDataUrl && profile.emblemStyle === style
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-300 bg-white/80 text-slate-700 hover:bg-white'
                      }`}
                    >
                      <SchoolEmblemSvg style={style} size={26} />
                      <span className="capitalize">{style}</span>
                    </button>
                  ))}

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white">
                    <Upload className="h-3.5 w-3.5" />
                    Unggah Logo Sekolah
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'leftLogoDataUrl')}
                      className="sr-only"
                    />
                  </label>

                  {profile.leftLogoDataUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateProfile({ leftLogoDataUrl: null })}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus logo unggahan
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={profile.showRightLogo}
                      onChange={(e) => onUpdateProfile({ showRightLogo: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-blue-700"
                    />
                    Tampilkan logo kedua di sisi kanan (Logo Yayasan / Dinas)
                  </label>

                  {profile.showRightLogo && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white">
                      <Upload className="h-3.5 w-3.5" />
                      Unggah Logo Kanan
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, 'rightLogoDataUrl')}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>

            {/* Signatory Config */}
            <div className="space-y-4 pt-2">
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-900/10 pb-2.5">
                2. Pengesahan &amp; Tanda Tangan Kepala Sekolah / Yayasan
              </h2>

              <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih pejabat penandatangan">
                {(
                  [
                    { id: 'kepala-sekolah', label: 'Kepala Sekolah' },
                    { id: 'yayasan', label: 'Ketua Yayasan' },
                    { id: 'keduanya', label: 'Kepala Sekolah & Yayasan' },
                  ] as Array<{ id: SignatoryMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateProfile({ signatoryMode: opt.id })}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                      profile.signatoryMode === opt.id
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-300 bg-white/80 text-slate-800 hover:bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="sign-city" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kota Penandatanganan
                  </label>
                  <input
                    id="sign-city"
                    type="text"
                    value={profile.city}
                    onChange={(e) => onUpdateProfile({ city: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="sign-date" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Dokumen
                  </label>
                  <input
                    id="sign-date"
                    type="date"
                    value={profile.signDate}
                    onChange={(e) => onUpdateProfile({ signDate: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label htmlFor="principal-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Kepala Sekolah
                  </label>
                  <input
                    id="principal-name"
                    type="text"
                    value={profile.principalName}
                    onChange={(e) => onUpdateProfile({ principalName: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="principal-nip" className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP / NIY Kepala Sekolah
                  </label>
                  <input
                    id="principal-nip"
                    type="text"
                    value={profile.principalNip}
                    onChange={(e) => onUpdateProfile({ principalNip: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label htmlFor="foundation-head" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Ketua Yayasan
                  </label>
                  <input
                    id="foundation-head"
                    type="text"
                    value={profile.foundationHeadName}
                    onChange={(e) => onUpdateProfile({ foundationHeadName: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="foundation-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Yayasan
                  </label>
                  <input
                    id="foundation-name"
                    type="text"
                    value={profile.foundationName}
                    onChange={(e) => onUpdateProfile({ foundationName: e.target.value })}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Optional Digital Signature Image Uploads */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white">
                  <Upload className="h-3.5 w-3.5" />
                  TTD Kepala Sekolah (PNG)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'principalSignatureDataUrl')}
                    className="sr-only"
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white">
                  <Upload className="h-3.5 w-3.5" />
                  TTD Ketua Yayasan (PNG)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'foundationSignatureDataUrl')}
                    className="sr-only"
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white">
                  <Upload className="h-3.5 w-3.5" />
                  TTD Guru (PNG)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'teacherSignatureDataUrl')}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Live A4 Kop Surat & Signature Preview */}
          <div className="glass-panel rounded-2xl p-6 xl:col-span-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pratinjau Langsung Format Cetak Sekolah</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Kop surat, logo, dan blok pengesahan ini otomatis terpasang di seluruh dokumen cetak &amp; Word.
              </p>
            </div>

            <div className="a4-sheet rounded-xl p-6 md:p-8">
              <OfficialKopSurat state={state} />
              <div className="my-5 text-center">
                <div className="text-sm font-bold text-slate-900">
                  CONTOH TATA LETAK DOKUMEN ADMINISTRASI GURU
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {classMeta.subject} · Kelas {classMeta.activeRombel} · Semester {classMeta.semester} {classMeta.academicYear}
                </div>
              </div>
              <div className="rounded border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-600">
                Isi dokumen (ATP, Prota, Promes, Silabus, Modul Ajar, LKPD, Soal Ujian, Daftar Nilai, atau Rekap Rapor) dicetak rapi di area ini dengan tabel bergaris resmi dan tanpa terpotong antar halaman.
              </div>
              <OfficialSignatureBlock state={state} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
