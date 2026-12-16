import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Printer,
  Users,
} from 'lucide-react';
import type { AppState, ModuleId } from '../../types/admin';
import { getSupervisionReadiness } from '../../utils/calculations';
import { computePrincipalAnalytics } from '../../utils/schoolLogic';

interface PrincipalDashboardViewProps {
  state: AppState;
  onNavigate: (moduleId: ModuleId) => void;
  onOpenPrintSupervisi: () => void;
  onOpenPrintRekapAbsensi: () => void;
}

export function PrincipalDashboardView({
  state,
  onNavigate,
  onOpenPrintSupervisi,
  onOpenPrintRekapAbsensi,
}: PrincipalDashboardViewProps) {
  const analytics = computePrincipalAnalytics(state);
  const checklist = getSupervisionReadiness(state);
  const readyCount = checklist.filter((c) => c.ready).length;
  const readinessPct = Math.round((readyCount / Math.max(checklist.length, 1)) * 100);

  const avgAttendancePct =
    analytics.attendanceTrend.length > 0
      ? Math.round(
          analytics.attendanceTrend.reduce((sum, item) => sum + item.hadirPersen, 0) /
            analytics.attendanceTrend.length
        )
      : 0;

  const avgSchoolGrade =
    analytics.rombelSummary.length > 0
      ? Math.round(
          analytics.rombelSummary.reduce((sum, r) => sum + r.rataNilai, 0) /
            analytics.rombelSummary.length
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Kepala Sekolah — {state.profile.schoolName}
          </h1>
          <p className="mt-1 text-sm text-slate-700">
            Pantau grafik perkembangan absensi, capaian nilai siswa, kesiapan administrasi guru, dan database siswa khusus satuan pendidikan ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenPrintRekapAbsensi}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/85 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-white whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Cetak Rekap Absensi
          </button>
          <button
            type="button"
            onClick={onOpenPrintSupervisi}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <ClipboardCheck className="h-4 w-4" />
            Cetak Paket Supervisi A4
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Total Siswa Terdaftar</span>
            <Users className="h-4 w-4 text-blue-700" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono-num text-slate-900">
            {state.students.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Tersebar di {state.classMeta.rombels.length} rombel aktif
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Rata-Rata Kehadiran</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono-num text-emerald-700">
            {avgAttendancePct}%
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Dari {state.attendance.length} hari pertemuan tercatat
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Rata-Rata Nilai Rapor</span>
            <BarChart3 className="h-4 w-4 text-blue-700" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono-num text-slate-900">
            {avgSchoolGrade}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Target KKTP satuan pendidikan: {state.classMeta.kktp}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Kesiapan Administrasi Guru</span>
            <ClipboardCheck className="h-4 w-4 text-blue-700" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono-num text-blue-700">
            {readinessPct}%
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {readyCount} dari {checklist.length} dokumen supervisi siap cetak
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Monthly Attendance Trend */}
        <div className="glass-panel rounded-2xl p-6 xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Grafik Perkembangan Kehadiran Siswa (%)
              </h2>
              <p className="text-xs text-slate-600">
                Persentase kehadiran bulanan berdasarkan pemindaian QR &amp; presensi kelas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rekap-absensi')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              Detail Rekap <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics.attendanceTrend}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="hadirGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
                <XAxis dataKey="bulan" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#334155' }} unit="%" />
                <Tooltip
                  formatter={(value) => [`${value ?? 0}%`, 'Kehadiran']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hadirPersen"
                  stroke="#1d4ed8"
                  strokeWidth={2.5}
                  fill="url(#hadirGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Grade Average per TP vs KKTP */}
        <div className="glass-panel rounded-2xl p-6 xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Grafik Capaian Nilai per Tujuan Pembelajaran (TP)
              </h2>
              <p className="text-xs text-slate-600">
                Perbandingan rata-rata nilai siswa terhadap batas KKTP ({state.classMeta.kktp})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rekap-rapor')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              Rekap Rapor <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.tpAverages}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#334155' }} />
                <Tooltip
                  formatter={(value) => [value ?? 0, 'Rata-rata Nilai']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine
                  y={state.classMeta.kktp}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  label={{
                    value: `KKTP ${state.classMeta.kktp}`,
                    position: 'insideTopRight',
                    fill: '#047857',
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="rataRata" fill="#2563eb" radius={[8, 8, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Rombel Performance + Teacher Admin Readiness */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="glass-panel rounded-2xl p-6 xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Ringkasan Rombel &amp; Database Siswa
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('database-siswa')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white/85 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap"
            >
              <Database className="h-3.5 w-3.5" />
              Buka Database Siswa
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-900/10 text-xs font-bold text-slate-700">
                <tr>
                  <th className="py-2 pr-3">Kelas / Rombel</th>
                  <th className="py-2 px-3 text-center">Jumlah Siswa</th>
                  <th className="py-2 px-3 text-center">Rata-Rata Nilai</th>
                  <th className="py-2 pl-3 text-center">Ketuntasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/8">
                {analytics.rombelSummary.map((row) => (
                  <tr key={row.rombel}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{row.rombel}</td>
                    <td className="py-2.5 px-3 text-center font-mono-num">{row.jumlahSiswa}</td>
                    <td className="py-2.5 px-3 text-center font-mono-num font-bold text-blue-700">
                      {row.rataNilai}
                    </td>
                    <td className="py-2.5 pl-3 text-center font-mono-num font-semibold text-emerald-700">
                      {row.tuntasPersen}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Status Administrasi Guru ({state.profile.teacherName})
              </h2>
              <p className="text-xs text-slate-600">
                Mapel {state.classMeta.subject} · Semester {state.classMeta.semester}{' '}
                {state.classMeta.academicYear}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('supervisi')}
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              Supervisi Lengkap
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/10 bg-white/75 px-3 py-2 text-left hover:bg-white transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{item.title}</div>
                  <div className="text-[11px] text-slate-600 truncate">{item.detail}</div>
                </div>
                <span
                  className={`text-xs font-bold shrink-0 ${
                    item.ready ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {item.ready ? 'Siap' : 'Lengkapi'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
