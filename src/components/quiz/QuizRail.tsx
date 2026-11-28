import React from 'react';
import { Check, UserRound, Wind } from 'lucide-react';
import {
  PERSONAS,
  PersonaCode,
  QUIZ_META
} from '../../utils/quizConfig';

export const QUIZ_STEPS = [
  { title: 'Profil', note: 'Kenalan dan peran uji' },
  { title: 'Persetujuan', note: 'Kesediaan sukarela' },
  { title: 'Tebak Diagram', note: '3 diagram tanpa judul' },
  { title: 'Misi Dashboard', note: '2 tugas interaktif' },
  { title: 'Kesan', note: '10 pernyataan singkat' }
];

export interface QuizRailProps {
  currentStepIndex: number;
  respondentId?: string | null;
  persona?: PersonaCode | null;
}

export const QuizRail: React.FC<QuizRailProps> = ({
  currentStepIndex,
  respondentId,
  persona
}) => {
  const progressRatio =
    Math.max(0, Math.min(currentStepIndex, QUIZ_STEPS.length)) /
    QUIZ_STEPS.length;

  return (
    <aside className="aqua-sidebar text-white p-5 sm:p-6 flex flex-col justify-between gap-6 lg:w-72 flex-shrink-0">
      <div>
        {/* Brand */}
        <div className="flex items-center gap-3 pb-5 border-b border-white/20">
          <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0 border border-white/30">
            <Wind className="w-5 h-5 text-white stroke-[2.3]" />
          </div>
          <div>
            <strong className="block text-sm font-bold leading-tight">
              {QUIZ_META.title}
            </strong>
            <span className="text-[11px] text-white/85 block mt-0.5">
              DKI Jakarta · 2024–2025
            </span>
          </div>
        </div>

        {/* Steps */}
        <ol className="mt-5 space-y-3" aria-label="Tahapan uji">
          {QUIZ_STEPS.map((step, idx) => {
            const isDone = idx < currentStepIndex;
            const isCurrent = idx === currentStepIndex;

            return (
              <li
                key={step.title}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all ${
                  isCurrent
                    ? 'bg-white text-[#0D3843] shadow-md'
                    : isDone
                    ? 'bg-white/15 text-white'
                    : 'text-white/75'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold flex-shrink-0 ${
                    isDone
                      ? 'bg-[#10B981] text-white'
                      : isCurrent
                      ? 'bg-[#0284C7] text-white'
                      : 'bg-white/20 text-white'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                </span>
                <span className="min-w-0">
                  <b className="block text-xs font-bold leading-tight">
                    {step.title}
                  </b>
                  <small
                    className={`block text-[10.5px] leading-tight mt-0.5 ${
                      isCurrent ? 'text-[#4E7682]' : 'text-white/80'
                    }`}
                  >
                    {step.note}
                  </small>
                </span>
              </li>
            );
          })}
        </ol>

        {/* Progress Bar */}
        <div
          className="mt-5 h-2 rounded-full bg-white/20 overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-[#FFC23D] transition-all duration-300"
            style={{ width: `${progressRatio * 100}%` }}
          />
        </div>
      </div>

      {/* Footer Chip */}
      <div className="pt-4 border-t border-white/20 flex flex-col gap-2">
        {respondentId && persona && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 border border-white/30 text-xs font-bold self-start">
            <UserRound className="w-3.5 h-3.5" />
            <span>
              {respondentId} · {PERSONAS[persona].short}
            </span>
          </span>
        )}
        <small className="text-[11px] text-white/80 leading-relaxed">
          {QUIZ_META.group}
        </small>
      </div>
    </aside>
  );
};
