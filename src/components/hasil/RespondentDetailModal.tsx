import React from 'react';
import { X } from 'lucide-react';
import {
  PERSONAS,
  QuizSubmissionPayload,
  getSusGrade
} from '../../utils/quizConfig';

export const RespondentDetailModal: React.FC<{
  respondent: QuizSubmissionPayload | null;
  onClose: () => void;
}> = ({ respondent, onClose }) => {
  if (!respondent) return null;
  const grade = getSusGrade(respondent.susScore);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D3843]/45 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-[28px] max-w-3xl w-full p-6 sm:p-7 shadow-2xl border border-[#CDEAEF] my-auto space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E6F0F3]">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#E6F7FA] text-[#0284C7] border border-[#BAE6FD]">
                {respondent.id}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F8FDFF] text-[#0D3843] border border-[#CDEAEF]">
                Persona {respondent.profile.persona} ·{' '}
                {PERSONAS[respondent.profile.persona].title}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                SUS {respondent.susScore} ({grade.grade})
              </span>
            </div>
            <h3 className="text-lg font-bold text-[#0D3843] mt-2">
              {respondent.profile.name}
            </h3>
            <p className="text-xs text-[#4E7682]">
              Usia {respondent.profile.age} · Literasi {respondent.profile.literacy}/5 ·{' '}
              {respondent.profile.mode} · Durasi total {respondent.durationSec} s
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup rincian"
            className="p-2 rounded-full text-[#64748B] hover:text-[#0D3843] hover:bg-[#F0FAFB] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Level 3 Detail */}
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0284C7] mb-2">
            Log Level 3 (Blinded Reverse-Mapping)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {respondent.l3.map((item) => (
              <div
                key={item.diagram}
                className={`p-3 rounded-2xl border text-xs ${
                  item.e2e
                    ? 'bg-[#ECFDF5]/60 border-[#A7F3D0]'
                    : 'bg-[#FEF3F2]/60 border-[#FECDCA]'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-[#0D3843]">
                  <span>
                    {item.diagram} (Urutan #{item.order})
                  </span>
                  <span>{item.e2e ? 'E2E ✓' : 'Meleset ✗'}</span>
                </div>
                <p className="text-[#4E7682] mt-1">
                  KPI: <strong>{item.kpi}</strong> ({item.kpiOk ? '✓' : '✗'}) ·
                  CBQ: <strong>{item.cbq}</strong> ({item.cbqOk ? '✓' : '✗'})
                </p>
                <p className="text-[#4E7682] mt-0.5">
                  Latency: <strong>{item.latency.toFixed(1)} s</strong> · Yakin:{' '}
                  <strong>{item.confidence}/5</strong>
                  {item.lucky ? ' (Lucky Guess!)' : ''}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Level 4 Detail */}
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0284C7] mb-2">
            Log Level 4 (Task-Based Usability)
          </h4>
          <div className="space-y-2.5">
            {respondent.l4.map((task) => (
              <div
                key={task.task}
                className="p-3.5 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5] text-xs space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[#0D3843]">
                    Task {task.task} —{' '}
                    {task.success ? 'Sukses ✓' : 'Menyerah / Gagal ✗'}
                  </strong>
                  <span className="text-[#4E7682]">
                    Waktu: <strong>{task.time.toFixed(1)} s</strong> · Salah kirim:{' '}
                    <strong>{task.wrongSubmits}</strong> · Klik:{' '}
                    <strong>{task.clicks}</strong> (Dead: {task.deadClicks}) ·
                    Cross-filter:{' '}
                    <strong>
                      {task.crossfilter === null
                        ? '-'
                        : task.crossfilter
                        ? 'Ya'
                        : 'Tidak'}
                    </strong>
                    {task.task === 'B2'
                      ? ` · Reset: ${task.resetUsed ? 'Ya' : 'Tidak'}`
                      : ''}
                  </span>
                </div>
                <div className="text-[11px] text-[#4E7682]">
                  Jawaban: <code>{JSON.stringify(task.answers)}</code>
                </div>
                {task.log && (
                  <div className="text-[11px] text-[#64748B] truncate" title={task.log}>
                    Log klik: {task.log}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* SUS & Comment */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]">
            <strong className="text-[#0D3843] block mb-1">
              Skor SUS per Item (1–10)
            </strong>
            <span className="font-mono text-[#0284C7] font-bold">
              [{respondent.sus.join(', ')}] → {respondent.susScore} ({grade.grade})
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]">
            <strong className="text-[#0D3843] block mb-1">
              Catatan / Saran Responden
            </strong>
            <span className="text-[#4E7682]">
              {respondent.comment || '(Tidak ada catatan)'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
