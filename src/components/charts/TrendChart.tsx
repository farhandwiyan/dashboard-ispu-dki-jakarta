import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, Info } from 'lucide-react';
import {
  getDailyPeakSeriesForStation,
  getMonthlyTrendsForStation,
  getTopAnomaliesForStation,
  STATIONS,
  DailyPeakPoint,
  StationData
} from '../../utils/dataParser';

export interface TrendChartProps {
  /**
   * Mode blinded menyembunyikan judul, legenda, dan anotasi untuk pengujian CBQ Level 3.
   */
  blinded?: boolean;
  selectedStation?: StationData | null;
  onSelectStation?: (st: StationData) => void;
}

const STATION_BADGE_COLORS: Record<
  string,
  { bg: string; text: string; border: string; dot: string }
> = {
  DKI1: {
    bg: '#EFF6FF',
    text: '#1D4ED8',
    border: '#BFDBFE',
    dot: '#3B82F6'
  },
  DKI2: {
    bg: '#F0FDF4',
    text: '#15803D',
    border: '#BBF7D0',
    dot: '#22C55E'
  },
  DKI3: {
    bg: '#FEF2F2',
    text: '#B91C1C',
    border: '#FECACA',
    dot: '#EF4444'
  },
  DKI4: {
    bg: '#FFFBEB',
    text: '#B45309',
    border: '#FDE68A',
    dot: '#F59E0B'
  },
  DKI5: {
    bg: '#FAF5FF',
    text: '#7E22CE',
    border: '#E9D5FF',
    dot: '#A855F7'
  }
};

function getStationCode(stationStr: string): string {
  const match = stationStr.match(/DKI\d/i);
  return match ? match[0].toUpperCase() : stationStr.split(' ')[0];
}

export const TrendChart: React.FC<TrendChartProps> = ({
  blinded = false,
  selectedStation = null,
  onSelectStation
}) => {
  const [activeTab, setActiveTab] = useState<'spline' | 'anomaly'>('spline');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [hoveredDailyPoint, setHoveredDailyPoint] =
    useState<DailyPeakPoint | null>(null);
  const anomalySvgRef = useRef<SVGSVGElement | null>(null);

  const monthlyTrends = useMemo(
    () => getMonthlyTrendsForStation(selectedStation?.name),
    [selectedStation?.name]
  );
  const dailySeries = useMemo(
    () => getDailyPeakSeriesForStation(selectedStation?.name),
    [selectedStation?.name]
  );
  const topAnomalies = useMemo(
    () => getTopAnomaliesForStation(selectedStation?.name, 8),
    [selectedStation?.name]
  );

  const [selectedAnomaly, setSelectedAnomaly] = useState<DailyPeakPoint>(
    topAnomalies[0]
  );

  useEffect(() => {
    setHoveredMonthIdx(null);
    setHoveredDailyPoint(null);
    setSelectedAnomaly(topAnomalies[0]);
  }, [selectedStation?.id, topAnomalies]);

  // SVG Geometry (shared dimensions)
  const svgWidth = 540;
  const svgHeight = 225;
  const padLeft = 36;
  const padRight = 20;
  const padTop = 28;
  const padBottom = 28;

  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;

  // --- TAB 1: Monthly Mean Spline Geometry ---
  const rawMinMean = monthlyTrends.length
    ? Math.min(...monthlyTrends.map((d) => d.avgIspu))
    : 40;
  const rawMaxMean = monthlyTrends.length
    ? Math.max(...monthlyTrends.map((d) => d.avgIspu))
    : 105;
  const minMeanVal = Math.min(40, Math.floor((rawMinMean - 4) / 5) * 5);
  const maxMeanVal = Math.max(105, Math.ceil((rawMaxMean + 4) / 5) * 5);

  const getMonthX = (i: number) =>
    padLeft + (i / Math.max(1, monthlyTrends.length - 1)) * chartW;
  const getMonthY = (val: number) =>
    padTop + (1 - (val - minMeanVal) / (maxMeanVal - minMeanVal)) * chartH;

  const yMean50 = getMonthY(50);
  const yMean100 = getMonthY(100);

  const monthPoints = monthlyTrends.map((d, i) => ({
    x: getMonthX(i),
    y: getMonthY(d.avgIspu)
  }));

  let splinePath = monthPoints.length
    ? `M ${monthPoints[0].x} ${monthPoints[0].y}`
    : '';
  for (let i = 0; i < monthPoints.length - 1; i++) {
    const p0 = monthPoints[i === 0 ? 0 : i - 1];
    const p1 = monthPoints[i];
    const p2 = monthPoints[i + 1];
    const p3 = monthPoints[i + 2 < monthPoints.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    splinePath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  const splineAreaPath = monthPoints.length
    ? `${splinePath} L ${monthPoints[monthPoints.length - 1].x} ${
        padTop + chartH
      } L ${monthPoints[0].x} ${padTop + chartH} Z`
    : '';

  const highestMonth = [...monthlyTrends].sort(
    (a, b) => b.avgIspu - a.avgIspu
  )[0];
  const lowestMonth = [...monthlyTrends].sort(
    (a, b) => a.avgIspu - b.avgIspu
  )[0];

  // --- TAB 2: Daily Absolute Peak (Muted Baseline + Pre-attentive Spike / Lollipop) ---
  const minDailyVal = 10;
  const maxDailyVal = 225;
  const getDailyX = (i: number) =>
    padLeft + (i / Math.max(1, dailySeries.length - 1)) * chartW;
  const getDailyY = (val: number) =>
    padTop + (1 - (val - minDailyVal) / (maxDailyVal - minDailyVal)) * chartH;

  const yDaily100 = getDailyY(100);
  const yDaily200 = getDailyY(200);
  const baselineY = padTop + chartH;

  const dailyPolylinePoints = useMemo(
    () =>
      dailySeries
        .map(
          (d, i) =>
            `${getDailyX(i).toFixed(1)},${getDailyY(d.maxIspu).toFixed(1)}`
        )
        .join(' '),
    [dailySeries]
  );

  const dailyAreaPath = useMemo(
    () =>
      dailySeries.length
        ? `M ${getDailyX(0).toFixed(1)} ${baselineY} L ${dailySeries
            .map(
              (d, i) =>
                `${getDailyX(i).toFixed(1)} ${getDailyY(d.maxIspu).toFixed(1)}`
            )
            .join(' L ')} L ${getDailyX(dailySeries.length - 1).toFixed(
            1
          )} ${baselineY} Z`
        : '',
    [dailySeries]
  );

  const thresholdSpikes = useMemo(
    () =>
      dailySeries
        .map((rec, idx) => ({
          rec,
          idx,
          x: getDailyX(idx),
          y: getDailyY(rec.maxIspu)
        }))
        .filter((item) => item.rec.maxIspu > 100),
    [dailySeries]
  );

  const topMarkers = useMemo(
    () =>
      topAnomalies.map((rec, rankIdx) => {
        const idx = dailySeries.findIndex((d) => d.dateStr === rec.dateStr);
        return {
          rec,
          rank: rankIdx + 1,
          idx,
          stCode: getStationCode(rec.station),
          x: getDailyX(Math.max(0, idx)),
          y: getDailyY(rec.maxIspu)
        };
      }),
    [topAnomalies, dailySeries]
  );

  const annotatedPeaks = useMemo(() => {
    const picked: Array<
      (typeof topMarkers)[number] & {
        badgeX: number;
        badgeY: number;
        anchor: 'start' | 'middle' | 'end';
      }
    > = [];

    for (const m of topMarkers) {
      const tooClose = picked.some((p) => Math.abs(p.idx - m.idx) < 48);
      if (!tooClose && picked.length < 4) {
        let badgeX = m.x;
        let badgeY = m.y - 13;
        let anchor: 'start' | 'middle' | 'end' = 'middle';

        if (m.x < padLeft + 55) {
          badgeX = m.x + 6;
          badgeY = Math.max(15, m.y - 12);
          anchor = 'start';
        } else if (m.x > svgWidth - padRight - 55) {
          badgeX = m.x - 6;
          badgeY = Math.max(15, m.y - 12);
          anchor = 'end';
        } else if (picked.length === 1) {
          badgeX = m.x - 12;
          badgeY = Math.max(16, m.y - 13);
          anchor = 'middle';
        } else if (picked.length === 2) {
          badgeX = m.x + 14;
          badgeY = Math.max(22, m.y - 11);
          anchor = 'middle';
        }

        picked.push({
          ...m,
          badgeX,
          badgeY,
          anchor
        });
      }
    }
    return picked;
  }, [topMarkers]);

  const activeDailyTooltip = hoveredDailyPoint || selectedAnomaly;

  const handleAnomalySvgMouseMove = (
    e: React.MouseEvent<SVGSVGElement, MouseEvent>
  ) => {
    if (!anomalySvgRef.current || dailySeries.length === 0) return;
    const rect = anomalySvgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgWidth;
    if (relX < padLeft || relX > svgWidth - padRight) return;

    const ratio = Math.max(0, Math.min(1, (relX - padLeft) / chartW));
    const approxIdx = Math.round(ratio * (dailySeries.length - 1));

    const nearbyPeak = topMarkers.find((m) => Math.abs(m.x - relX) <= 9);
    if (nearbyPeak) {
      setHoveredDailyPoint(nearbyPeak.rec);
    } else if (dailySeries[approxIdx]) {
      setHoveredDailyPoint(dailySeries[approxIdx]);
    }
  };

  const handleStationClick = (stationLabel: string) => {
    if (!onSelectStation) return;
    const code = getStationCode(stationLabel);
    const found = STATIONS.find((s) => s.id === code);
    if (found) onSelectStation(found);
  };

  if (blinded) {
    return (
      <div className="bg-white rounded-[20px] p-4 border border-[#CDEAEF] shadow-sm select-none pointer-events-none">
        <div className="relative w-full overflow-hidden bg-[#F8FDFF] rounded-2xl p-2 border border-[#D5F0F5]">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto max-h-[260px]"
            aria-label="Grafik garis deret waktu tanpa judul"
          >
            <defs>
              <linearGradient id="blindedSplineGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0284C7" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0284C7" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[50, 75, 100].map((v) => (
              <text
                key={v}
                x={padLeft - 6}
                y={getMonthY(v) + 3}
                textAnchor="end"
                fontSize="8.5"
                fontWeight="600"
                fill="#94A3B8"
              >
                {v}
              </text>
            ))}

            <line
              x1={padLeft}
              y1={yMean50}
              x2={svgWidth - padRight}
              y2={yMean50}
              stroke="#10B981"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            <line
              x1={padLeft}
              y1={yMean100}
              x2={svgWidth - padRight}
              y2={yMean100}
              stroke="#F59E0B"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />

            <path d={splineAreaPath} fill="url(#blindedSplineGrad)" />
            <path
              d={splinePath}
              fill="none"
              stroke="#0284C7"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {monthlyTrends.map((d, i) => {
              const pt = monthPoints[i];
              const isHighest = d.period === highestMonth?.period;
              const isLowest = d.period === lowestMonth?.period;
              const dotColor =
                d.avgIspu <= 50 ? '#10B981' : isHighest ? '#F59E0B' : '#0284C7';
              const shortYear = `'${String(d.year).slice(-2)}`;
              return (
                <g key={d.period}>
                  {(i === 0 ||
                    i === 3 ||
                    i === 6 ||
                    i === 9 ||
                    i === 12 ||
                    i === 15 ||
                    i === 18 ||
                    i === monthlyTrends.length - 1) && (
                    <text
                      x={pt.x}
                      y={svgHeight - 10}
                      fontSize="8.5"
                      fill="#64748B"
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      {d.monthShort} {shortYear}
                    </text>
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHighest || isLowest ? 4.5 : 3.2}
                    fill={dotColor}
                    stroke="#FFFFFF"
                    strokeWidth={1.8}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bento-card p-5 flex flex-col justify-between h-full bg-white rounded-[20px] shadow-sm border border-[#CDEAEF] relative"
      data-active-trend-tab={activeTab}
    >
      {/* Header Bar with Single-Line Segmented Toggle Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center flex-shrink-0">
            <Activity className="w-4 h-4 stroke-[2.4]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-base text-[#0D3843] truncate">
                {activeTab === 'spline'
                  ? 'Tren Siklus Rata-Rata ISPU Bulanan'
                  : 'Puncak Absolut Harian & Stasiun SPKU'}
              </h3>
              {selectedStation && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F7FA] text-[#0284C7] border border-[#BAE6FD] flex-shrink-0">
                  {selectedStation.id}
                </span>
              )}
            </div>
            <p className="text-xs text-[#4E7682] mt-0.5 truncate">
              {activeTab === 'spline'
                ? `${monthlyTrends.length} Periode Bulanan (${monthlyTrends[0]?.label} – ${
                    monthlyTrends[monthlyTrends.length - 1]?.label
                  })${selectedStation ? ` • ${selectedStation.name}` : ''}`
                : `${dailySeries.length} Hari Pantau • Lonjakan Nilai Max${
                    selectedStation ? ` • ${selectedStation.name}` : ' & Stasiun'
                  }`}
            </p>
          </div>
        </div>

        {/* Segmented Tab Toggle: guaranteed 1 line via flex-shrink-0 & whitespace-nowrap */}
        <div
          className="inline-flex items-center flex-shrink-0 whitespace-nowrap bg-[#F0FAFB] p-1 rounded-full border border-[#BCE8ED] self-start sm:self-auto"
          role="tablist"
          aria-label="Pilih mode grafik deret waktu"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'spline'}
            onClick={() => setActiveTab('spline')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === 'spline'
                ? 'bg-[#0284C7] text-white shadow-xs'
                : 'text-[#4E7682] hover:text-[#0D3843]'
            }`}
          >
            Tren Bulanan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'anomaly'}
            onClick={() => setActiveTab('anomaly')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
              activeTab === 'anomaly'
                ? 'bg-[#0284C7] text-white shadow-xs'
                : 'text-[#4E7682] hover:text-[#0D3843]'
            }`}
          >
            Puncak Absolut
          </button>
        </div>
      </div>

      {/* PILIHAN A: Interactive Spline Line Chart (Tren Bulanan) */}
      {activeTab === 'spline' && (
        <div className="flex-1 flex flex-col justify-between">
          <div className="relative w-full overflow-hidden bg-[#F8FDFF] rounded-2xl p-2 border border-[#D5F0F5]">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto max-h-[225px]"
            >
              <defs>
                <linearGradient id="bentoSplineGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284C7" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#0284C7" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[50, 75, 100].map((v) => (
                <text
                  key={v}
                  x={padLeft - 6}
                  y={getMonthY(v) + 3}
                  textAnchor="end"
                  fontSize="8.5"
                  fontWeight="600"
                  fill="#94A3B8"
                >
                  {v}
                </text>
              ))}

              <line
                x1={padLeft}
                y1={yMean50}
                x2={svgWidth - padRight}
                y2={yMean50}
                stroke="#10B981"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <text
                x={svgWidth - padRight}
                y={yMean50 - 4}
                textAnchor="end"
                fontSize="8.5"
                fontWeight="700"
                fill="#10B981"
              >
                Batas Baik (50)
              </text>

              <line
                x1={padLeft}
                y1={yMean100}
                x2={svgWidth - padRight}
                y2={yMean100}
                stroke="#F59E0B"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <text
                x={svgWidth - padRight}
                y={yMean100 - 4}
                textAnchor="end"
                fontSize="8.5"
                fontWeight="700"
                fill="#D97706"
              >
                Batas Sedang (100)
              </text>

              <path d={splineAreaPath} fill="url(#bentoSplineGrad)" />

              <path
                d={splinePath}
                fill="none"
                stroke="#0284C7"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {monthlyTrends.map((d, i) => {
                const pt = monthPoints[i];
                const isHovered = hoveredMonthIdx === i;
                const isHighest = d.period === highestMonth?.period;
                const isLowest = d.period === lowestMonth?.period;
                const dotColor =
                  d.avgIspu <= 50
                    ? '#10B981'
                    : isHighest
                    ? '#F59E0B'
                    : '#0284C7';
                const shortYear = `'${String(d.year).slice(-2)}`;

                return (
                  <g key={d.period}>
                    {(i === 0 ||
                      i === 3 ||
                      i === 6 ||
                      i === 9 ||
                      i === 12 ||
                      i === 15 ||
                      i === 18 ||
                      i === monthlyTrends.length - 1) && (
                      <text
                        x={pt.x}
                        y={svgHeight - 8}
                        fontSize="8.5"
                        fill="#64748B"
                        fontWeight="600"
                        textAnchor="middle"
                      >
                        {d.monthShort} {shortYear}
                      </text>
                    )}

                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 6 : isHighest || isLowest ? 4.5 : 3.2}
                      fill={dotColor}
                      stroke="#FFFFFF"
                      strokeWidth={1.8}
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredMonthIdx(i)}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {hoveredMonthIdx !== null && monthlyTrends[hoveredMonthIdx] && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-[#0D3843] text-white px-3 py-1.5 rounded-xl shadow-lg border border-white/20 text-xs flex items-center gap-2 pointer-events-none z-10 whitespace-nowrap">
                <span className="font-bold">
                  {monthlyTrends[hoveredMonthIdx].label}:
                </span>
                <span className="text-[#38BDF8] font-extrabold">
                  Mean {monthlyTrends[hoveredMonthIdx].avgIspu.toFixed(1)} ISPU
                </span>
                <span className="text-[#CBD5E1] text-[11px]">
                  (Puncak: {monthlyTrends[hoveredMonthIdx].maxIspu} di{' '}
                  {getStationCode(monthlyTrends[hoveredMonthIdx].peakStation)})
                </span>
              </div>
            )}
          </div>

          <div className="mt-3 pt-2 border-t border-[#F0FAFB] flex flex-wrap items-center justify-between text-[11px] text-[#64748B] gap-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] flex-shrink-0" />
              <span>
                <strong className="text-[#0D3843]">
                  Rata-Rata Tertinggi:
                </strong>{' '}
                {highestMonth?.label} ({highestMonth?.avgIspu.toFixed(1)} ISPU)
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] flex-shrink-0" />
              <span>
                <strong className="text-[#0D3843]">
                  Rata-Rata Terendah:
                </strong>{' '}
                {lowestMonth?.label} ({lowestMonth?.avgIspu.toFixed(1)} ISPU
                {lowestMonth && lowestMonth.avgIspu <= 50
                  ? ' • Kategori Baik'
                  : ''}
                )
              </span>
            </span>
          </div>
        </div>
      )}

      {/* PILIHAN B: Redesigned Spike / Lollipop + Muted Baseline Chart (Puncak Absolut Harian) */}
      {activeTab === 'anomaly' && (
        <div className="flex-1 flex flex-col justify-between">
          <div className="relative w-full overflow-hidden bg-[#F8FDFF] rounded-2xl p-2 border border-[#D5F0F5]">
            <svg
              ref={anomalySvgRef}
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto max-h-[190px] cursor-crosshair"
              onMouseMove={handleAnomalySvgMouseMove}
              onMouseLeave={() => setHoveredDailyPoint(null)}
            >
              <defs>
                <linearGradient
                  id="mutedBaselineGrad"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[50, 100, 150, 200].map((v) => (
                <text
                  key={v}
                  x={padLeft - 6}
                  y={getDailyY(v) + 3}
                  textAnchor="end"
                  fontSize="8.5"
                  fontWeight="600"
                  fill="#94A3B8"
                >
                  {v}
                </text>
              ))}

              <line
                x1={padLeft}
                y1={yDaily100}
                x2={svgWidth - padRight}
                y2={yDaily100}
                stroke="#F59E0B"
                strokeWidth="0.85"
                strokeDasharray="3 3"
                strokeOpacity="0.65"
              />
              <text
                x={svgWidth - padRight - 2}
                y={yDaily100 - 3}
                textAnchor="end"
                fontSize="7.5"
                fontWeight="600"
                fill="#D97706"
                fillOpacity="0.85"
              >
                Tidak Sehat (100)
              </text>

              <line
                x1={padLeft}
                y1={yDaily200}
                x2={svgWidth - padRight}
                y2={yDaily200}
                stroke="#EF4444"
                strokeWidth="0.9"
                strokeDasharray="3 3"
                strokeOpacity="0.7"
              />
              <text
                x={svgWidth - padRight - 2}
                y={yDaily200 - 3}
                textAnchor="end"
                fontSize="7.5"
                fontWeight="700"
                fill="#EF4444"
                fillOpacity="0.9"
              >
                Sangat Tidak Sehat (200)
              </text>

              <path d={dailyAreaPath} fill="url(#mutedBaselineGrad)" />
              <polyline
                fill="none"
                stroke="#CBD5E1"
                strokeOpacity="0.75"
                strokeWidth="1"
                points={dailyPolylinePoints}
              />

              {thresholdSpikes.map(({ rec, x, y }) => (
                <line
                  key={`sp-${rec.dateStr}`}
                  x1={x}
                  y1={yDaily100}
                  x2={x}
                  y2={y}
                  stroke={rec.maxIspu > 200 ? '#EF4444' : '#F59E0B'}
                  strokeWidth={rec.maxIspu >= 142 ? '1.35' : '0.8'}
                  strokeOpacity={rec.maxIspu >= 142 ? '0.55' : '0.22'}
                />
              ))}

              {topMarkers.map(({ rec, rank, x, y }) => {
                const isPeakOne = rank === 1;
                const isActive =
                  activeDailyTooltip?.dateStr === rec.dateStr;
                const markerColor = isPeakOne ? '#EF4444' : '#F59E0B';

                return (
                  <g
                    key={`marker-${rec.dateStr}`}
                    className="cursor-pointer"
                    onMouseEnter={() => {
                      setSelectedAnomaly(rec);
                      setHoveredDailyPoint(rec);
                    }}
                    onClick={() => {
                      setSelectedAnomaly(rec);
                      handleStationClick(rec.station);
                    }}
                  >
                    <line
                      x1={x}
                      y1={baselineY}
                      x2={x}
                      y2={y}
                      stroke={markerColor}
                      strokeWidth={isPeakOne ? '2' : '1.4'}
                      strokeOpacity={isPeakOne ? '0.85' : '0.6'}
                    />

                    {(isPeakOne || isActive) && (
                      <>
                        <circle
                          cx={x}
                          cy={y}
                          r={isPeakOne ? 9.5 : 7.5}
                          fill={markerColor}
                          fillOpacity={isPeakOne ? 0.18 : 0.15}
                        />
                        <circle
                          cx={x}
                          cy={y}
                          r={isPeakOne ? 6.5 : 5.5}
                          fill="none"
                          stroke={markerColor}
                          strokeWidth={1.2}
                          strokeOpacity={0.75}
                        />
                      </>
                    )}

                    <circle
                      cx={x}
                      cy={y}
                      r={isPeakOne ? 4.4 : isActive ? 4 : 3.3}
                      fill={markerColor}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  </g>
                );
              })}

              {annotatedPeaks.map(
                ({ rec, rank, stCode, x, y, badgeX, badgeY, anchor }) => {
                  const isPeakOne = rank === 1;
                  const shortDate = rec.displayDate
                    .replace('2024', "'24")
                    .replace('2025', "'25");
                  const labelText = `${stCode} • ${rec.maxIspu} (${shortDate})`;
                  const pillW = isPeakOne ? 106 : 100;
                  const pillH = 15;
                  const rectX =
                    anchor === 'start'
                      ? badgeX
                      : anchor === 'end'
                      ? badgeX - pillW
                      : badgeX - pillW / 2;
                  const rectY = badgeY - pillH + 3;
                  const textX = rectX + pillW / 2;

                  return (
                    <g
                      key={`badge-${rec.dateStr}`}
                      className="cursor-pointer"
                      onClick={() => {
                        setSelectedAnomaly(rec);
                        handleStationClick(rec.station);
                      }}
                    >
                      <line
                        x1={x}
                        y1={y - 4}
                        x2={
                          anchor === 'start'
                            ? rectX + 12
                            : anchor === 'end'
                            ? rectX + pillW - 12
                            : textX
                        }
                        y2={rectY + pillH}
                        stroke={isPeakOne ? '#EF4444' : '#D97706'}
                        strokeWidth="1"
                        strokeOpacity="0.7"
                      />
                      <rect
                        x={rectX}
                        y={rectY}
                        width={pillW}
                        height={pillH}
                        rx={4.5}
                        fill={isPeakOne ? '#FEF2F2' : '#FFFBEB'}
                        stroke={isPeakOne ? '#EF4444' : '#F59E0B'}
                        strokeWidth={isPeakOne ? '1.2' : '0.95'}
                      />
                      <text
                        x={textX}
                        y={rectY + 10.5}
                        textAnchor="middle"
                        fontSize="7.4"
                        fontWeight="800"
                        fill={isPeakOne ? '#B91C1C' : '#B45309'}
                      >
                        {labelText}
                      </text>
                    </g>
                  );
                }
              )}

              {hoveredDailyPoint && (
                <g className="pointer-events-none">
                  {(() => {
                    const hIdx = dailySeries.findIndex(
                      (d) => d.dateStr === hoveredDailyPoint.dateStr
                    );
                    if (hIdx < 0) return null;
                    const hx = getDailyX(hIdx);
                    const hy = getDailyY(hoveredDailyPoint.maxIspu);
                    return (
                      <>
                        <line
                          x1={hx}
                          y1={padTop}
                          x2={hx}
                          y2={baselineY}
                          stroke="#0284C7"
                          strokeWidth="0.9"
                          strokeDasharray="2 2"
                          strokeOpacity="0.55"
                        />
                        <circle
                          cx={hx}
                          cy={hy}
                          r={3.5}
                          fill="#0284C7"
                          stroke="#FFFFFF"
                          strokeWidth="1.3"
                        />
                      </>
                    );
                  })()}
                </g>
              )}

              {[
                { idx: 0, label: "Jan '24" },
                { idx: Math.floor(dailySeries.length * 0.26), label: "Jul '24" },
                { idx: Math.floor(dailySeries.length * 0.52), label: "Jan '25" },
                { idx: Math.floor(dailySeries.length * 0.78), label: "Jul '25" },
                { idx: Math.max(0, dailySeries.length - 1), label: "Nov '25" }
              ].map((tick) => (
                <text
                  key={tick.label}
                  x={getDailyX(
                    Math.min(Math.max(0, dailySeries.length - 1), tick.idx)
                  )}
                  y={svgHeight - 7}
                  fontSize="8.5"
                  fill="#64748B"
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {tick.label}
                </text>
              ))}
            </svg>

            {activeDailyTooltip && (
              <div className="mt-1 px-3 py-1.5 rounded-xl bg-[#0D3843] text-white text-xs flex items-center justify-between gap-2 whitespace-nowrap overflow-x-auto">
                <div className="flex items-center gap-1.5 min-w-0">
                  <AlertTriangle
                    className={`w-3.5 h-3.5 flex-shrink-0 ${
                      activeDailyTooltip.maxIspu > 200
                        ? 'text-[#EF4444]'
                        : 'text-[#F59E0B]'
                    }`}
                  />
                  <span className="font-bold">
                    {activeDailyTooltip.displayDate}
                  </span>
                  <span className="text-[#94A3B8]">•</span>
                  <span className="text-[#38BDF8] font-semibold truncate">
                    {activeDailyTooltip.station}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className="font-extrabold text-[#FDE68A]">
                    Max: {activeDailyTooltip.maxIspu} ISPU (
                    {activeDailyTooltip.pollutant})
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/15 text-white">
                    {activeDailyTooltip.category}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {annotatedPeaks.map(({ rec, rank, stCode }) => {
              const isSelected = activeDailyTooltip?.dateStr === rec.dateStr;
              const badgeStyle =
                STATION_BADGE_COLORS[stCode] || STATION_BADGE_COLORS.DKI3;
              return (
                <button
                  key={rec.dateStr}
                  type="button"
                  onMouseEnter={() => {
                    setSelectedAnomaly(rec);
                    setHoveredDailyPoint(rec);
                  }}
                  onMouseLeave={() => setHoveredDailyPoint(null)}
                  onClick={() => {
                    setSelectedAnomaly(rec);
                    handleStationClick(rec.station);
                  }}
                  className={`px-2 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFFBEB] border-[#F59E0B] shadow-2xs'
                      : 'bg-[#F8FDFF] border-[#D5F0F5] hover:border-[#0284C7]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#0D3843] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor:
                            rank === 1 ? '#EF4444' : badgeStyle.dot
                        }}
                      />
                      <span>{stCode}</span>
                    </span>
                    <span
                      className={
                        rec.maxIspu > 200
                          ? 'text-[#EF4444]'
                          : 'text-[#D97706]'
                      }
                    >
                      {rec.maxIspu}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#64748B] truncate whitespace-nowrap">
                    {rec.displayDate} • {rec.pollutant}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-1.5 border-t border-[#F0FAFB] text-[11px] text-[#64748B] flex items-center gap-1.5 whitespace-nowrap overflow-hidden">
            <Info className="w-3.5 h-3.5 text-[#0284C7] flex-shrink-0" />
            <span className="truncate">
              Rekor tertinggi {selectedStation ? selectedStation.id : 'CSV'}:{' '}
              <strong className="text-[#0D3843]">
                {topAnomalies[0]?.displayDate} ({topAnomalies[0]?.maxIspu} ISPU •{' '}
                {topAnomalies[0]?.category})
              </strong>{' '}
              di {topAnomalies[0]?.station}.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
