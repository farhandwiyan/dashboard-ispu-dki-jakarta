import React, { useState } from 'react';
import { ExecutiveScorecards } from '../components/bento/ExecutiveScorecards';
import { TemporalTrendPanel } from '../components/bento/TemporalTrendPanel';
import { SpatialMapPanel, EnlargedSpatialMap } from '../components/bento/SpatialMapPanel';
import { RankingBarPanel } from '../components/bento/RankingBarPanel';
import { YoYStackedBarPanel } from '../components/bento/YoYStackedBarPanel';
import { HexaMetricGridPanel } from '../components/bento/HexaMetricGridPanel';
import { SearchBarWidget } from '../components/bento/SearchBarWidget';
import { LayoutGrid } from '../components/ui/LayoutGrid';
import { StationData, EXECUTIVE_SUMMARY, STATIONS } from '../utils/dataParser';
import { getIspuCategory } from '../utils/colorMapping';
import { Filter, Maximize2, RotateCcw, Wind, X } from 'lucide-react';

function getInitialUjiState(): {
  ujiTask: string | null;
  initialStation: StationData | null;
  initialKecamatan: string | null;
} {
  if (typeof window === 'undefined') {
    return { ujiTask: null, initialStation: null, initialKecamatan: null };
  }
  const params = new URLSearchParams(window.location.search);
  const ujiTask = params.get('uji')?.toUpperCase() || null;
  if (ujiTask === 'B2') {
    const dki3 = STATIONS.find((s) => s.id === 'DKI3') || null;
    return { ujiTask, initialStation: dki3, initialKecamatan: 'JAGAKARSA' };
  }
  return { ujiTask, initialStation: null, initialKecamatan: null };
}

export const BentoDashboardPage: React.FC = () => {
  const initUji = getInitialUjiState();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStationFilter, setSelectedStationFilter] =
    useState<StationData | null>(initUji.initialStation);
  const [selectedKecamatan, setSelectedKecamatan] = useState<string | null>(
    initUji.initialKecamatan
  );
  const [modalStation, setModalStation] = useState<StationData | null>(null);
  const [resetCount, setResetCount] = useState(0);

  const handleSelectStationFilter = (st: StationData, kecName?: string) => {
    setSelectedStationFilter(st);
    setSelectedKecamatan(kecName || null);
  };

  const handleResetFilter = () => {
    setSelectedStationFilter(null);
    setSelectedKecamatan(null);
    setSearchQuery('');
    setModalStation(null);
    setResetCount((c) => c + 1);
  };

  const handleOpenDetailModal = (st: StationData, kecName?: string) => {
    setSelectedStationFilter(st);
    setSelectedKecamatan(kecName || null);
    setModalStation(st);
  };

  const handleCloseModal = () => {
    setModalStation(null);
  };

  const avgCat = modalStation ? getIspuCategory(modalStation.avgIspu) : null;
  const maxCat = modalStation ? getIspuCategory(modalStation.maxIspu) : null;

  return (
    <div
      data-uji-dashboard="1"
      data-active-station={selectedStationFilter?.id ?? ''}
      data-reset-count={String(resetCount)}
    >
      <LayoutGrid
        header={
          <header className="relative z-40 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/75 backdrop-blur-md rounded-[24px] p-4 sm:p-5 border border-white/70 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284C7] to-[#38BDF8] flex items-center justify-center text-white shadow-sm flex-shrink-0">
                <Wind className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold text-[#0D3843] tracking-tight">
                    Dashboard ISPU DKI Jakarta (2024 – 2025)
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                    {EXECUTIVE_SUMMARY.totalRows.toLocaleString('id-ID')} Baris `data_bersih.csv`
                  </span>
                </div>
                <p className="text-xs text-[#4E7682] mt-0.5">
                  Arsitektur 3 Zona Hierarki Visual (Permen LHK 14/2020 & PP 22/2021) • 23 Periode Data Kontinu
                </p>
              </div>
            </div>

            {/* Header Right: Search Bar */}
            <div className="w-full md:w-88 flex-shrink-0">
              <SearchBarWidget
                placeholder="Cari kecamatan"
                onSearch={(q) => setSearchQuery(q)}
                onSelectResult={(st, kec) => handleSelectStationFilter(st, kec)}
              />
            </div>
          </header>
        }
        zone1={
          <div className="flex flex-col gap-3">
            <ExecutiveScorecards />

            {selectedStationFilter && (
              <div
                className="bg-white/90 backdrop-blur-md rounded-[18px] px-4 py-2.5 border border-[#BAE6FD] shadow-xs flex flex-wrap items-center justify-between gap-2.5"
                role="status"
                aria-label="Filter wilayah aktif"
              >
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E6F7FA] text-[#0284C7] font-bold border border-[#BAE6FD]">
                    <Filter className="w-3.5 h-3.5" />
                    Filter Aktif: {selectedStationFilter.name}
                  </span>
                  {selectedKecamatan && (
                    <span className="px-2.5 py-1 rounded-full bg-[#FFFBEB] text-[#B45309] font-bold border border-[#FDE68A]">
                      Kec. {selectedKecamatan}
                    </span>
                  )}
                  <span className="text-[#4E7682] font-medium">
                    Mean {selectedStationFilter.avgIspu.toFixed(1)} ISPU • Puncak{' '}
                    {selectedStationFilter.maxIspu} ISPU •{' '}
                    {selectedStationFilter.observationCount} Hari
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenDetailModal(
                        selectedStationFilter,
                        selectedKecamatan || undefined
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#F0F9FF] text-[#0284C7] border border-[#BAE6FD] hover:bg-[#E0F2FE] transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    Detail & Peta Fokus
                  </button>
                  <button
                    id="reset-filter-btn"
                    type="button"
                    onClick={handleResetFilter}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#0D3843] text-white hover:bg-[#14A9BC] transition-colors cursor-pointer shadow-2xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Filter
                  </button>
                </div>
              </div>
            )}
          </div>
        }
        zone2Left={<TemporalTrendPanel selectedStation={selectedStationFilter} />}
        zone2Right={
          <SpatialMapPanel
            searchQuery={searchQuery}
            selectedStationId={selectedStationFilter?.id ?? null}
            onSelectStation={handleSelectStationFilter}
          />
        }
        zone3Left={
          <RankingBarPanel
            selectedStationId={selectedStationFilter?.id ?? null}
            onSelectStation={(s) => handleSelectStationFilter(s)}
          />
        }
        zone3Right={<YoYStackedBarPanel selectedStation={selectedStationFilter} />}
        zone3Bottom={
          <HexaMetricGridPanel selectedStation={selectedStationFilter} />
        }
        footer={
          <footer className="bg-white/75 backdrop-blur-md rounded-[20px] px-4 sm:px-5 py-3.5 border border-white/70 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-[#4E7682]">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-center sm:text-left">
              <span className="font-semibold text-[#0D3843]">Sumber Data:</span>
              <span>Dinas Lingkungan Hidup DKI Jakarta</span>
              <span className="text-[#94A3B8]">•</span>
              <span className="px-2 py-0.5 rounded-md bg-[#F0F9FF] text-[#0284C7] font-semibold border border-[#BAE6FD]">
                data_bersih.csv ({EXECUTIVE_SUMMARY.totalRows.toLocaleString('id-ID')} observasi • 5 SPKU)
              </span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] font-semibold flex-shrink-0">
              <span className="inline-block w-2 h-2 rounded-full bg-[#10B981]" />
              <span>42 Poligon Kecamatan Terhubung (jakarta_kecamatan.geojson)</span>
            </div>
          </footer>
        }
        modal={
          modalStation && avgCat && maxCat ? (
            <div
              className="fixed inset-0 z-[2000] flex items-center justify-center p-4 sm:p-6 bg-[#0D3843]/45 backdrop-blur-sm overflow-y-auto"
              role="dialog"
              aria-modal="true"
              onClick={(e) => {
                if (e.target === e.currentTarget) handleCloseModal();
              }}
            >
              <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch my-auto animate-in fade-in zoom-in duration-200">
                {/* Left Column: Detail Informasi Stasiun */}
                <div className="lg:col-span-5 bg-white rounded-[28px] w-full p-6 shadow-2xl border border-[#CDEAEF] relative flex flex-col justify-between">
                  <div>
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="lg:hidden absolute top-5 right-5 p-2 rounded-full text-[#88A2AA] hover:text-[#0D3843] hover:bg-[#F0FAFB] transition-colors cursor-pointer"
                      aria-label="Tutup"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div className="flex items-center gap-2 flex-wrap mb-3">
                      <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-[#F0F9FF] text-[#0284C7] border border-[#BAE6FD]">
                        {modalStation.id} • {modalStation.city} ({modalStation.observationCount} Hari)
                      </span>
                      {selectedKecamatan && (
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
                          Kec. {selectedKecamatan}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-[#0D3843] mb-1">
                      {modalStation.name}
                    </h3>
                    <p className="text-xs text-[#4E7682] mb-4">
                      {modalStation.address}
                    </p>

                    <div className="grid grid-cols-2 gap-3 mb-5 text-center">
                      <div className="p-3 rounded-2xl bg-[#F8FDFF] border border-[#BAE6FD]">
                        <div className="text-[11px] text-[#64748B]">Rata-rata ISPU (`max`)</div>
                        <div className="text-2xl font-bold text-[#0D3843] mt-0.5">
                          {modalStation.avgIspu.toFixed(1)}
                        </div>
                        <span
                          className="inline-block mt-1 px-2.5 py-0.5 text-[10px] font-bold text-white rounded-full"
                          style={{ backgroundColor: avgCat.color }}
                        >
                          {avgCat.label}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A]">
                        <div className="text-[11px] text-[#64748B]">Puncak Absolut (`max`)</div>
                        <div
                          className="text-2xl font-bold mt-0.5"
                          style={{ color: maxCat.color }}
                        >
                          {modalStation.maxIspu}
                        </div>
                        <span
                          className="inline-block mt-1 px-2.5 py-0.5 text-[10px] font-bold text-white rounded-full"
                          style={{ backgroundColor: maxCat.color }}
                        >
                          {maxCat.label}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5 text-xs mb-5">
                      <div className="flex justify-between gap-2 py-1.5 border-b border-[#F0FAFB]">
                        <span className="text-[#64748B]">Polutan Kritis Dominan:</span>
                        <span className="font-bold text-[#0D3843] text-right">
                          {modalStation.criticalPollutant} ({modalStation.criticalRatioPercent}%)
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5 border-b border-[#F0FAFB]">
                        <span className="text-[#64748B]">Mean PM2.5 / PM10:</span>
                        <span className="font-bold text-[#0D3843] text-right">
                          {modalStation.pm25} / {modalStation.pm10} ISPU
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5 border-b border-[#F0FAFB]">
                        <span className="text-[#64748B]">Mean SO2 / CO / O3 / NO2:</span>
                        <span className="font-bold text-[#0D3843] text-right">
                          {modalStation.so2} / {modalStation.co} / {modalStation.o3} / {modalStation.no2}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5 border-b border-[#F0FAFB]">
                        <span className="text-[#64748B]">Tipologi Wilayah:</span>
                        <span className="font-semibold text-[#0D3843] text-right">
                          {modalStation.typology}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="w-full py-2.5 rounded-full bg-[#0284C7] text-white font-semibold text-xs hover:bg-[#0369A1] transition-colors cursor-pointer"
                  >
                    Tutup Rincian Stasiun
                  </button>
                </div>

                {/* Right Column: Peta Interaktif yang Diperbesar */}
                <div className="lg:col-span-7">
                  <EnlargedSpatialMap
                    selectedStation={modalStation}
                    selectedKecamatan={selectedKecamatan}
                    onSelectStation={handleOpenDetailModal}
                    onClose={handleCloseModal}
                  />
                </div>
              </div>
            </div>
          ) : null
        }
      />
    </div>
  );
};
