import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCopy,
  Download,
  Printer,
  RotateCcw,
  Send
} from 'lucide-react';
import {
  QuizSubmissionPayload,
  SUS_SCALE_LABELS,
  SUS_STATEMENTS,
  formatSummaryText,
  getSusGrade
} from '../../utils/quizConfig';
import { StepHeader } from './QuizStepsIntro';

export const SusStep: React.FC<{
  onNext: (answers: number[]) => void;
}> = ({ onNext }) => {
  const [answers, setAnswers] = useState<number[]>(Array(10).fill(0));
  const [cursor, setCursor] = useState(0);

  const selectRating = (rating: number) => {
    setAnswers((prev) => prev.map((v, idx) => (idx === cursor ? rating : v)));
    if (cursor < 9) {
      setCursor((c) => c + 1);
    }
  };

  const selectRef = useRef(selectRating);
  selectRef.current = selectRating;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[1-5]$/.test(e.key)) {
        selectRef.current(Number(e.key));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allAnswered = answers.every((v) => v >= 1 && v <= 5);

  return (
    <section className="bento-card p-6 sm:p-8 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm space-y-6">
      <StepHeader
        kicker="Bagian 3"
        title="Bagaimana kesan Anda? (SUS)"
        subtitle="Pilih tingkat persetujuan Anda untuk 10 pernyataan berikut. Anda juga bisa menekan angka 1–5 pada keyboard."
      />

      {/* Number Selector Dots */}
      <div
        className="flex flex-wrap items-center gap-2"
        aria-label="Nomor pernyataan"
      >
        {answers.map((val, idx) => {
          const isCurrent = idx === cursor;
          const isDone = val > 0;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setCursor(idx)}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Pernyataan ${idx + 1}${isDone ? `, dijawab ${val}` : ''}`}
              className={`w-9 h-9 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                isCurrent
                  ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-sm scale-105'
                  : isDone
                  ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]'
                  : 'bg-[#F8FDFF] text-[#64748B] border-[#CDEAEF] hover:border-[#14A9BC]'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Statement Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#14A9BC] block mb-2">
          Pernyataan {cursor + 1} dari 10
        </span>
        <p className="text-base sm:text-lg font-bold text-[#0D3843] leading-snug mb-5">
          {SUS_STATEMENTS[cursor]}
        </p>

        <div
          className="grid grid-cols-1 sm:grid-cols-5 gap-2.5"
          role="radiogroup"
          aria-label={`Pernyataan ${cursor + 1}`}
        >
          {SUS_SCALE_LABELS.map((label, idx) => {
            const val = idx + 1;
            const selected = answers[cursor] === val;
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => selectRating(val)}
                className={`p-3.5 rounded-xl border text-center transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-sm'
                    : 'bg-white text-[#0D3843] border-[#CDEAEF] hover:border-[#14A9BC]'
                }`}
              >
                <b className="block text-base font-extrabold">{val}</b>
                <small
                  className={`block text-[10.5px] mt-0.5 leading-tight ${
                    selected ? 'text-white/90' : 'text-[#4E7682]'
                  }`}
                >
                  {label}
                </small>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={cursor === 0}
          onClick={() => setCursor((c) => Math.max(0, c - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#CDEAEF] bg-white hover:bg-[#F8FDFF] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold text-[#4E7682] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Sebelumnya</span>
        </button>

        {allAnswered ? (
          <button
            type="button"
            onClick={() => onNext(answers)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <span>Selesai, lanjut</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <span className="text-xs font-semibold text-[#64748B]">
            {answers.filter(Boolean).length}/10 terjawab
          </span>
        )}
      </div>
    </section>
  );
};

export const CommentStep: React.FC<{
  onSend: (comment: string) => void;
}> = ({ onSend }) => {
  const [comment, setComment] = useState('');

  return (
    <section className="bento-card p-6 sm:p-8 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm space-y-5">
      <StepHeader
        kicker="Terakhir"
        title="Ada catatan untuk kami?"
        subtitle="Masukan Anda membantu kami memprioritaskan perbaikan desain visual dashboard."
      />

      <label className="block">
        <span className="block text-xs font-bold text-[#0D3843] mb-1.5">
          Bagian dashboard mana yang paling membingungkan, dan apa saran Anda?{' '}
          <small className="font-normal text-[#64748B]">(boleh kosong)</small>
        </span>
        <textarea
          rows={4}
          maxLength={300}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Contoh: Warna peta sudah jelas, namun tombol reset filter sebaiknya lebih besar..."
          className="w-full p-3.5 rounded-2xl border border-[#CDEAEF] bg-[#F8FDFF] text-sm text-[#0D3843] outline-none focus:ring-2 focus:ring-[#4FD1DE] focus:bg-white transition-all"
        />
      </label>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onSend(comment)}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-md transition-all cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Kirim hasil</span>
        </button>
      </div>
    </section>
  );
};

export type SubmitStatus = 'sending' | 'ok' | 'not_configured' | 'fail';

export const DoneStep: React.FC<{
  payload: QuizSubmissionPayload;
  status: SubmitStatus;
}> = ({ payload, status }) => {
  const [copyMsg, setCopyMsg] = useState('');
  const summaryText = formatSummaryText(payload);

  const avgLatency =
    payload.l3.reduce((acc, item) => acc + item.latency, 0) /
    Math.max(1, payload.l3.length);
  const completedTasks = payload.l4.filter((t) => t.success && !t.gaveUp).length;
  const avgTaskTime =
    payload.l4.reduce((acc, t) => acc + t.time, 0) /
    Math.max(1, payload.l4.length);
  const susGrade = getSusGrade(payload.susScore);

  const handleDownloadJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    );
    a.download = `hasil_uji_ispu_${payload.id}.json`;
    a.click();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopyMsg('Tersalin.');
    } catch {
      setCopyMsg('Salin manual dari kotak di bawah.');
    }
  };

  return (
    <section className="space-y-5">
      {/* Status Banner */}
      <div
        className={`bento-card p-6 rounded-[24px] border flex items-center gap-4 ${
          status === 'ok'
            ? 'bg-[#ECFDF5] border-[#A7F3D0]'
            : status === 'sending'
            ? 'bg-[#F0F9FF] border-[#BAE6FD]'
            : 'bg-[#FFFBEB] border-[#FDE68A]'
        }`}
      >
        {status === 'sending' && (
          <>
            <div className="w-9 h-9 rounded-full border-4 border-[#BAE6FD] border-t-[#0284C7] animate-spin flex-shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-[#0D3843]">
                Mengirim hasil ke spreadsheet…
              </h2>
              <p className="text-xs text-[#4E7682]">
                Mohon tunggu sebentar, jangan tutup halaman.
              </p>
            </div>
          </>
        )}

        {status === 'ok' && (
          <>
            <span className="w-11 h-11 rounded-2xl bg-[#10B981] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <Check className="w-6 h-6 stroke-[3]" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[#065F46]">
                Terima kasih, hasil terkirim!
              </h2>
              <p className="text-xs text-[#047857] mt-0.5">
                Kode responden Anda <strong>{payload.id}</strong>. Tunjukkan
                layar ini kepada penguji atau lanjutkan responden berikutnya.
              </p>
            </div>
          </>
        )}

        {status === 'not_configured' && (
          <div>
            <h2 className="text-lg font-bold text-[#92400E]">
              Hasil tersimpan lokal (Spreadsheet belum terhubung)
            </h2>
            <p className="text-xs text-[#B45309] mt-0.5">
              Kode responden <strong>{payload.id}</strong> sudah tersimpan di
              perangkat ini. Unduh JSON atau salin ringkasan di bawah untuk
              diserahkan ke penguji.
            </p>
          </div>
        )}

        {status === 'fail' && (
          <div>
            <h2 className="text-lg font-bold text-[#991B1B]">
              Pengiriman otomatis gagal
            </h2>
            <p className="text-xs text-[#B42318] mt-0.5">
              Data tetap aman di perangkat ini. Gunakan tombol Unduh JSON atau
              Salin Ringkasan di bawah untuk dikirim ke penguji.
            </p>
          </div>
        )}
      </div>

      {/* 3 Metric Cards */}
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bento-card p-5 bg-white rounded-[20px] border border-[#BAE6FD]">
          <dt className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
            Tebak diagram (Level 3)
          </dt>
          <dd className="text-3xl font-extrabold text-[#0284C7] mt-1">
            {payload.l3.filter((x) => x.e2e).length}/{payload.l3.length}
          </dd>
          <small className="text-xs text-[#4E7682]">
            rata-rata waktu baca {avgLatency.toFixed(1).replace('.', ',')} s
          </small>
        </div>

        <div className="bento-card p-5 bg-white rounded-[20px] border border-[#A7F3D0]">
          <dt className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
            Misi selesai (Level 4)
          </dt>
          <dd className="text-3xl font-extrabold text-[#059669] mt-1">
            {completedTasks}/{payload.l4.length}
          </dd>
          <small className="text-xs text-[#4E7682]">
            rata-rata {avgTaskTime.toFixed(1).replace('.', ',')} s per misi
          </small>
        </div>

        <div className="bento-card p-5 bg-white rounded-[20px] border border-[#FDE68A]">
          <dt className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
            Nilai Dashboard (SUS)
          </dt>
          <dd className="text-3xl font-extrabold text-[#0D3843] mt-1">
            {payload.susScore.toLocaleString('id-ID')}
          </dd>
          <small className="text-xs text-[#B45309] font-semibold">
            Grade {susGrade.grade} · {susGrade.label}
          </small>
        </div>
      </dl>

      {/* Actions & Raw Summary */}
      <div className="bento-card p-6 bg-white rounded-[24px] border border-[#CDEAEF] space-y-4">
        <h3 className="text-base font-bold text-[#0D3843]">
          Simpan & serahkan bukti uji
        </h3>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] text-xs font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / simpan pernyataan (PDF)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] text-xs font-bold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh data (.json)</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] text-xs font-bold transition-colors cursor-pointer"
          >
            <ClipboardCopy className="w-4 h-4" />
            <span>Salin ringkasan</span>
          </button>

          {copyMsg && (
            <span className="text-xs font-semibold text-[#059669]">
              {copyMsg}
            </span>
          )}
        </div>

        <textarea
          readOnly
          rows={6}
          value={summaryText}
          className="w-full p-3.5 rounded-2xl border border-[#D5F0F5] bg-[#F8FDFF] text-xs font-mono text-[#0D3843]"
        />

        <div className="pt-1">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0D3843] hover:bg-[#14A9BC] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Responden berikutnya</span>
          </button>
        </div>
      </div>
    </section>
  );
};
