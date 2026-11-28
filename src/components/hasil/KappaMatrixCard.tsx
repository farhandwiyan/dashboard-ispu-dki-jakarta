import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import type { FleissKappaResult } from '../../utils/usabilityMetrics';

export interface KappaMatrixCardProps {
  totalFk: FleissKappaResult;
  internalFk: FleissKappaResult;
  publicFk: FleissKappaResult;
}

export const KappaMatrixCard: React.FC<KappaMatrixCardProps> = ({
  totalFk,
  internalFk,
  publicFk
}) => {
  const [tab, setTab] = useState<'total' | 'A' | 'B'>('total');
  const active =
    tab === 'total' ? totalFk : tab === 'A' ? internalFk : publicFk;
  const kappaPass = active.kappa !== null && active.kappa >= 0.75;

  return (
    <div className="bento-card p-5 sm:p-6 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#0D3843]">
            Matriks Distribusi Kategorikal & Fleiss&apos; Kappa (Level 3)
          </h3>
          <p className="text-xs text-[#4E7682] mt-0.5">
            Kesepakatan antar-penilai (κ ≥ 0,75) & analisis modus per komponen
            diagram
          </p>
        </div>

        <div className="inline-flex bg-[#F0FAFB] p-1 rounded-full border border-[#BCE8ED] self-start">
          {[
            { key: 'total', label: `Total (${totalFk.nRaters})` },
            { key: 'A', label: `Internal (${internalFk.nRaters})` },
            { key: 'B', label: `Publik (${publicFk.nRaters})` }
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as 'total' | 'A' | 'B')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                tab === item.key
                  ? 'bg-[#0284C7] text-white shadow-xs'
                  : 'text-[#4E7682] hover:text-[#0D3843]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Kappa Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]">
          <span className="text-[11px] font-bold text-[#64748B] block">
            Fleiss&apos; Kappa (κ)
          </span>
          <div className="flex items-center gap-2 mt-1">
            <strong className="text-2xl font-extrabold text-[#0D3843]">
              {active.kappa !== null ? active.kappa.toFixed(3) : 'N/A'}
            </strong>
            {active.kappa !== null && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  kappaPass
                    ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]'
                    : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                }`}
              >
                {kappaPass ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <AlertTriangle className="w-3 h-3" />
                )}
                {kappaPass ? 'Lulus (≥ 0.75)' : 'Di bawah 0.75'}
              </span>
            )}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]">
          <span className="text-[11px] font-bold text-[#64748B] block">
            Rata-rata Kesepakatan (P̄)
          </span>
          <strong className="text-2xl font-extrabold text-[#0284C7] mt-1 block">
            {active.pBar !== null ? active.pBar.toFixed(3) : 'N/A'}
          </strong>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]">
          <span className="text-[11px] font-bold text-[#64748B] block">
            Kesepakatan Peluang (P̄e)
          </span>
          <strong className="text-2xl font-extrabold text-[#4E7682] mt-1 block">
            {active.peBar !== null ? active.peBar.toFixed(3) : 'N/A'}
          </strong>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E6F0F3] text-[#64748B] uppercase text-[10.5px]">
              <th className="py-2.5 pr-3">Komponen</th>
              <th className="py-2.5 px-2 text-center">CBQ-1</th>
              <th className="py-2.5 px-2 text-center">CBQ-2</th>
              <th className="py-2.5 px-2 text-center">CBQ-3</th>
              <th className="py-2.5 px-2 text-center">P_i</th>
              <th className="py-2.5 px-2">Modus vs Kunci</th>
              <th className="py-2.5 px-2 text-center">E2E (%)</th>
              <th className="py-2.5 px-2 text-center">Latency</th>
              <th className="py-2.5 pl-2 text-center">Conf / Lucky</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0FAFB]">
            {active.rows.map((row) => (
              <tr key={row.diagram} className="hover:bg-[#F8FDFF]">
                <td className="py-3 pr-3">
                  <strong className="text-[#0D3843] block">{row.diagram}</strong>
                  <span className="text-[11px] text-[#64748B]">{row.idiom}</span>
                </td>
                <td className="py-3 px-2 text-center font-bold text-[#0D3843]">
                  {row.counts['CBQ-1']}
                </td>
                <td className="py-3 px-2 text-center font-bold text-[#0D3843]">
                  {row.counts['CBQ-2']}
                </td>
                <td className="py-3 px-2 text-center font-bold text-[#0D3843]">
                  {row.counts['CBQ-3']}
                </td>
                <td className="py-3 px-2 text-center font-mono text-[#0284C7] font-bold">
                  {row.pi !== null ? row.pi.toFixed(2) : '-'}
                </td>
                <td className="py-3 px-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                      row.matchesTruth && row.majorityPercent >= 85
                        ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]'
                        : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                    }`}
                  >
                    {row.majorityCategory ?? '-'} ({row.majorityPercent.toFixed(0)}%)
                  </span>
                  <span className="block text-[10.5px] text-[#64748B] mt-0.5">
                    Kunci: {row.groundTruthCbq}
                  </span>
                </td>
                <td className="py-3 px-2 text-center font-bold text-[#0D3843]">
                  {row.e2eRate.toFixed(0)}%
                </td>
                <td className="py-3 px-2 text-center text-[#4E7682]">
                  {row.avgLatency.toFixed(1)} s
                </td>
                <td className="py-3 pl-2 text-center text-[#4E7682]">
                  {row.avgConfidence.toFixed(1)} / {row.luckyCount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
