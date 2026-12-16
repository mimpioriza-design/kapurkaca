import type { AppState, AttendanceRollupFilter, ExamBundleTab, ModuleId } from '../types/admin';
import {
  calculateAttendanceSummary,
  calculateStudentFinalGrade,
  formatIndonesianDate,
  generateRaporDescription,
} from '../utils/calculations';
import { buildAttendancePeriodLabel, filterAttendanceByPeriod } from '../utils/schoolLogic';
import { getEmblemDataUrl } from './SchoolEmblems';

export interface PrintSheetProps {
  state: AppState;
  docId: ModuleId;
  selectedTpId?: string;
  examTab?: ExamBundleTab;
  examFilter?: 'sumatif' | 'sts' | 'sas' | 'all-semester';
  attendanceFilter?: AttendanceRollupFilter;
  orientation?: 'portrait' | 'landscape';
}

const DOC_TITLES: Record<ModuleId, string> = {
  beranda: 'RINGKASAN ADMINISTRASI GURU SATU SEMESTER',
  'manajemen-sekolah': 'DAFTAR AKUN & HAK AKSES PENGGUNA SEKOLAH',
  'dashboard-kepsek': 'LAPORAN RINGKAS KEPALA SEKOLAH',
  'data-kelas': 'IDENTITAS SATUAN PENDIDIKAN & DATA KELAS',
  'cp-tp': 'CAPAIAN PEMBELAJARAN (CP) DAN TUJUAN PEMBELAJARAN (TP)',
  atp: 'ALUR TUJUAN PEMBELAJARAN (ATP)',
  prota: 'PROGRAM TAHUNAN (PROTA)',
  promes: 'PROGRAM SEMESTER (PROMES)',
  silabus: 'SILABUS PEMBELAJARAN',
  'modul-ajar': 'MODUL AJAR / RENCANA PELAKSANAAN PEMBELAJARAN (RPP)',
  lkpd: 'LEMBAR KERJA PESERTA DIDIK (LKPD)',
  'soal-harian': 'BANK SOAL HARIAN DAN KUIS',
  'asesmen-sumatif': 'PERANGKAT ASESMEN SUMATIF',
  'soal-sts-sas': 'PERANGKAT UJIAN TENGAH & AKHIR SEMESTER (STS / SAS)',
  'cbt-ujian': 'REKAP HASIL UJIAN BERBASIS KOMPUTER (CBT)',
  'pr-tugas': 'REKAP TUGAS DAN PEKERJAAN RUMAH (PR) SISWA',
  'database-siswa': 'DATABASE PESERTA DIDIK DAN CAPAIAN NILAI',
  'daftar-nilai': 'DAFTAR NILAI PESERTA DIDIK',
  presensi: 'DAFTAR PRESENSI KEHADIRAN PESERTA DIDIK',
  'rekap-absensi': 'REKAPITULASI KEHADIRAN PESERTA DIDIK',
  jurnal: 'JURNAL MENGAJAR HARIAN GURU',
  'deskripsi-rapor': 'DESKRIPSI CAPAIAN KOMPETENSI RAPOR',
  'rekap-rapor': 'REKAPITULASI NILAI RAPOR SEMESTER',
  supervisi: 'PAKET LENGKAP ADMINISTRASI SIAP SUPERVISI',
  'template-sekolah': 'CONTOH FORMAT KOP SURAT & PENGESAHAN SEKOLAH',
  'portal-siswa': 'LAPORAN HASIL BELAJAR PESERTA DIDIK',
  'direktori-pesan': 'DIREKTORI PESAN SISWA DAN WALI KELAS',
};

export function OfficialKopSurat({ state }: { state: AppState }) {
  const { profile } = state;
  const leftLogoSrc = profile.leftLogoDataUrl || getEmblemDataUrl(profile.emblemStyle);
  const rightLogoSrc = profile.rightLogoDataUrl || getEmblemDataUrl('yayasan');

  return (
    <header className="print-avoid-break">
      <table style={{ width: '100%', borderCollapse: 'collapse', border: 'none' }}>
        <tbody>
          <tr>
            <td style={{ width: '74px', verticalAlign: 'middle', textAlign: 'left', border: 'none', padding: 0 }}>
              <img
                src={leftLogoSrc}
                alt={`Logo ${profile.schoolName}`}
                referrerPolicy="no-referrer"
                style={{ width: '64px', height: '64px', objectFit: 'contain' }}
              />
            </td>
            <td
              style={{
                verticalAlign: 'middle',
                textAlign: 'center',
                border: 'none',
                padding: '0 8px',
              }}
              className={profile.useFormalSerifKop ? 'font-formal' : ''}
            >
              <div
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: '#1e293b',
                }}
              >
                {profile.institutionLine}
              </div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  textTransform: 'uppercase',
                  color: '#0f172a',
                  marginTop: '2px',
                }}
              >
                {profile.schoolName}
              </div>
              <div style={{ fontSize: '10.5px', color: '#334155', marginTop: '3px' }}>
                {profile.address}
              </div>
              <div style={{ fontSize: '10px', color: '#475569', marginTop: '1px' }}>
                {profile.contactLine}
                {profile.npsn ? ` · NPSN: ${profile.npsn}` : ''}
                {profile.accreditation ? ` · ${profile.accreditation}` : ''}
              </div>
            </td>
            <td
              style={{
                width: profile.showRightLogo ? '74px' : '16px',
                verticalAlign: 'middle',
                textAlign: 'right',
                border: 'none',
                padding: 0,
              }}
            >
              {profile.showRightLogo ? (
                <img
                  src={rightLogoSrc}
                  alt="Logo Yayasan"
                  referrerPolicy="no-referrer"
                  style={{ width: '64px', height: '64px', objectFit: 'contain', marginLeft: 'auto' }}
                />
              ) : null}
            </td>
          </tr>
        </tbody>
      </table>
      <div className="kop-double-rule" />
    </header>
  );
}

export function OfficialSignatureBlock({ state }: { state: AppState }) {
  const { profile } = state;
  const formattedDate = formatIndonesianDate(profile.signDate);

  const renderSignatureBox = (dataUrl: string | null, altText: string) => (
    <div
      style={{
        height: '62px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '4px 0',
      }}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={altText}
          referrerPolicy="no-referrer"
          style={{ maxHeight: '58px', maxWidth: '150px', objectFit: 'contain' }}
        />
      ) : (
        <div aria-hidden="true" style={{ height: '58px', width: '100%' }} />
      )}
    </div>
  );

  return (
    <section className="print-avoid-break" style={{ marginTop: '28px', fontSize: '12px', color: '#0f172a' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', border: 'none' }}>
        <tbody>
          <tr>
            {/* Left Signatory: Kepala Sekolah or Ketua Yayasan */}
            <td style={{ width: '48%', verticalAlign: 'top', textAlign: 'center', border: 'none', padding: '4px 12px' }}>
              <div>Mengetahui,</div>
              {profile.signatoryMode === 'yayasan' ? (
                <>
                  <div style={{ fontWeight: 600 }}>
                    {profile.foundationHeadTitle} {profile.foundationName}
                  </div>
                  {renderSignatureBox(profile.foundationSignatureDataUrl, 'Tanda Tangan Ketua Yayasan')}
                  <div style={{ fontWeight: 700, textDecoration: 'underline' }}>{profile.foundationHeadName}</div>
                  <div style={{ fontSize: '11px', color: '#334155' }}>Pengurus Yayasan</div>
                </>
              ) : (
                <>
                  <div style={{ fontWeight: 600 }}>{profile.principalTitle}</div>
                  {renderSignatureBox(profile.principalSignatureDataUrl, 'Tanda Tangan Kepala Sekolah')}
                  <div style={{ fontWeight: 700, textDecoration: 'underline' }}>{profile.principalName}</div>
                  <div style={{ fontSize: '11px', color: '#334155' }}>
                    {profile.principalNip ? `NIP. ${profile.principalNip}` : 'NIY. -'}
                  </div>
                </>
              )}
            </td>

            <td style={{ width: '4%', border: 'none' }} />

            {/* Right Signatory: Guru Mata Pelajaran */}
            <td style={{ width: '48%', verticalAlign: 'top', textAlign: 'center', border: 'none', padding: '4px 12px' }}>
              <div>
                {profile.city}, {formattedDate}
              </div>
              <div style={{ fontWeight: 600 }}>{profile.teacherTitle}</div>
              {renderSignatureBox(profile.teacherSignatureDataUrl, 'Tanda Tangan Guru')}
              <div style={{ fontWeight: 700, textDecoration: 'underline' }}>{profile.teacherName}</div>
              <div style={{ fontSize: '11px', color: '#334155' }}>
                {profile.teacherNip ? `NIP. ${profile.teacherNip}` : 'NUPTK. -'}
              </div>
            </td>
          </tr>

          {profile.signatoryMode === 'keduanya' && (
            <tr>
              <td colSpan={3} style={{ textAlign: 'center', border: 'none', paddingTop: '20px' }}>
                <div>Menyetujui,</div>
                <div style={{ fontWeight: 600 }}>
                  {profile.foundationHeadTitle} · {profile.foundationName}
                </div>
                {renderSignatureBox(profile.foundationSignatureDataUrl, 'Tanda Tangan Ketua Yayasan')}
                <div style={{ fontWeight: 700, textDecoration: 'underline' }}>{profile.foundationHeadName}</div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

function MetadataBanner({ state, title, subtitle }: { state: AppState; title: string; subtitle?: string }) {
  const { profile, classMeta } = state;
  return (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ textAlign: 'center', marginBottom: '12px' }}>
        <h2 style={{ fontSize: '14.5px', fontWeight: 700, letterSpacing: '0.02em', margin: 0, color: '#0f172a' }}>
          {title}
        </h2>
        {subtitle && (
          <div style={{ fontSize: '11.5px', color: '#334155', marginTop: '2px' }}>{subtitle}</div>
        )}
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', marginBottom: '10px' }}>
        <tbody>
          <tr>
            <td style={{ width: '18%', padding: '2px 4px', border: 'none', fontWeight: 600 }}>Satuan Pendidikan</td>
            <td style={{ width: '32%', padding: '2px 4px', border: 'none' }}>: {profile.schoolName}</td>
            <td style={{ width: '18%', padding: '2px 4px', border: 'none', fontWeight: 600 }}>Kelas / Rombel</td>
            <td style={{ width: '32%', padding: '2px 4px', border: 'none' }}>
              : {classMeta.activeRombel} ({classMeta.phase})
            </td>
          </tr>
          <tr>
            <td style={{ padding: '2px 4px', border: 'none', fontWeight: 600 }}>Mata Pelajaran</td>
            <td style={{ padding: '2px 4px', border: 'none' }}>: {classMeta.subject}</td>
            <td style={{ padding: '2px 4px', border: 'none', fontWeight: 600 }}>Semester / Tahun</td>
            <td style={{ padding: '2px 4px', border: 'none' }}>
              : {classMeta.semester} / {classMeta.academicYear}
            </td>
          </tr>
          <tr>
            <td style={{ padding: '2px 4px', border: 'none', fontWeight: 600 }}>Guru Pengampu</td>
            <td style={{ padding: '2px 4px', border: 'none' }}>: {profile.teacherName}</td>
            <td style={{ padding: '2px 4px', border: 'none', fontWeight: 600 }}>KKTP / Alokasi</td>
            <td style={{ padding: '2px 4px', border: 'none' }}>
              : {classMeta.kktp} ({classMeta.jpPerWeek} JP/minggu)
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function DocumentBody({
  state,
  docId,
  selectedTpId,
  examTab = 'kisi-kisi',
  examFilter = 'sumatif',
  attendanceFilter,
}: PrintSheetProps) {
  const { classMeta, tps, students, journals, attendance, questions } = state;
  const activeStudents = students.filter((s) => s.rombel === classMeta.activeRombel);
  const activeSemesterNum = classMeta.semester === 'Ganjil' ? 1 : 2;
  const semesterTps = tps.filter((t) => t.semester === activeSemesterNum);
  const chosenTp = tps.find((t) => t.id === selectedTpId) ?? semesterTps[0] ?? tps[0];

  if (docId === 'cp-tp') {
    return (
      <div>
        <div style={{ marginBottom: '12px', fontSize: '12px' }}>
          <div style={{ fontWeight: 700, marginBottom: '4px' }}>A. Capaian Pembelajaran ({classMeta.phase})</div>
          <div
            style={{
              border: '1px solid #1e293b',
              padding: '8px 10px',
              background: '#f8fafc',
              textAlign: 'justify',
            }}
          >
            {state.cpText}
          </div>
        </div>
        <div style={{ fontWeight: 700, fontSize: '12px', marginBottom: '6px' }}>
          B. Daftar Tujuan Pembelajaran (TP)
        </div>
        <table className="official-table">
          <thead>
            <tr>
              <th style={{ width: '48px', textAlign: 'center' }}>Kode</th>
              <th style={{ width: '24%' }}>Tujuan Pembelajaran</th>
              <th>Rumusan Kompetensi</th>
              <th style={{ width: '64px', textAlign: 'center' }}>Semester</th>
              <th style={{ width: '54px', textAlign: 'center' }}>JP</th>
            </tr>
          </thead>
          <tbody>
            {tps.map((tp) => (
              <tr key={tp.id}>
                <td style={{ textAlign: 'center', fontWeight: 600 }}>{tp.code}</td>
                <td style={{ fontWeight: 600 }}>{tp.title}</td>
                <td>{tp.description}</td>
                <td style={{ textAlign: 'center' }}>{tp.semester === 1 ? 'Ganjil' : 'Genap'}</td>
                <td style={{ textAlign: 'center' }}>{tp.jp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'atp') {
    const totalJp = tps.reduce((s, t) => s + t.jp, 0);
    return (
      <table className="official-table">
        <thead>
          <tr>
            <th style={{ width: '45px', textAlign: 'center' }}>Kode</th>
            <th style={{ width: '20%' }}>Materi Pokok</th>
            <th>Alur Tujuan Pembelajaran</th>
            <th style={{ width: '18%' }}>Profil Pelajar Pancasila</th>
            <th style={{ width: '52px', textAlign: 'center' }}>Alokasi</th>
          </tr>
        </thead>
        <tbody>
          {tps.map((tp) => (
            <tr key={tp.id}>
              <td style={{ textAlign: 'center', fontWeight: 600 }}>{tp.code}</td>
              <td style={{ fontWeight: 600 }}>{tp.topic}</td>
              <td>
                <div style={{ fontWeight: 600 }}>{tp.title}</div>
                <div style={{ marginTop: '2px' }}>{tp.description}</div>
              </td>
              <td>{tp.profilPelajar}</td>
              <td style={{ textAlign: 'center' }}>{tp.jp} JP</td>
            </tr>
          ))}
          <tr>
            <td colSpan={4} style={{ textAlign: 'right', fontWeight: 700 }}>
              Total Alokasi Waktu Tahunan
            </td>
            <td style={{ textAlign: 'center', fontWeight: 700 }}>{totalJp} JP</td>
          </tr>
        </tbody>
      </table>
    );
  }

  if (docId === 'prota') {
    const sem1 = tps.filter((t) => t.semester === 1);
    const sem2 = tps.filter((t) => t.semester === 2);
    return (
      <table className="official-table">
        <thead>
          <tr>
            <th style={{ width: '72px', textAlign: 'center' }}>Semester</th>
            <th style={{ width: '52px', textAlign: 'center' }}>Kode</th>
            <th style={{ width: '28%' }}>Lingkup Materi</th>
            <th>Tujuan Pembelajaran</th>
            <th style={{ width: '64px', textAlign: 'center' }}>Alokasi JP</th>
          </tr>
        </thead>
        <tbody>
          {sem1.map((tp, i) => (
            <tr key={tp.id}>
              {i === 0 && (
                <td rowSpan={sem1.length} style={{ textAlign: 'center', fontWeight: 700 }}>
                  Ganjil (I)
                </td>
              )}
              <td style={{ textAlign: 'center' }}>{tp.code}</td>
              <td>{tp.topic}</td>
              <td>{tp.title}</td>
              <td style={{ textAlign: 'center' }}>{tp.jp} JP</td>
            </tr>
          ))}
          {sem2.map((tp, i) => (
            <tr key={tp.id}>
              {i === 0 && (
                <td rowSpan={sem2.length} style={{ textAlign: 'center', fontWeight: 700 }}>
                  Genap (II)
                </td>
              )}
              <td style={{ textAlign: 'center' }}>{tp.code}</td>
              <td>{tp.topic}</td>
              <td>{tp.title}</td>
              <td style={{ textAlign: 'center' }}>{tp.jp} JP</td>
            </tr>
          ))}
          <tr>
            <td colSpan={4} style={{ textAlign: 'right', fontWeight: 700 }}>
              Jumlah Total Jam Pelajaran (1 Tahun Ajaran)
            </td>
            <td style={{ textAlign: 'center', fontWeight: 700 }}>
              {tps.reduce((sum, t) => sum + t.jp, 0)} JP
            </td>
          </tr>
        </tbody>
      </table>
    );
  }

  if (docId === 'promes') {
    const weeks = Array.from({ length: 16 }, (_, i) => i + 1);
    const months =
      classMeta.semester === 'Ganjil'
        ? ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
        : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];

    return (
      <div>
        <div style={{ fontSize: '11px', marginBottom: '6px', color: '#334155' }}>
          Distribusi Minggu Efektif Semester {classMeta.semester} ({months[0]} – {months[months.length - 1]} · 16 Minggu Efektif)
        </div>
        <table className="official-table">
          <thead>
            <tr>
              <th style={{ width: '48px', textAlign: 'center' }}>Kode</th>
              <th>Tujuan Pembelajaran</th>
              <th style={{ width: '44px', textAlign: 'center' }}>JP</th>
              {weeks.map((w) => (
                <th key={w} style={{ width: '24px', textAlign: 'center', padding: '4px 2px', fontSize: '10px' }}>
                  {w}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {semesterTps.map((tp) => (
              <tr key={tp.id}>
                <td style={{ textAlign: 'center', fontWeight: 600 }}>{tp.code}</td>
                <td>{tp.title}</td>
                <td style={{ textAlign: 'center' }}>{tp.jp}</td>
                {weeks.map((w) => {
                  const active = tp.promesWeeks.includes(w);
                  return (
                    <td
                      key={w}
                      style={{
                        textAlign: 'center',
                        backgroundColor: active ? '#1d4ed8' : '#ffffff',
                        color: active ? '#ffffff' : '#94a3b8',
                        fontWeight: 700,
                        padding: '4px 2px',
                      }}
                    >
                      {active ? '✓' : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'silabus') {
    return (
      <table className="official-table">
        <thead>
          <tr>
            <th style={{ width: '44px', textAlign: 'center' }}>TP</th>
            <th style={{ width: '18%' }}>Materi Pokok</th>
            <th style={{ width: '28%' }}>Kegiatan Pembelajaran</th>
            <th style={{ width: '20%' }}>Penilaian</th>
            <th style={{ width: '46px', textAlign: 'center' }}>JP</th>
            <th>Sumber Belajar</th>
          </tr>
        </thead>
        <tbody>
          {semesterTps.map((tp) => (
            <tr key={tp.id}>
              <td style={{ textAlign: 'center', fontWeight: 600 }}>{tp.code}</td>
              <td>
                <div style={{ fontWeight: 600 }}>{tp.topic}</div>
                <div style={{ fontSize: '10.5px', color: '#334155', marginTop: '2px' }}>{tp.title}</div>
              </td>
              <td>{tp.learningActivities}</td>
              <td>{tp.assessmentMethod}</td>
              <td style={{ textAlign: 'center' }}>{tp.jp}</td>
              <td>{tp.resources}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (docId === 'modul-ajar' && chosenTp) {
    const modul = state.modulAjarMap[chosenTp.id];
    return (
      <div style={{ fontSize: '12px' }}>
        <table className="official-table" style={{ marginBottom: '12px' }}>
          <tbody>
            <tr>
              <th style={{ width: '26%', textAlign: 'left' }}>Tujuan Pembelajaran</th>
              <td>
                <strong>
                  TP {chosenTp.code} — {chosenTp.title}
                </strong>
                <div>{chosenTp.description}</div>
              </td>
            </tr>
            <tr>
              <th style={{ textAlign: 'left' }}>Alokasi Waktu & Model</th>
              <td>
                {chosenTp.jp} JP · {modul?.modelPembelajaran || 'Problem Based Learning (PBL)'}
              </td>
            </tr>
            <tr>
              <th style={{ textAlign: 'left' }}>Profil Pelajar Pancasila</th>
              <td>{chosenTp.profilPelajar}</td>
            </tr>
            <tr>
              <th style={{ textAlign: 'left' }}>Kompetensi Awal</th>
              <td>{modul?.kompetensiAwal || 'Peserta didik telah menguasai prasyarat materi sebelumnya.'}</td>
            </tr>
            <tr>
              <th style={{ textAlign: 'left' }}>Sarana & Prasarana</th>
              <td>{modul?.saranaPrasarana || chosenTp.resources}</td>
            </tr>
            <tr>
              <th style={{ textAlign: 'left' }}>Pertanyaan Pemantik</th>
              <td style={{ fontStyle: 'italic' }}>
                {modul?.pertanyaanPemantik || `Bagaimana penerapan ${chosenTp.title.toLowerCase()} dalam kehidupan sehari-hari?`}
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ fontWeight: 700, marginBottom: '6px' }}>Langkah-Langkah Kegiatan Pembelajaran</div>
        <table className="official-table" style={{ marginBottom: '12px' }}>
          <thead>
            <tr>
              <th style={{ width: '22%', textAlign: 'left' }}>Tahap</th>
              <th style={{ textAlign: 'left' }}>Uraian Aktivitas Pembelajaran</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ fontWeight: 600 }}>Pendahuluan (15 menit)</td>
              <td style={{ whiteSpace: 'pre-line' }}>
                {modul?.pendahuluan || 'Salam, doa, pemeriksaan kehadiran, apersepsi, dan penyampaian tujuan pembelajaran.'}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600 }}>Kegiatan Inti (55 menit)</td>
              <td style={{ whiteSpace: 'pre-line' }}>{modul?.kegiatanInti || chosenTp.learningActivities}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600 }}>Penutup (10 menit)</td>
              <td style={{ whiteSpace: 'pre-line' }}>
                {modul?.penutup || 'Kesimpulan bersama, asesmen formatif singkat, refleksi, dan doa penutup.'}
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ fontWeight: 700, marginBottom: '6px' }}>Asesmen, Pengayaan, & Refleksi</div>
        <table className="official-table">
          <tbody>
            <tr>
              <th style={{ width: '26%', textAlign: 'left' }}>Asesmen Diagnostik</th>
              <td>{modul?.asesmenDiagnostik || 'Tanya jawab lisan di awal pertemuan.'}</td>
            </tr>
            <tr>
              <th style={{ textAlign: 'left' }}>Asesmen Formatif</th>
              <td>{modul?.asesmenFormatif || chosenTp.assessmentMethod}</td>
            </tr>
            <tr>
              <th style={{ textAlign: 'left' }}>Pengayaan & Remedial</th>
              <td style={{ whiteSpace: 'pre-line' }}>
                {modul?.pengayaanRemedial || 'Pengayaan soal HOTS; remedial pendampingan bertahap.'}
              </td>
            </tr>
            <tr>
              <th style={{ textAlign: 'left' }}>Refleksi Guru</th>
              <td>{modul?.refleksiGuru || 'Mencatat tingkat ketercapaian siswa dan perbaikan metode pertemuan berikutnya.'}</td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'lkpd' && chosenTp) {
    const lkpd = state.lkpdMap[chosenTp.id];
    return (
      <div style={{ fontSize: '12px' }}>
        <table className="official-table" style={{ marginBottom: '12px' }}>
          <tbody>
            <tr>
              <td style={{ width: '50%' }}>
                <strong>Nama / Kelompok:</strong> ......................................................
              </td>
              <td style={{ width: '50%' }}>
                <strong>Hari / Tanggal:</strong> ......................................................
              </td>
            </tr>
            <tr>
              <td colSpan={2}>
                <strong>Topik & TP:</strong> TP {chosenTp.code} — {lkpd?.judul || chosenTp.title}
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ fontWeight: 700, marginBottom: '4px' }}>A. Petunjuk Pengerjaan</div>
        <div style={{ whiteSpace: 'pre-line', marginBottom: '10px' }}>
          {lkpd?.petunjukKerja || '1. Bacalah permasalahan dengan teliti.\n2. Diskusikan bersama kelompok dan tuliskan langkah penyelesaian secara runtut.'}
        </div>

        <div style={{ fontWeight: 700, marginBottom: '4px' }}>B. Stimulasi Permasalahan</div>
        <div style={{ border: '1px solid #1e293b', padding: '8px 10px', marginBottom: '10px', background: '#f8fafc' }}>
          {lkpd?.stimulasi || `Selesaikan permasalahan kontekstual terkait ${chosenTp.title}.`}
        </div>

        <div style={{ fontWeight: 700, marginBottom: '4px' }}>C. Aktivitas Eksplorasi Kelompok</div>
        <ol style={{ paddingLeft: '18px', marginBottom: '10px' }}>
          {(lkpd?.aktivitasKelompok ?? [chosenTp.learningActivities]).map((item, idx) => (
            <li key={idx} style={{ marginBottom: '6px' }}>
              {item}
            </li>
          ))}
        </ol>

        <div style={{ fontWeight: 700, marginBottom: '4px' }}>D. Latihan Mandiri</div>
        <ol style={{ paddingLeft: '18px', marginBottom: '12px' }}>
          {(lkpd?.soalLatihan ?? [`Kerjakan latihan soal terstruktur mengenai ${chosenTp.title}.`]).map((soal, idx) => (
            <li key={idx} style={{ marginBottom: '16px' }}>
              <div>{soal}</div>
              <div style={{ borderBottom: '1px dotted #64748b', height: '24px', marginTop: '6px' }} />
            </li>
          ))}
        </ol>

        <div style={{ fontWeight: 700, marginBottom: '4px' }}>E. Kesimpulan</div>
        <div style={{ marginBottom: '4px' }}>{lkpd?.kesimpulanSiswa || 'Tuliskan kesimpulan pembelajaran hari ini:'}</div>
        <div style={{ border: '1px solid #1e293b', height: '56px' }} />
      </div>
    );
  }

  if (docId === 'soal-harian' || docId === 'asesmen-sumatif' || docId === 'soal-sts-sas') {
    const filteredQuestions =
      docId === 'soal-harian'
        ? questions.filter((q) => q.category === 'harian' && (!selectedTpId || q.tpId === selectedTpId))
        : docId === 'asesmen-sumatif'
          ? questions.filter((q) => q.category === 'sumatif')
          : questions.filter((q) =>
              examFilter === 'sts'
                ? q.category === 'sts'
                : examFilter === 'sas'
                  ? q.category === 'sas'
                  : q.category === 'sts' || q.category === 'sas'
            );

    const effectiveQuestions = filteredQuestions.length > 0 ? filteredQuestions : questions.slice(0, 4);

    if (docId !== 'soal-harian' && examTab === 'kisi-kisi') {
      return (
        <div>
          <div style={{ fontWeight: 700, fontSize: '12px', marginBottom: '6px' }}>
            Kisi-Kisi Penyusunan Soal
          </div>
          <table className="official-table">
            <thead>
              <tr>
                <th style={{ width: '36px', textAlign: 'center' }}>No</th>
                <th style={{ width: '56px', textAlign: 'center' }}>Kode TP</th>
                <th>Indikator Pencapaian Soal</th>
                <th style={{ width: '64px', textAlign: 'center' }}>Level</th>
                <th style={{ width: '68px', textAlign: 'center' }}>Bentuk</th>
                <th style={{ width: '54px', textAlign: 'center' }}>Bobot</th>
              </tr>
            </thead>
            <tbody>
              {effectiveQuestions.map((q, idx) => (
                <tr key={q.id}>
                  <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                  <td style={{ textAlign: 'center', fontWeight: 600 }}>{q.tpCode}</td>
                  <td>{q.indicator}</td>
                  <td style={{ textAlign: 'center' }}>{q.cognitiveLevel}</td>
                  <td style={{ textAlign: 'center' }}>{q.type}</td>
                  <td style={{ textAlign: 'center' }}>{q.weight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    const showAnswers = docId === 'soal-harian' || examTab === 'soal-kunci';
    return (
      <div style={{ fontSize: '12px' }}>
        {!showAnswers && (
          <table className="official-table" style={{ marginBottom: '14px' }}>
            <tbody>
              <tr>
                <td style={{ width: '55%' }}>
                  <strong>Nama Peserta Didik:</strong> .....................................................
                </td>
                <td>
                  <strong>No. Absen / Kelas:</strong> ................. / {classMeta.activeRombel}
                </td>
              </tr>
            </tbody>
          </table>
        )}

        <div style={{ fontWeight: 700, marginBottom: '8px' }}>
          {showAnswers ? 'Naskah Soal, Kunci Jawaban, dan Pembahasan' : 'Lembar Soal Peserta Didik'}
        </div>

        <ol style={{ paddingLeft: '20px', margin: 0 }}>
          {effectiveQuestions.map((q) => (
            <li key={q.id} className="print-avoid-break" style={{ marginBottom: '12px' }}>
              <div style={{ fontWeight: 500 }}>
                {q.stem} <span style={{ fontSize: '10.5px', color: '#475569' }}>(TP {q.tpCode} · Bobot {q.weight})</span>
              </div>
              {q.imageDataUrl && (
                <div style={{ marginTop: '6px', marginBottom: '6px' }}>
                  <img
                    src={q.imageDataUrl}
                    alt={q.imageCaption || 'Gambar soal'}
                    style={{
                      maxWidth: '340px',
                      maxHeight: '210px',
                      objectFit: 'contain',
                      border: '1px solid #cbd5e1',
                      padding: '4px',
                      background: '#ffffff',
                      display: 'block',
                    }}
                  />
                  {q.imageCaption && (
                    <div style={{ fontSize: '10px', fontStyle: 'italic', color: '#475569', marginTop: '2px' }}>
                      {q.imageCaption}
                    </div>
                  )}
                </div>
              )}
              {q.options && q.options.length > 0 && (
                <div style={{ marginTop: '4px', paddingLeft: '6px' }}>
                  {q.options.map((opt, idx) => (
                    <div key={idx}>{opt}</div>
                  ))}
                </div>
              )}
              {!showAnswers && q.type === 'Uraian' && (
                <div style={{ marginTop: '8px' }}>
                  <div style={{ borderBottom: '1px dotted #64748b', height: '20px' }} />
                  <div style={{ borderBottom: '1px dotted #64748b', height: '20px' }} />
                </div>
              )}
              {showAnswers && (
                <div
                  style={{
                    marginTop: '6px',
                    padding: '6px 8px',
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    fontSize: '11px',
                  }}
                >
                  <strong>Kunci Jawaban:</strong> {q.answerKey} — <em>{q.explanation}</em>
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (docId === 'presensi' || docId === 'rekap-absensi') {
    const activeFilter: AttendanceRollupFilter = attendanceFilter ?? {
      mode: 'semester',
      month: '2026-09',
      year: '2026',
      startDate: '2026-07-01',
      endDate: '2026-12-31',
      semester: classMeta.semester,
    };
    const filteredEntries =
      docId === 'rekap-absensi'
        ? filterAttendanceByPeriod(attendance, classMeta.activeRombel, activeFilter)
        : attendance.filter((a) => a.rombel === classMeta.activeRombel).slice(-10);

    return (
      <div>
        {docId === 'rekap-absensi' && (
          <div style={{ fontSize: '11px', marginBottom: '6px', color: '#334155' }}>
            Periode Rekap: <strong>{buildAttendancePeriodLabel(activeFilter)}</strong> · Total{' '}
            <strong>{filteredEntries.length}</strong> hari pertemuan tercatat (Keterangan: H = Hadir, S = Sakit, I = Izin, A = Alpa)
          </div>
        )}
        <table className="official-table">
          <thead>
            <tr>
              <th style={{ width: '30px', textAlign: 'center' }}>No</th>
              <th style={{ width: '76px' }}>NIS</th>
              <th>Nama Peserta Didik</th>
              <th style={{ width: '30px', textAlign: 'center' }}>L/P</th>
              {filteredEntries.map((a) => (
                <th key={a.date} style={{ textAlign: 'center', fontSize: '9.5px', width: '42px', padding: '4px 2px' }}>
                  {a.date.slice(5)}
                </th>
              ))}
              <th style={{ width: '32px', textAlign: 'center' }}>H</th>
              <th style={{ width: '32px', textAlign: 'center' }}>S</th>
              <th style={{ width: '32px', textAlign: 'center' }}>I</th>
              <th style={{ width: '32px', textAlign: 'center' }}>A</th>
              <th style={{ width: '46px', textAlign: 'center' }}>%</th>
            </tr>
          </thead>
          <tbody>
            {activeStudents.map((s, idx) => {
              let h = 0;
              let sk = 0;
              let iz = 0;
              let al = 0;
              filteredEntries.forEach((a) => {
                const st = a.records[s.id];
                if (st === 'H') h++;
                else if (st === 'S') sk++;
                else if (st === 'I') iz++;
                else if (st === 'A') al++;
              });
              const sum =
                docId === 'rekap-absensi'
                  ? {
                      hadir: h,
                      sakit: sk,
                      izin: iz,
                      alpa: al,
                      percentage: h + sk + iz + al > 0 ? Math.round((h / (h + sk + iz + al)) * 100) : 0,
                    }
                  : calculateAttendanceSummary(s.id, classMeta.activeRombel, attendance);

              return (
                <tr key={s.id}>
                  <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                  <td>{s.nis}</td>
                  <td>{s.name}</td>
                  <td style={{ textAlign: 'center' }}>{s.gender}</td>
                  {filteredEntries.map((a) => (
                    <td key={a.date} style={{ textAlign: 'center', fontWeight: 600, fontSize: '10px' }}>
                      {a.records[s.id] ?? '-'}
                    </td>
                  ))}
                  <td style={{ textAlign: 'center' }}>{sum.hadir}</td>
                  <td style={{ textAlign: 'center' }}>{sum.sakit}</td>
                  <td style={{ textAlign: 'center' }}>{sum.izin}</td>
                  <td style={{ textAlign: 'center' }}>{sum.alpa}</td>
                  <td style={{ textAlign: 'center', fontWeight: 600 }}>{sum.percentage}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'database-siswa') {
    return (
      <table className="official-table">
        <thead>
          <tr>
            <th style={{ width: '30px', textAlign: 'center' }}>No</th>
            <th style={{ width: '78px' }}>NIS</th>
            <th>Nama Peserta Didik</th>
            <th style={{ width: '32px', textAlign: 'center' }}>L/P</th>
            <th style={{ width: '64px', textAlign: 'center' }}>Rombel</th>
            <th style={{ width: '94px' }}>Kode QR</th>
            <th style={{ width: '98px' }}>No. WA Ortu</th>
            <th style={{ width: '48px', textAlign: 'center' }}>Akhir</th>
            <th style={{ width: '44px', textAlign: 'center' }}>Pred</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s, idx) => {
            const sum = calculateStudentFinalGrade(s, semesterTps, classMeta.kktp);
            return (
              <tr key={s.id}>
                <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                <td>{s.nis}</td>
                <td style={{ fontWeight: 600 }}>{s.name}</td>
                <td style={{ textAlign: 'center' }}>{s.gender}</td>
                <td style={{ textAlign: 'center' }}>{s.rombel}</td>
                <td>{s.qrCode || `QR-${s.nis}`}</td>
                <td>{s.parentWa || '-'}</td>
                <td style={{ textAlign: 'center', fontWeight: 700 }}>{sum.finalScore}</td>
                <td style={{ textAlign: 'center', fontWeight: 700 }}>{sum.predicate}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  if (docId === 'direktori-pesan') {
    return (
      <table className="official-table">
        <thead>
          <tr>
            <th style={{ width: '30px', textAlign: 'center' }}>No</th>
            <th style={{ width: '105px' }}>Tanggal</th>
            <th style={{ width: '140px' }}>Siswa / NISN</th>
            <th style={{ width: '95px' }}>Kategori</th>
            <th>Perihal &amp; Inti Pesan</th>
            <th style={{ width: '150px' }}>Balasan Wali Kelas</th>
          </tr>
        </thead>
        <tbody>
          {state.messages.map((m, idx) => (
            <tr key={m.id}>
              <td style={{ textAlign: 'center' }}>{idx + 1}</td>
              <td>{m.sentAt}</td>
              <td>
                <div style={{ fontWeight: 600 }}>{m.studentName}</div>
                <div style={{ fontSize: '10px', color: '#475569' }}>
                  NISN {m.studentNisn} ({m.rombel})
                </div>
              </td>
              <td>{m.category}</td>
              <td>
                <div style={{ fontWeight: 600 }}>{m.subject}</div>
                <div style={{ marginTop: '2px' }}>{m.body}</div>
              </td>
              <td>{m.waliReply || (m.status === 'dibaca' ? 'Sudah dibaca' : 'Menunggu balasan')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (docId === 'jurnal') {
    const rombelJournals = journals.filter((j) => j.rombel === classMeta.activeRombel);
    return (
      <table className="official-table">
        <thead>
          <tr>
            <th style={{ width: '34px', textAlign: 'center' }}>No</th>
            <th style={{ width: '96px' }}>Tanggal / Jam</th>
            <th style={{ width: '52px', textAlign: 'center' }}>TP</th>
            <th style={{ width: '20%' }}>Materi Pokok</th>
            <th>Kegiatan Pembelajaran</th>
            <th style={{ width: '22%' }}>Absensi & Refleksi</th>
          </tr>
        </thead>
        <tbody>
          {rombelJournals.map((j, idx) => (
            <tr key={j.id}>
              <td style={{ textAlign: 'center' }}>{idx + 1}</td>
              <td>
                <div style={{ fontWeight: 600 }}>{formatIndonesianDate(j.date)}</div>
                <div style={{ fontSize: '10.5px', color: '#475569' }}>{j.period}</div>
              </td>
              <td style={{ textAlign: 'center', fontWeight: 600 }}>{j.tpCode}</td>
              <td>{j.material}</td>
              <td>{j.activity}</td>
              <td>
                <div>{j.attendanceNote}</div>
                <div style={{ fontSize: '10.5px', color: '#334155', marginTop: '3px' }}>{j.reflection}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (docId === 'daftar-nilai' || docId === 'rekap-rapor') {
    return (
      <table className="official-table">
        <thead>
          <tr>
            <th style={{ width: '32px', textAlign: 'center' }}>No</th>
            <th style={{ width: '76px' }}>NIS</th>
            <th>Nama Peserta Didik</th>
            {semesterTps.map((tp) => (
              <th key={tp.id} style={{ width: '44px', textAlign: 'center' }}>
                TP {tp.code}
              </th>
            ))}
            <th style={{ width: '44px', textAlign: 'center' }}>STS</th>
            <th style={{ width: '44px', textAlign: 'center' }}>SAS</th>
            <th style={{ width: '50px', textAlign: 'center' }}>Akhir</th>
            <th style={{ width: '44px', textAlign: 'center' }}>Pred</th>
            <th style={{ width: '74px', textAlign: 'center' }}>Ketuntasan</th>
          </tr>
        </thead>
        <tbody>
          {activeStudents.map((s, idx) => {
            const sum = calculateStudentFinalGrade(s, semesterTps, classMeta.kktp);
            return (
              <tr key={s.id}>
                <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                <td>{s.nis}</td>
                <td>{s.name}</td>
                {semesterTps.map((tp) => (
                  <td key={tp.id} style={{ textAlign: 'center' }}>
                    {s.tpScores[tp.id] ?? '-'}
                  </td>
                ))}
                <td style={{ textAlign: 'center' }}>{s.stsScore}</td>
                <td style={{ textAlign: 'center' }}>{s.sasScore}</td>
                <td style={{ textAlign: 'center', fontWeight: 700 }}>{sum.finalScore}</td>
                <td style={{ textAlign: 'center', fontWeight: 700 }}>{sum.predicate}</td>
                <td style={{ textAlign: 'center' }}>{sum.isComplete ? 'Tuntas' : 'Bimbingan'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  if (docId === 'deskripsi-rapor') {
    return (
      <table className="official-table">
        <thead>
          <tr>
            <th style={{ width: '34px', textAlign: 'center' }}>No</th>
            <th style={{ width: '80px' }}>NIS</th>
            <th style={{ width: '22%' }}>Nama Peserta Didik</th>
            <th style={{ width: '54px', textAlign: 'center' }}>Nilai</th>
            <th>Deskripsi Capaian Kompetensi Rapor</th>
          </tr>
        </thead>
        <tbody>
          {activeStudents.map((s, idx) => {
            const sum = calculateStudentFinalGrade(s, semesterTps, classMeta.kktp);
            const desc = generateRaporDescription(s, semesterTps, classMeta.kktp);
            return (
              <tr key={s.id}>
                <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                <td>{s.nis}</td>
                <td style={{ fontWeight: 600 }}>{s.name}</td>
                <td style={{ textAlign: 'center', fontWeight: 700 }}>{sum.finalScore}</td>
                <td style={{ textAlign: 'justify' }}>{desc}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  if (docId === 'supervisi') {
    const bundleDocs: ModuleId[] = ['atp', 'prota', 'promes', 'silabus', 'modul-ajar', 'daftar-nilai', 'deskripsi-rapor'];
    return (
      <div>
        <div style={{ fontSize: '12px', marginBottom: '12px' }}>
          Paket dokumen administrasi pembelajaran semester {classMeta.semester} Tahun Ajaran {classMeta.academicYear}{' '}
          disusun terpadu untuk keperluan supervisi akademik satuan pendidikan.
        </div>
        {bundleDocs.map((subId, idx) => (
          <div key={subId} className={idx > 0 ? 'print-page-break' : ''}>
            {idx > 0 && <OfficialKopSurat state={state} />}
            <MetadataBanner state={state} title={`${idx + 1}. ${DOC_TITLES[subId]}`} />
            <DocumentBody state={state} docId={subId} selectedTpId={chosenTp?.id} />
            <OfficialSignatureBlock state={state} />
          </div>
        ))}
      </div>
    );
  }

  // Fallback for data-kelas / template-sekolah / beranda
  return (
    <div style={{ fontSize: '12px' }}>
      <p style={{ marginBottom: '10px' }}>
        Dokumen ini merupakan lembar pengesahan resmi format administrasi kelas untuk{' '}
        <strong>{state.profile.schoolName}</strong> yang digunakan pada seluruh perangkat ajar semester{' '}
        {classMeta.semester} Tahun Ajaran {classMeta.academicYear}.
      </p>
      <table className="official-table">
        <tbody>
          <tr>
            <th style={{ width: '32%', textAlign: 'left' }}>Instansi / Yayasan</th>
            <td>{state.profile.institutionLine}</td>
          </tr>
          <tr>
            <th style={{ textAlign: 'left' }}>Satuan Pendidikan</th>
            <td>
              {state.profile.schoolName} (NPSN: {state.profile.npsn})
            </td>
          </tr>
          <tr>
            <th style={{ textAlign: 'left' }}>Mata Pelajaran & Fase</th>
            <td>
              {classMeta.subject} · {classMeta.phase}
            </td>
          </tr>
          <tr>
            <th style={{ textAlign: 'left' }}>Rombel Paralel Aktif</th>
            <td>{classMeta.rombels.join(', ')}</td>
          </tr>
          <tr>
            <th style={{ textAlign: 'left' }}>Penandatangan Pengesahan</th>
            <td>
              {state.profile.signatoryMode === 'kepala-sekolah'
                ? `${state.profile.principalTitle} (${state.profile.principalName})`
                : state.profile.signatoryMode === 'yayasan'
                  ? `${state.profile.foundationHeadTitle} (${state.profile.foundationHeadName})`
                  : `${state.profile.principalTitle} & ${state.profile.foundationHeadTitle}`}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function PrintDocumentSheet(props: PrintSheetProps) {
  const { state, docId, examTab, attendanceFilter, orientation = 'portrait' } = props;
  const isSupervisiBundle = docId === 'supervisi';

  const subtitle =
    docId === 'rekap-absensi' && attendanceFilter
      ? buildAttendancePeriodLabel(attendanceFilter)
      : docId === 'asesmen-sumatif' || docId === 'soal-sts-sas'
        ? examTab === 'kisi-kisi'
          ? 'Lampiran 1: Kisi-Kisi Soal'
          : examTab === 'soal-kunci'
            ? 'Lampiran 2: Naskah Soal, Kunci Jawaban & Pembahasan'
            : 'Lampiran 3: Lembar Soal Peserta Didik'
        : undefined;

  return (
    <div
      className="a4-sheet mx-auto rounded-lg"
      style={{
        width: '100%',
        maxWidth: orientation === 'landscape' ? '1040px' : '794px',
        minHeight: orientation === 'landscape' ? '640px' : '960px',
        padding: '34px 40px',
      }}
    >
      <OfficialKopSurat state={state} />
      {!isSupervisiBundle && (
        <MetadataBanner state={state} title={DOC_TITLES[docId]} subtitle={subtitle} />
      )}
      <DocumentBody {...props} />
      {!isSupervisiBundle && <OfficialSignatureBlock state={state} />}
    </div>
  );
}
