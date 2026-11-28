import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronUp,
  Flag,
  MousePointerClick,
  Send,
  Timer,
  X
} from 'lucide-react';
import {
  Level4TaskResult,
  PERSONAS,
  PersonaCode,
  QuizTaskSpec,
  checkFieldAnswer,
  sanitizeText
} from '../../utils/quizConfig';
import {
  TrackerHandle,
  attachDashboardTracker,
  readDashboardState
} from '../../utils/iframeTracker';
import { PersonaBanner, StepHeader } from './QuizStepsIntro';

function formatSeconds(sec: number): string {
  return `${sec.toFixed(1).replace('.', ',')} s`;
}

export const Level4IntroStep: React.FC<{
  persona: PersonaCode;
  tasks: QuizTaskSpec[];
  onNext: () => void;
}> = ({ persona, tasks, onNext }) => {
  return (
    <section className="bento-card p-6 sm:p-8 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm space-y-5">
      <StepHeader
        kicker="Bagian 2"
        title="Misi pada dashboard sungguhan"
        subtitle="Peta koroplet, batang peringkat, pencarian kecamatan, dan tab grafik bisa diklik. Penguji tidak akan membantu selama misi berjalan."
      />

      <PersonaBanner persona={persona} />

      <ol className="space-y-3">
        {tasks.map((task, idx) => (
          <li
            key={task.id}
            className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]"
          >
            <span className="w-9 h-9 rounded-xl bg-[#0284C7] text-white font-extrabold text-sm flex items-center justify-center flex-shrink-0">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <div>
              <b className="block text-sm text-[#0D3843]">{task.title}</b>
              <small className="block text-xs text-[#4E7682] mt-0.5">
                {task.goal}
              </small>
            </div>
          </li>
        ))}
      </ol>

      {/* Visual preview of bottom dock */}
      <div
        className="p-3.5 rounded-2xl bg-[#F3FAFB] border border-[#BAE6FD] flex flex-wrap items-center justify-between gap-3 text-xs"
        aria-hidden="true"
      >
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#CDEAEF] font-bold text-[#0D3843]">
          <Timer className="w-3.5 h-3.5 text-[#0284C7]" />
          0,0 s
        </span>
        <span className="text-[#4E7682] font-medium">
          Skenario misi & panel jawaban selalu tampil di dok bawah layar
        </span>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFC23D] text-[#0D3843] font-bold">
          <Flag className="w-3.5 h-3.5" />
          Jawab
        </span>
      </div>

      <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#4E7682]">
        <li>
          Tekan <strong className="text-[#0D3843]">Mulai misi</strong>; stopwatch
          mulai berjalan setelah dashboard selesai dimuat.
        </li>
        <li>
          Setelah menemukan datanya di dashboard, tekan{' '}
          <strong className="text-[#0D3843]">Jawab</strong> di dok bawah lalu isi
          laci jawaban.
        </li>
        <li>
          Jika belum tepat, tutup laci dan cek ulang data; tombol{' '}
          <strong className="text-[#0D3843]">Saya menyerah</strong> tersedia bila
          buntu.
        </li>
      </ul>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
        >
          <span>Lanjut ke misi pertama</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};

export const Level4TaskStep: React.FC<{
  task: QuizTaskSpec;
  index: number;
  total: number;
  onDone: (result: Level4TaskResult) => void;
}> = ({ task, index, total, onDone }) => {
  const [phase, setPhase] = useState<'pre' | 'loading' | 'run'>('pre');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [scenarioExpanded, setScenarioExpanded] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState('');

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const startPerfRef = useRef(0);
  const trackerRef = useRef<TrackerHandle | null>(null);
  const pollReadyRef = useRef<number | null>(null);
  const wrongSubmitsRef = useRef(0);
  const crossfilterRef = useRef(false);
  const maxResetCountRef = useRef(0);

  useEffect(() => {
    return () => {
      if (pollReadyRef.current !== null) {
        window.clearInterval(pollReadyRef.current);
      }
      trackerRef.current?.detach();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'run') return;
    const timer = window.setInterval(() => {
      setElapsedSec((performance.now() - startPerfRef.current) / 1000);
      const state = readDashboardState(iframeRef.current?.contentDocument);
      if (task.targetStationId && state.activeStation === task.targetStationId) {
        crossfilterRef.current = true;
      }
      if (state.resetCount > maxResetCountRef.current) {
        maxResetCountRef.current = state.resetCount;
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase, task.targetStationId]);

  const handleIframeLoad = () => {
    let attempts = 0;
    if (pollReadyRef.current !== null) {
      window.clearInterval(pollReadyRef.current);
    }
    pollReadyRef.current = window.setInterval(() => {
      const doc = iframeRef.current?.contentDocument;
      const state = readDashboardState(doc);
      attempts++;
      if (state.ready || attempts > 120) {
        if (pollReadyRef.current !== null) {
          window.clearInterval(pollReadyRef.current);
          pollReadyRef.current = null;
        }
        startPerfRef.current = performance.now();
        if (doc) {
          trackerRef.current?.detach();
          trackerRef.current = attachDashboardTracker(doc, startPerfRef.current);
        }
        setPhase('run');
      }
    }, 100);
  };

  const finishTask = (success: boolean) => {
    const tracker = trackerRef.current;
    tracker?.detach();
    const state = readDashboardState(iframeRef.current?.contentDocument);
    const resetOccurred =
      state.resetCount > maxResetCountRef.current
        ? state.resetCount > 0
        : maxResetCountRef.current > 0;

    onDone({
      task: task.id,
      order: index + 1,
      success,
      gaveUp: !success,
      time: (performance.now() - startPerfRef.current) / 1000,
      wrongSubmits: wrongSubmitsRef.current,
      clicks: tracker?.clicks ?? 0,
      deadClicks: tracker?.deadClicks ?? 0,
      filterChanges: tracker?.filterChanges ?? 0,
      crossfilter: task.targetStationId ? crossfilterRef.current : null,
      resetUsed: resetOccurred,
      answers: Object.fromEntries(
        task.fields.map((f) => [f.key, sanitizeText(answers[f.key] ?? '', 60)])
      ),
      log: (tracker?.log ?? []).join(' | ').slice(0, 2000)
    });
  };

  const handleSubmitAnswers = (e: React.FormEvent) => {
    e.preventDefault();
    if (task.fields.some((f) => !(answers[f.key] ?? '').trim())) {
      setErrorMsg('Lengkapi semua isian terlebih dahulu.');
      return;
    }

    const allCorrect = task.fields.every((f) =>
      checkFieldAnswer(f, answers[f.key] ?? '')
    );
    if (!allCorrect) {
      wrongSubmitsRef.current++;
      setErrorMsg(
        'Jawaban belum tepat. Periksa kembali data pada dashboard, atau tekan "Saya menyerah".'
      );
      return;
    }

    if (task.requireResetFilter) {
      const state = readDashboardState(iframeRef.current?.contentDocument);
      const resetDone =
        state.activeStation === '' &&
        (state.resetCount > 0 || maxResetCountRef.current > 0);
      if (!resetDone) {
        wrongSubmitsRef.current++;
        setErrorMsg(
          'Jangan lupa tekan tombol "Reset Filter" pada dashboard terlebih dahulu untuk mengembalikan tampilan ke seluruh DKI Jakarta.'
        );
        return;
      }
    }

    finishTask(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#D7F1F4] font-poppins">
      {/* Main Interactive Area */}
      <div className="relative flex-1 min-h-0">
        {phase !== 'pre' && (
          <iframe
            ref={iframeRef}
            src={`/?uji=${task.id}`}
            title="Dashboard ISPU DKI Jakarta"
            onLoad={handleIframeLoad}
            className="w-full h-full border-0 bg-[#D7F1F4]"
          />
        )}

        {phase === 'pre' && (
          <div className="aqua-bento-bg absolute inset-0 flex items-center justify-center p-4 sm:p-6">
            <div className="bento-card max-w-xl w-full p-6 sm:p-8 bg-white rounded-[28px] border border-[#CDEAEF] shadow-xl">
              <div className="flex items-center gap-3.5 mb-4">
                <span className="w-11 h-11 rounded-2xl bg-[#0284C7] text-white font-extrabold text-base flex items-center justify-center flex-shrink-0">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#14A9BC] block">
                    Misi {index + 1} dari {total} · {PERSONAS[task.persona].title}
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-[#0D3843]">
                    {task.title}
                  </h2>
                </div>
              </div>

              <p className="p-4 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5] text-sm text-[#0D3843] leading-relaxed">
                {task.text}
              </p>

              <p className="mt-4 flex items-center gap-2 text-xs text-[#4E7682]">
                <MousePointerClick className="w-4 h-4 text-[#0284C7] flex-shrink-0" />
                <span>
                  Stopwatch mulai berjalan setelah dashboard selesai dimuat.
                </span>
              </p>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPhase('loading')}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-md transition-all cursor-pointer"
                >
                  <span>Mulai misi</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'loading' && (
          <div className="aqua-bento-bg absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#0D3843]">
            <div className="w-10 h-10 rounded-full border-4 border-[#BAE6FD] border-t-[#0284C7] animate-spin" />
            <span className="text-sm font-bold">Memuat dashboard ISPU…</span>
          </div>
        )}

        {/* Answer Drawer (Sheet) anchored above bottom dock */}
        {sheetOpen && phase === 'run' && (
          <div
            className="absolute right-4 bottom-4 left-4 sm:left-auto sm:w-[460px] z-30 bg-white rounded-[24px] p-5 shadow-2xl border-2 border-[#4FD1DE]"
            role="dialog"
            aria-labelledby="l4-sheet-title"
          >
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E6F0F3]">
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#0284C7] block">
                  Misi {task.id}
                </span>
                <h3 id="l4-sheet-title" className="text-base font-bold text-[#0D3843]">
                  Jawaban Misi {index + 1}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup laci jawaban"
                onClick={() => setSheetOpen(false)}
                className="p-2 rounded-full text-[#64748B] hover:text-[#0D3843] hover:bg-[#F0FAFB] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAnswers} className="space-y-3.5">
              {task.fields.map((field) => (
                <label key={field.key} className="block">
                  <span className="block text-xs font-bold text-[#0D3843] mb-1">
                    {field.label}
                  </span>
                  {field.type === 'select' ? (
                    <select
                      value={answers[field.key] ?? ''}
                      onChange={(e) => {
                        setErrorMsg('');
                        setAnswers({ ...answers, [field.key]: e.target.value });
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#CDEAEF] bg-[#F8FDFF] text-xs sm:text-sm text-[#0D3843] outline-none focus:ring-2 focus:ring-[#4FD1DE]"
                    >
                      <option value="">— pilih —</option>
                      {field.options?.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex items-center rounded-xl border border-[#CDEAEF] bg-[#F8FDFF] overflow-hidden focus-within:ring-2 focus-within:ring-[#4FD1DE]">
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder={field.placeholder ?? 'contoh: 72,5'}
                        value={answers[field.key] ?? ''}
                        onChange={(e) => {
                          setErrorMsg('');
                          setAnswers({ ...answers, [field.key]: e.target.value });
                        }}
                        className="flex-1 px-3 py-2 bg-transparent text-xs sm:text-sm text-[#0D3843] outline-none"
                      />
                      {field.unit && (
                        <span className="px-3 py-2 bg-[#E6F7FA] text-[#0284C7] text-xs font-bold border-l border-[#CDEAEF]">
                          {field.unit}
                        </span>
                      )}
                    </div>
                  )}
                </label>
              ))}

              {errorMsg && (
                <p
                  className="text-xs font-semibold text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-xl px-3 py-2"
                  role="alert"
                >
                  {errorMsg}
                </p>
              )}

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => finishTask(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-[#B42318] bg-[#FEF3F2] hover:bg-[#FEE4E2] border border-[#FECDCA] transition-colors cursor-pointer"
                >
                  Saya menyerah
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim jawaban</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Bottom Quiz Dock */}
      <div className="relative z-40 bg-white/95 backdrop-blur-md border-t-2 border-[#BAE6FD] shadow-[0_-8px_24px_rgba(13,56,67,0.1)] px-4 sm:px-6 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <span className="px-3 py-1 rounded-full bg-[#0284C7] text-white text-xs font-extrabold flex-shrink-0">
              {task.id}
            </span>
            <button
              type="button"
              onClick={() => setScenarioExpanded((v) => !v)}
              aria-expanded={scenarioExpanded}
              className="text-left min-w-0 flex-1 cursor-pointer group"
            >
              <span
                className={`block text-xs text-[#0D3843] font-medium leading-relaxed ${
                  scenarioExpanded ? '' : 'line-clamp-2'
                }`}
              >
                {task.text}
              </span>
              <small className="text-[11px] font-bold text-[#0284C7] group-hover:underline">
                {scenarioExpanded ? 'Ringkas skenario' : 'Baca skenario lengkap'}
              </small>
            </button>
          </div>

          <div className="flex items-center justify-end gap-2.5 flex-shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold border ${
                phase === 'run'
                  ? 'bg-[#E6F7FA] text-[#0D3843] border-[#4FD1DE]'
                  : 'bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0]'
              }`}
            >
              <Timer className="w-4 h-4 text-[#0284C7]" />
              <span>{formatSeconds(elapsedSec)}</span>
            </span>

            <button
              type="button"
              disabled={phase !== 'run'}
              onClick={() => {
                setErrorMsg('');
                setSheetOpen((o) => !o);
              }}
              className="btn-bento-yellow inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {sheetOpen ? (
                <ChevronUp className="w-4 h-4 rotate-180 transition-transform" />
              ) : (
                <Flag className="w-4 h-4" />
              )}
              <span>Jawab</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
