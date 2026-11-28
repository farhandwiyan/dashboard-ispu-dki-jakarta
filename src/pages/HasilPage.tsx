import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  LogOut,
  RefreshCw,
  Search,
  Wind
} from 'lucide-react';
import {
  PERSONAS,
  QuizSubmissionPayload,
  getSusGrade
} from '../utils/quizConfig';
import {
  computeAggregateMetrics,
  generateExcelCsv
} from '../utils/usabilityMetrics';
import { LoginGate } from '../components/hasil/LoginGate';
import { KappaMatrixCard } from '../components/hasil/KappaMatrixCard';
import { RespondentDetailModal } from '../components/hasil/RespondentDetailModal';

function readLocalCacheResponses(): QuizSubmissionPayload[] {
  const list: QuizSubmissionPayload[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('ispu_uji_')) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as QuizSubmissionPayload;
      if (parsed && parsed.id && parsed.profile) list.push(parsed);
    }
  } catch {
    // ignore invalid cache items
  }
  return list.sort((a, b) =>
    (b.submittedAt || '').localeCompare(a.submittedAt || '')
  );
}

export const HasilPage: React.FC = () => {
  const [authState, setAuthState] = useState<'checking' | 'login' | 'ready'>(
    'checking'
  );
  const [serverConfigured, setServerConfigured] = useState(true);
  const [sheetsConfigured, setSheetsConfigured] = useState(true);
  const [responses, setResponses] = useState<QuizSubmissionPayload[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [personaFilter, setPersonaFilter] = useState<'ALL' | 'A' | 'B'>('ALL');
  const [searchText, setSearchText] = useState('');
  const [selectedRespondent, setSelectedRespondent] =
    useState<QuizSubmissionPayload | null>(null);

  const loadResults = useCallback(async () => {
    setLoadingData(true);
    setFetchError('');
    try {
      const res = await fetch('/api/results');
      if (res.status === 401) {
        setAuthState('login');
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        results?: QuizSubmissionPayload[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setFetchError(data.error ?? 'Gagal memuat data dari server.');
        return;
      }
      setSheetsConfigured(data.configured !== false);
      const sorted = (data.results ?? []).sort((a, b) =>
        (b.submittedAt || '').localeCompare(a.submittedAt || '')
      );
      setResponses(sorted);
    } catch {
      setFetchError('Tidak dapat menghubungi /api/results.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth');
      const data = (await res.json()) as {
        authenticated?: boolean;
        configured?: boolean;
      };
      setServerConfigured(data.configured !== false);
      if (data.authenticated) {
        setAuthState('ready');
        void loadResults();
      } else {
        setAuthState('login');
      }
    } catch {
      setServerConfigured(false);
      setAuthState('login');
    }
  }, [loadResults]);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    setResponses([]);
    setAuthState('login');
  };

  const handleDownloadCsv = () => {
    const csv = generateExcelCsv(responses);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    );
    a.download = `rekap_usability_ispu_dki_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
  };

  const report = useMemo(() => computeAggregateMetrics(responses), [responses]);

  const filteredResponses = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return responses.filter((r) => {
      if (personaFilter !== 'ALL' && r.profile.persona !== personaFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.profile.name.toLowerCase().includes(q)
      );
    });
  }, [responses, personaFilter, searchText]);

  if (authState === 'checking') {
    return (
      <div className="aqua-bento-bg min-h-screen flex items-center justify-center font-poppins">
        <div className="flex flex-col items-center gap-3 text-[#0D3843]">
          <div className="w-10 h-10 rounded-full border-4 border-[#BAE6FD] border-t-[#0284C7] animate-spin" />
          <span className="text-sm font-bold">Memeriksa sesi developer…</span>
        </div>
      </div>
    );
  }

  if (authState === 'login') {
    return (
      <LoginGate
        serverConfigured={serverConfigured}
        onSuccess={() => {
          setAuthState('ready');
          void loadResults();
        }}
      />
    );
  }

  const t = report.total;
  const kTotal = t.fleissKappa.kappa;

  return (
    <div className="aqua-bento-bg min-h-screen py-6 sm:py-8 px-3 sm:px-6 lg:px-8 font-poppins">
      <div className="aqua-frame max-w-[1440px] mx-auto p-4 sm:p-6 flex flex-col gap-5">
        {/* Header */}
        <header className="bg-white/85 backdrop-blur-md rounded-[24px] p-4 sm:p-5 border border-white/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284C7] to-[#38BDF8] flex items-center justify-center text-white shadow-sm flex-shrink-0">
              <Wind className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold text-[#0D3843]">
                  Analitik Hasil Usability Testing ISPU
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F7FA] text-[#0284C7] border border-[#BAE6FD]">
                  N = {t.count} (A: {report.personaA.count} · B: {report.personaB.count})
                </span>
              </div>
              <p className="text-xs text-[#4E7682] mt-0.5">
                Rekap otomatis Level 3 (Munzner Reverse-Mapping &amp; Fleiss&apos;
                Kappa) dan Level 4 (ISO 9241-11 &amp; SUS)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#F8FDFF] text-xs font-bold text-[#4E7682] border border-[#CDEAEF]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Dashboard
            </a>
            <button
              type="button"
              onClick={() => void loadResults()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F0F9FF] hover:bg-[#E0F2FE] text-xs font-bold text-[#0284C7] border border-[#BAE6FD] cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={responses.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-50 text-xs font-bold text-white shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh CSV (Excel)
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FEF3F2] hover:bg-[#FEE4E2] text-xs font-bold text-[#B42318] border border-[#FECDCA] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </header>

        {!sheetsConfigured && (
          <div className="p-4 rounded-[20px] bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#D97706] flex-shrink-0 mt-0.5" />
              <span>
                <strong>APPS_SCRIPT_URL belum diatur di Vercel Env.</strong> Ikuti{' '}
                <code>docs/SETUP_GOOGLE_SHEETS_VERCEL.md</code> untuk menyimpan
                data lintas perangkat. Untuk pratinjau lokal, Anda dapat memuat
                cache dari browser ini.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setResponses(readLocalCacheResponses())}
              className="px-4 py-2 rounded-full bg-[#FFC23D] text-[#0D3843] font-bold text-xs flex-shrink-0 cursor-pointer"
            >
              Muat Cache Browser
            </button>
          </div>
        )}

        {fetchError && (
          <div className="p-4 rounded-[20px] bg-[#FEF3F2] border border-[#FECDCA] text-xs font-semibold text-[#B42318]">
            {fetchError}
          </div>
        )}

        {/* Executive KPI Scorecards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            {
              label: 'E2E Accuracy (L3)',
              value: `${t.accE2E.toFixed(1)}%`,
              target: 'Target ≥ 85%',
              pass: t.count > 0 && t.accE2E >= 85
            },
            {
              label: 'Decode Latency',
              value: `${t.latencyMean.toFixed(1)} ± ${t.latencySd.toFixed(1)} s`,
              target: 'Target ≤ 10 dtk',
              pass: t.count > 0 && t.latencyMean <= 10
            },
            {
              label: "Fleiss' Kappa Total",
              value: kTotal !== null ? kTotal.toFixed(3) : 'N/A',
              target: 'Target ≥ 0,75',
              pass: kTotal !== null && kTotal >= 0.75
            },
            {
              label: 'Task Completion (L4)',
              value: `${t.completionRate.toFixed(1)}%`,
              target: `Waktu sukses: ${t.meanTimeSuccess.toFixed(1)} s (≤ 30 s)`,
              pass: t.count > 0 && t.completionRate >= 90 && t.meanTimeSuccess <= 30
            },
            {
              label: 'Skor SUS Rata-rata',
              value: `${t.meanSus.toFixed(1)} (${t.susGrade.grade})`,
              target: 'Target ≥ 75 (Grade B)',
              pass: t.count > 0 && t.meanSus >= 75
            }
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bento-card p-4 bg-white rounded-[20px] border border-[#CDEAEF] shadow-xs flex flex-col justify-between"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                {kpi.label}
              </span>
              <strong className="text-2xl font-extrabold text-[#0D3843] my-1.5">
                {kpi.value}
              </strong>
              <span
                className={`text-[11px] font-bold ${
                  t.count === 0
                    ? 'text-[#64748B]'
                    : kpi.pass
                    ? 'text-[#059669]'
                    : 'text-[#B45309]'
                }`}
              >
                {kpi.target}
              </span>
            </div>
          ))}
        </div>

        {/* Persona A vs B Comparison Table */}
        <div className="bento-card p-5 sm:p-6 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm">
          <h3 className="text-base font-bold text-[#0D3843]">
            Tabel Komparasi Antar Persona (Operator Internal vs Warga Publik)
          </h3>
          <p className="text-xs text-[#4E7682] mt-0.5 mb-4">
            Membandingkan kesenjangan literasi visual dan efisiensi penggunaan
            antara Persona A (n = {report.personaA.count}) dan Persona B (n ={' '}
            {report.personaB.count})
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6F0F3] text-[#64748B] uppercase text-[10.5px]">
                  <th className="py-2.5 pr-3">Metrik Evaluasi</th>
                  <th className="py-2.5 px-2">Target</th>
                  <th className="py-2.5 px-2">Persona A (Operator)</th>
                  <th className="py-2.5 px-2">Persona B (Warga)</th>
                  <th className="py-2.5 pl-2">Total (N)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0FAFB]">
                {[
                  {
                    name: 'E2E Chain Accuracy (%)',
                    target: '≥ 85%',
                    fn: (g: typeof t) => `${g.accE2E.toFixed(1)}%`
                  },
                  {
                    name: 'Decode Latency (Mean ± SD)',
                    target: '≤ 10 dtk',
                    fn: (g: typeof t) =>
                      `${g.latencyMean.toFixed(2)} ± ${g.latencySd.toFixed(2)} s`
                  },
                  {
                    name: "Fleiss' Kappa (κ)",
                    target: '≥ 0,75',
                    fn: (g: typeof t) =>
                      g.fleissKappa.kappa !== null
                        ? g.fleissKappa.kappa.toFixed(3)
                        : 'N/A'
                  },
                  {
                    name: 'Confidence Mean & Lucky Guess',
                    target: 'Anomali = 0',
                    fn: (g: typeof t) =>
                      `${g.confidenceMean.toFixed(2)}/5 (${g.luckyGuessCount} lucky)`
                  },
                  {
                    name: 'Task Completion Rate (%)',
                    target: '≥ 90%',
                    fn: (g: typeof t) => `${g.completionRate.toFixed(1)}%`
                  },
                  {
                    name: 'Time-on-Task Sukses (Semua)',
                    target: '≤ 30 dtk',
                    fn: (g: typeof t) =>
                      `${g.meanTimeSuccess.toFixed(1)} s (${g.meanTimeAll.toFixed(1)} s)`
                  },
                  {
                    name: 'Error Rate (Salah + Dead Click)',
                    target: 'Serendah mungkin',
                    fn: (g: typeof t) =>
                      `${g.meanErrorRate.toFixed(2)} (${g.meanWrongSubmits.toFixed(
                        2
                      )} + ${g.meanDeadClicks.toFixed(2)})`
                  },
                  {
                    name: 'System Usability Scale (SUS)',
                    target: '≥ 75 (Grade B)',
                    fn: (g: typeof t) =>
                      `${g.meanSus.toFixed(1)} (${g.susGrade.grade})`
                  }
                ].map((row) => (
                  <tr key={row.name} className="hover:bg-[#F8FDFF]">
                    <td className="py-2.5 pr-3 font-bold text-[#0D3843]">
                      {row.name}
                    </td>
                    <td className="py-2.5 px-2 text-[#64748B]">{row.target}</td>
                    <td className="py-2.5 px-2 font-semibold text-[#0284C7]">
                      {row.fn(report.personaA)}
                    </td>
                    <td className="py-2.5 px-2 font-semibold text-[#059669]">
                      {row.fn(report.personaB)}
                    </td>
                    <td className="py-2.5 pl-2 font-bold text-[#0D3843]">
                      {row.fn(report.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Fleiss' Kappa Matrix */}
        <KappaMatrixCard
          totalFk={report.total.fleissKappa}
          internalFk={report.personaA.fleissKappa}
          publicFk={report.personaB.fleissKappa}
        />

        {/* Diagnosis & Recommendations */}
        {report.diagnosis.length > 0 && (
          <div className="bento-card p-5 sm:p-6 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm space-y-3">
            <h3 className="text-base font-bold text-[#0D3843]">
              Diagnosis &amp; Rekomendasi Perbaikan Visual
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.diagnosis.map((d, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-2xl border text-xs space-y-1 ${
                    d.severity === 'critical'
                      ? 'bg-[#FEF3F2] border-[#FECDCA]'
                      : d.severity === 'warning'
                      ? 'bg-[#FFFBEB] border-[#FDE68A]'
                      : 'bg-[#ECFDF5] border-[#A7F3D0]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-[#0D3843]">
                    {d.severity === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                    )}
                    <span>{d.title}</span>
                  </div>
                  <p className="text-[#4E7682]">{d.detail}</p>
                  <p className="font-semibold text-[#0D3843] pt-1">
                    Rekomendasi: {d.recommendation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Respondent Raw List */}
        <div className="bento-card p-5 sm:p-6 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#0D3843]">
                Daftar Log Responden ({filteredResponses.length})
              </h3>
              <p className="text-xs text-[#4E7682]">
                Klik &ldquo;Detail&rdquo; untuk memeriksa seluruh log klik, waktu,
                dan skor SUS tiap responden.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex bg-[#F0FAFB] p-1 rounded-full border border-[#BCE8ED]">
                {(['ALL', 'A', 'B'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPersonaFilter(p)}
                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                      personaFilter === p
                        ? 'bg-[#0284C7] text-white'
                        : 'text-[#4E7682]'
                    }`}
                  >
                    {p === 'ALL' ? 'Semua' : `Persona ${p}`}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#CDEAEF] bg-[#F8FDFF] text-xs">
                <Search className="w-3.5 h-3.5 text-[#0284C7]" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari nama/kode…"
                  className="bg-transparent outline-none text-[#0D3843] w-36"
                />
              </div>
            </div>
          </div>

          {filteredResponses.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B] bg-[#F8FDFF] rounded-2xl border border-[#D5F0F5]">
              Belum ada data responden yang sesuai filter. Bagikan tautan{' '}
              <code>/quiz</code> kepada responden untuk mulai mengumpulkan data.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6F0F3] text-[#64748B] uppercase text-[10.5px]">
                    <th className="py-2.5 pr-3">Kode</th>
                    <th className="py-2.5 px-2">Nama</th>
                    <th className="py-2.5 px-2">Persona</th>
                    <th className="py-2.5 px-2 text-center">L3 E2E</th>
                    <th className="py-2.5 px-2 text-center">L4 Sukses</th>
                    <th className="py-2.5 px-2 text-center">SUS</th>
                    <th className="py-2.5 px-2">Waktu Submit</th>
                    <th className="py-2.5 pl-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0FAFB]">
                  {filteredResponses.map((r) => {
                    const l3Ok = r.l3.filter((x) => x.e2e).length;
                    const l4Ok = r.l4.filter(
                      (x) => x.success && !x.gaveUp
                    ).length;
                    const grade = getSusGrade(r.susScore);
                    return (
                      <tr key={r.id} className="hover:bg-[#F8FDFF]">
                        <td className="py-2.5 pr-3 font-extrabold text-[#0284C7]">
                          {r.id}
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-[#0D3843]">
                          {r.profile.name}
                        </td>
                        <td className="py-2.5 px-2 text-[#4E7682]">
                          {r.profile.persona} · {PERSONAS[r.profile.persona].short}
                        </td>
                        <td className="py-2.5 px-2 text-center font-bold text-[#0D3843]">
                          {l3Ok}/{r.l3.length}
                        </td>
                        <td className="py-2.5 px-2 text-center font-bold text-[#0D3843]">
                          {l4Ok}/{r.l4.length}
                        </td>
                        <td className="py-2.5 px-2 text-center font-bold">
                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                            {r.susScore} ({grade.grade})
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-[#64748B]">
                          {r.submittedAt
                            ? new Date(r.submittedAt).toLocaleString('id-ID')
                            : '-'}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedRespondent(r)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0284C7] font-bold border border-[#BAE6FD] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Detail
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <RespondentDetailModal
        respondent={selectedRespondent}
        onClose={() => setSelectedRespondent(null)}
      />
    </div>
  );
};
