import React, { useState } from 'react';
import { AlertTriangle, Lock, ShieldCheck, Wind } from 'lucide-react';

export interface LoginGateProps {
  serverConfigured: boolean;
  onSuccess: () => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({
  serverConfigured,
  onSuccess
}) => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Masukkan password developer.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Autentikasi gagal.');
        return;
      }
      onSuccess();
    } catch {
      setError('Tidak dapat terhubung ke endpoint /api/auth.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="aqua-bento-bg min-h-screen flex items-center justify-center p-4 font-poppins">
      <div className="bento-card max-w-md w-full p-7 sm:p-8 bg-white rounded-[28px] border border-[#CDEAEF] shadow-xl">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284C7] to-[#38BDF8] flex items-center justify-center text-white shadow-sm">
            <Wind className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#14A9BC] block">
              Developer Analytics
            </span>
            <h1 className="text-lg font-bold text-[#0D3843]">
              Hasil Usability Testing ISPU
            </h1>
          </div>
        </div>

        <p className="text-xs text-[#4E7682] leading-relaxed mb-5">
          Halaman ini dilindungi autentikasi server (<code>ADMIN_PASSWORD</code> +{' '}
          <code>HttpOnly</code> cookie). Masukkan password developer untuk melihat
          rekapitulasi responden, Fleiss&apos; Kappa, SUS, dan ekspor CSV.
        </p>

        {!serverConfigured && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#D97706] flex-shrink-0 mt-0.5" />
            <span>
              <strong>Server env belum terdeteksi:</strong> Pastikan{' '}
              <code>ADMIN_PASSWORD</code> sudah diisi di Vercel Environment
              Variables (atau jalankan <code>vercel dev</code> untuk uji lokal).
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="block text-xs font-bold text-[#0D3843] mb-1.5">
              Password Developer
            </span>
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#CDEAEF] bg-[#F8FDFF] focus-within:ring-2 focus-within:ring-[#4FD1DE] focus-within:bg-white">
              <Lock className="w-4 h-4 text-[#0284C7] flex-shrink-0" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••••••"
                className="flex-1 bg-transparent text-sm text-[#0D3843] outline-none"
              />
            </div>
          </label>

          {error && (
            <p
              className="text-xs font-semibold text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-xl px-3 py-2"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Memverifikasi…' : 'Masuk ke Dashboard Hasil'}</span>
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#F0FAFB] flex items-center justify-between text-xs text-[#64748B]">
          <a href="/" className="font-semibold text-[#0284C7] hover:underline">
            ← Kembali ke Dashboard
          </a>
          <a href="/quiz" className="font-semibold text-[#4E7682] hover:underline">
            Buka /quiz
          </a>
        </div>
      </div>
    </div>
  );
};
