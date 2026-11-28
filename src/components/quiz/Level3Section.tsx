import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Clock, EyeOff } from 'lucide-react';
import {
  CBQ_OPTIONS,
  CONFIDENCE_LABELS,
  CbqCode,
  KPI_OPTIONS,
  KpiCode,
  L3DiagramSpec,
  Level3ItemResult,
  PersonaCode
} from '../../utils/quizConfig';
import { TrendChart } from '../charts/TrendChart';
import { RankingBar } from '../charts/RankingBar';
import { BlindedChoroplethSvg } from './BlindedChoroplethSvg';
import { PersonaBanner, StepHeader } from './QuizStepsIntro';

const KPI_LETTERS = ['A', 'B', 'C'];

export const Level3IntroStep: React.FC<{
  persona: PersonaCode;
  kpiOrder: KpiCode[];
  cbqOrder: CbqCode[];
  onNext: () => void;
}> = ({ persona, kpiOrder, cbqOrder, onNext }) => {
  return (
    <section className="bento-card p-6 sm:p-8 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm space-y-5">
      <StepHeader
        kicker="Bagian 1"
        title="Tebak makna diagram tanpa judul"
        subtitle="Anda akan melihat 3 diagram dari dashboard ISPU, satu per satu dalam urutan acak. Judul, nama indikator, dan keterangan sengaja disembunyikan."
      />

      <PersonaBanner persona={persona} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { no: 1, title: 'Pilih informasi', desc: 'Apa yang ditampilkan diagram (KPI)?' },
          { no: 2, title: 'Pilih pertanyaan', desc: 'Pertanyaan apa yang bisa dijawabnya (CBQ)?' },
          { no: 3, title: 'Kunci & nilai yakin', desc: 'Seberapa yakin Anda (skala 1–5)?' }
        ].map((step) => (
          <div
            key={step.no}
            className="p-4 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]"
          >
            <span className="inline-flex w-6 h-6 rounded-full bg-[#0284C7] text-white text-xs font-extrabold items-center justify-center mb-2">
              {step.no}
            </span>
            <b className="block text-sm text-[#0D3843]">{step.title}</b>
            <small className="block text-xs text-[#4E7682] mt-0.5">
              {step.desc}
            </small>
          </div>
        ))}
      </div>

      <div className="p-4 sm:p-5 rounded-2xl bg-[#F3FAFB] border border-[#CDEAEF]">
        <p className="text-xs text-[#4E7682] mb-3">
          Pilihan jawaban berikut{' '}
          <strong className="text-[#0D3843]">sama untuk ketiga diagram</strong>,
          dengan urutan yang sama. Baca dulu sekarang; diagram belum ditampilkan.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-[#D5F0F5]">
            <span className="block text-xs font-extrabold uppercase tracking-wider text-[#0284C7] mb-2.5">
              Informasi (KPI) yang ditampilkan
            </span>
            <ul className="space-y-2.5">
              {kpiOrder.map((code, idx) => (
                <li key={code} className="flex items-start gap-2.5 text-xs">
                  <span className="w-6 h-6 rounded-lg bg-[#E6F7FA] text-[#0284C7] font-extrabold flex items-center justify-center flex-shrink-0 border border-[#BAE6FD]">
                    {KPI_LETTERS[idx]}
                  </span>
                  <span>
                    <b className="block text-[#0D3843]">{KPI_OPTIONS[code].tag}</b>
                    <span className="text-[#4E7682]">{KPI_OPTIONS[code].text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[#D5F0F5]">
            <span className="block text-xs font-extrabold uppercase tracking-wider text-[#0284C7] mb-2.5">
              Pertanyaan (CBQ) yang dijawab
            </span>
            <ul className="space-y-2.5">
              {cbqOrder.map((code, idx) => (
                <li key={code} className="flex items-start gap-2.5 text-xs">
                  <span className="w-6 h-6 rounded-lg bg-[#FFFBEB] text-[#B45309] font-extrabold flex items-center justify-center flex-shrink-0 border border-[#FDE68A]">
                    {idx + 1}
                  </span>
                  <span>
                    <b className="block text-[#0D3843]">{CBQ_OPTIONS[code].tag}</b>
                    <span className="text-[#4E7682]">{CBQ_OPTIONS[code].text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
        <Clock className="w-4 h-4 text-[#D97706] flex-shrink-0" />
        <span>
          Waktu baca dihitung otomatis sejak diagram muncul sampai Anda menekan{' '}
          <strong>Kunci jawaban</strong>. Jawab spontan; menebak diperbolehkan.
        </span>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
        >
          <span>Saya siap</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};

export const Level3DiagramStep: React.FC<{
  diagram: L3DiagramSpec;
  index: number;
  persona: PersonaCode;
  kpiOrder: KpiCode[];
  cbqOrder: CbqCode[];
  onDone: (result: Level3ItemResult) => void;
}> = ({ diagram, index, persona, kpiOrder, cbqOrder, onDone }) => {
  const [phase, setPhase] = useState<'ready' | 'count' | 'show' | 'conf'>('ready');
  const [countdown, setCountdown] = useState(3);
  const [selectedKpi, setSelectedKpi] = useState<KpiCode | null>(null);
  const [selectedCbq, setSelectedCbq] = useState<CbqCode | null>(null);
  const [latency, setLatency] = useState(0);
  const shownAtRef = useRef(0);

  useEffect(() => {
    if (phase !== 'count') return;
    const timer = window.setTimeout(() => {
      if (countdown > 1) {
        setCountdown((c) => c - 1);
      } else {
        setPhase('show');
      }
    }, 550);
    return () => window.clearTimeout(timer);
  }, [phase, countdown]);

  useEffect(() => {
    if (phase !== 'show') return;
    const rafId = window.requestAnimationFrame(() => {
      shownAtRef.current = performance.now();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [phase]);

  const handleLock = () => {
    if (!selectedKpi || !selectedCbq) return;
    const elapsedSec = Math.max(0.1, (performance.now() - shownAtRef.current) / 1000);
    setLatency(elapsedSec);
    setPhase('conf');
  };

  const handleConfidence = (confScore: number) => {
    if (!selectedKpi || !selectedCbq) return;
    const kpiOk = selectedKpi === diagram.key.kpi;
    const cbqOk = selectedCbq === diagram.key.cbq;
    const e2e = kpiOk && cbqOk;
    onDone({
      diagram: diagram.id,
      order: index + 1,
      kpi: selectedKpi,
      cbq: selectedCbq,
      kpiOk,
      cbqOk,
      e2e,
      latency,
      confidence: confScore,
      lucky: e2e && confScore <= 2
    });
  };

  const progressTrack = (
    <div className="flex items-center justify-between gap-3 mb-5 pb-3 border-b border-[#E6F0F3]">
      <span className="text-xs font-extrabold uppercase tracking-wider text-[#0284C7]">
        Diagram {index + 1} / 3
      </span>
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`h-2 rounded-full transition-all ${
              i < index
                ? 'w-7 bg-[#10B981]'
                : i === index
                ? 'w-10 bg-[#0284C7]'
                : 'w-5 bg-[#E2E8F0]'
            }`}
          />
        ))}
      </div>
    </div>
  );

  if (phase === 'ready') {
    return (
      <section className="bento-card p-6 sm:p-10 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm text-center">
        {progressTrack}
        <div className="py-8 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-[#E6F7FA] text-[#0284C7] border border-[#BAE6FD] flex items-center justify-center mx-auto mb-4">
            <EyeOff className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#0D3843]">
            Siap melihat diagram berikutnya?
          </h2>
          <p className="text-xs sm:text-sm text-[#4E7682] mt-2">
            Diagram muncul setelah hitung mundur singkat, dan waktu baca langsung
            berjalan.
          </p>
          <button
            type="button"
            onClick={() => {
              setCountdown(3);
              setPhase('count');
            }}
            className="mt-6 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-md transition-all cursor-pointer"
          >
            Tampilkan diagram
          </button>
        </div>
      </section>
    );
  }

  if (phase === 'count') {
    return (
      <section className="bento-card p-6 sm:p-10 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm text-center">
        {progressTrack}
        <div className="py-16">
          <span className="inline-flex w-24 h-24 rounded-full bg-[#E6F7FA] border-4 border-[#4FD1DE] text-[#0284C7] text-4xl font-extrabold items-center justify-center animate-pulse">
            {countdown}
          </span>
          <p className="text-xs text-[#64748B] mt-4 font-semibold">
            Menyiapkan stimulus tanpa judul…
          </p>
        </div>
      </section>
    );
  }

  if (phase === 'conf') {
    return (
      <section className="bento-card p-6 sm:p-8 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm">
        {progressTrack}
        <div className="max-w-xl mx-auto text-center py-4">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] mb-3">
            Jawaban terkunci ({latency.toFixed(1).replace('.', ',')} dtk)
          </span>
          <h2 className="text-xl font-bold text-[#0D3843]">
            Seberapa yakin dengan jawaban tadi?
          </h2>
          <p className="text-xs text-[#4E7682] mt-1 mb-6">
            Pilih skala keyakinan Anda (1 = menebak, 5 = sangat yakin).
          </p>

          <div
            className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
            role="group"
            aria-label="Tingkat keyakinan"
          >
            {CONFIDENCE_LABELS.map((label, idx) => {
              const score = idx + 1;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleConfidence(score)}
                  className="p-3.5 rounded-2xl border border-[#CDEAEF] bg-[#F8FDFF] hover:bg-[#0284C7] hover:text-white hover:border-[#0284C7] text-[#0D3843] transition-all cursor-pointer group"
                >
                  <b className="block text-lg font-extrabold">{score}</b>
                  <small className="block text-[11px] text-[#4E7682] group-hover:text-white/90 mt-0.5 leading-tight">
                    {label}
                  </small>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bento-card p-5 sm:p-7 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm">
      {progressTrack}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Blinded Stimulus */}
        <figure className="xl:col-span-6 space-y-2.5">
          {diagram.id === 'D1' && <BlindedChoroplethSvg />}
          {diagram.id === 'D2' && <TrendChart blinded />}
          {diagram.id === 'D3' && <RankingBar blinded />}
          <figcaption className="flex items-center gap-1.5 text-[11px] text-[#64748B] px-1">
            <EyeOff className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>Judul, legenda, dan keterangan disembunyikan (Blinded Test)</span>
          </figcaption>
        </figure>

        {/* Question + KPI & CBQ Choices */}
        <div className="xl:col-span-6 space-y-4">
          <p className="p-4 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD] text-xs sm:text-sm font-semibold text-[#0D3843] leading-relaxed">
            {diagram.question[persona]}
          </p>

          <div className="space-y-4">
            <fieldset className="p-4 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]">
              <legend className="px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#0284C7]">
                Informasi (KPI) yang ditampilkan
              </legend>
              <div className="space-y-2 mt-1">
                {kpiOrder.map((code, idx) => {
                  const active = selectedKpi === code;
                  return (
                    <label
                      key={code}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                        active
                          ? 'bg-white border-[#0284C7] ring-2 ring-[#4FD1DE]/40'
                          : 'bg-white/75 border-[#E2EEF2] hover:border-[#14A9BC]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="kpi"
                        checked={active}
                        onChange={() => setSelectedKpi(code)}
                        className="sr-only"
                      />
                      <span
                        className={`w-6 h-6 rounded-lg font-extrabold flex items-center justify-center flex-shrink-0 ${
                          active
                            ? 'bg-[#0284C7] text-white'
                            : 'bg-[#E6F7FA] text-[#0284C7]'
                        }`}
                      >
                        {KPI_LETTERS[idx]}
                      </span>
                      <span>
                        <b className="block text-[#0D3843]">
                          {KPI_OPTIONS[code].tag}
                        </b>
                        <span className="text-[#4E7682]">
                          {KPI_OPTIONS[code].text}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="p-4 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]">
              <legend className="px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                Pertanyaan (CBQ) yang dijawab
              </legend>
              <div className="space-y-2 mt-1">
                {cbqOrder.map((code, idx) => {
                  const active = selectedCbq === code;
                  return (
                    <label
                      key={code}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                        active
                          ? 'bg-white border-[#F59E0B] ring-2 ring-[#FFC23D]/45'
                          : 'bg-white/75 border-[#E2EEF2] hover:border-[#F59E0B]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="cbq"
                        checked={active}
                        onChange={() => setSelectedCbq(code)}
                        className="sr-only"
                      />
                      <span
                        className={`w-6 h-6 rounded-lg font-extrabold flex items-center justify-center flex-shrink-0 ${
                          active
                            ? 'bg-[#FFC23D] text-[#0D3843]'
                            : 'bg-[#FFFBEB] text-[#B45309]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span>
                        <b className="block text-[#0D3843]">
                          {CBQ_OPTIONS[code].tag}
                        </b>
                        <span className="text-[#4E7682]">
                          {CBQ_OPTIONS[code].text}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <button
            type="button"
            disabled={!selectedKpi || !selectedCbq}
            onClick={handleLock}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-[#CBD5E1] disabled:cursor-not-allowed text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Kunci jawaban</span>
          </button>
        </div>
      </div>
    </section>
  );
};
