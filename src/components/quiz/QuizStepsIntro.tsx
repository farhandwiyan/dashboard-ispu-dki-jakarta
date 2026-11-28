import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  EyeOff,
  Map as MapIcon,
  ShieldCheck,
  Smile,
  UserRound,
  UsersRound
} from 'lucide-react';
import {
  AGE_GROUPS,
  CONSENT_ITEMS,
  LITERACY_LABELS,
  PERSONAS,
  PersonaCode,
  QUIZ_META,
  RespondentProfile,
  sanitizeText
} from '../../utils/quizConfig';

export const PersonaBanner: React.FC<{ persona: PersonaCode }> = ({ persona }) => {
  const info = PERSONAS[persona];
  return (
    <aside
      className={`rounded-2xl p-4 border flex items-start gap-3 ${
        persona === 'A'
          ? 'bg-[#F0F9FF] border-[#BAE6FD]'
          : 'bg-[#ECFDF5] border-[#A7F3D0]'
      }`}
      aria-label="Peran Anda"
    >
      <span
        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white ${
          persona === 'A' ? 'bg-[#0284C7]' : 'bg-[#10B981]'
        }`}
      >
        {persona === 'A' ? (
          <UsersRound className="w-4 h-4" />
        ) : (
          <UserRound className="w-4 h-4" />
        )}
      </span>
      <div className="text-xs">
        <span className="font-bold text-[#0D3843] block">
          Peran Anda · {info.title} (Persona {persona})
        </span>
        <p className="text-[#4E7682] mt-0.5 leading-relaxed">{info.role}</p>
      </div>
    </aside>
  );
};

export const StepHeader: React.FC<{
  kicker?: string;
  title: string;
  subtitle?: string;
}> = ({ kicker, title, subtitle }) => (
  <header className="mb-5">
    {kicker && (
      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider bg-[#E6F7FA] text-[#0284C7] border border-[#BAE6FD] mb-2">
        {kicker}
      </span>
    )}
    <h2 className="text-xl sm:text-2xl font-bold text-[#0D3843] tracking-tight">
      {title}
    </h2>
    {subtitle && (
      <p className="text-xs sm:text-sm text-[#4E7682] mt-1 leading-relaxed">
        {subtitle}
      </p>
    )}
  </header>
);

export const WelcomeStep: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const isNarrow =
    typeof window !== 'undefined' && window.innerWidth < QUIZ_META.minWidth;

  const sections = [
    {
      icon: <EyeOff className="w-4 h-4" />,
      title: 'Tebak diagram',
      note: 'Tiga diagram tanpa judul. Tebak informasi dan pertanyaan yang dijawabnya.',
      time: '± 3 menit'
    },
    {
      icon: <MapIcon className="w-4 h-4" />,
      title: 'Misi dashboard',
      note: 'Dua tugas singkat pada dashboard sungguhan, dengan stopwatch.',
      time: '± 5 menit'
    },
    {
      icon: <Smile className="w-4 h-4" />,
      title: 'Kesan Anda',
      note: 'Sepuluh pernyataan singkat tentang kemudahan memakai dashboard.',
      time: '± 2 menit'
    }
  ];

  return (
    <section className="bento-card p-6 sm:p-8 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm">
      <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-[#E6F7FA] text-[#0284C7] border border-[#BAE6FD] mb-3">
        Protokol Munzner Level 3 & Level 4
      </span>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D3843] tracking-tight">
        Bantu kami menguji Dashboard ISPU DKI Jakarta
      </h1>
      <p className="text-sm text-[#4E7682] mt-2 leading-relaxed max-w-2xl">
        Yang diuji adalah <strong className="text-[#0D3843]">dashboard</strong>,
        bukan kemampuan Anda. Tidak ada jawaban yang memalukan; kebingungan Anda
        justru menunjukkan bagian visual yang perlu kami perbaiki.
      </p>

      <ol className="mt-6 space-y-3">
        {sections.map((sec, idx) => (
          <li
            key={sec.title}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#F8FDFF] border border-[#D5F0F5]"
          >
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#E6F7FA] text-[#0284C7] flex items-center justify-center flex-shrink-0 border border-[#BAE6FD]">
                {sec.icon}
              </span>
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#14A9BC] block">
                  Bagian {idx + 1}
                </span>
                <b className="text-sm font-bold text-[#0D3843] block">
                  {sec.title}
                </b>
                <p className="text-xs text-[#4E7682] mt-0.5">{sec.note}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#CDEAEF] text-xs font-semibold text-[#4E7682] self-start sm:self-center flex-shrink-0">
              <Clock className="w-3.5 h-3.5 text-[#0284C7]" />
              {sec.time}
            </span>
          </li>
        ))}
      </ol>

      {isNarrow && (
        <div
          className="mt-4 p-4 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2.5"
          role="alert"
        >
          <AlertTriangle className="w-4 h-4 text-[#D97706] flex-shrink-0 mt-0.5" />
          <span>
            <strong>Layar Anda terlalu sempit untuk uji ini.</strong> Uji
            sebaiknya dikerjakan di laptop/komputer dengan zoom peramban 100%
            agar peta dan grafik terbaca utuh.
          </span>
        </div>
      )}

      <div className="mt-5 p-4 rounded-2xl bg-[#F3FAFB] border border-[#E6F0F3] text-xs text-[#4E7682]">
        <strong className="text-[#0D3843] block mb-1.5">Sebelum mulai</strong>
        <ul className="list-disc pl-5 space-y-1">
          <li>Gunakan laptop/komputer dengan zoom peramban 100%.</li>
          <li>Kerjakan sendiri dalam sekali duduk tanpa bantuan pencarian luar.</li>
          <li>Jangan menutup atau memuat ulang halaman sampai sesi selesai.</li>
        </ul>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={onStart}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
        >
          <span>Mulai uji</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};

export const ProfileStep: React.FC<{
  initial?: RespondentProfile | null;
  lockedPersona: PersonaCode | null;
  sessionMode: string;
  onNext: (profile: RespondentProfile) => void;
}> = ({ initial, lockedPersona, sessionMode, onNext }) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [persona, setPersona] = useState<PersonaCode | null>(
    initial?.persona ?? lockedPersona
  );
  const [age, setAge] = useState(initial?.age ?? '');
  const [literacy, setLiteracy] = useState(initial?.literacy ?? 0);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(name, 60);
    if (cleanName.length < 2) {
      setError('Isi nama lengkap Anda (minimal 2 karakter).');
      return;
    }
    if (!persona) {
      setError('Pilih peran sesuai arahan penguji.');
      return;
    }
    if (!age) {
      setError('Pilih kelompok usia.');
      return;
    }
    if (!literacy) {
      setError('Pilih seberapa sering Anda membaca grafik atau dashboard.');
      return;
    }
    setError('');
    onNext({
      name: cleanName,
      persona,
      age,
      literacy,
      mode: sessionMode
    });
  };

  return (
    <section className="bento-card p-6 sm:p-8 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm">
      <StepHeader
        kicker="Langkah 1"
        title="Kenalan dulu"
        subtitle="Data ini dipakai untuk membandingkan hasil antarperan pengguna (Operator Internal vs Warga Publik). Nama tidak dicantumkan dalam laporan."
      />

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs font-bold text-[#0D3843] mb-1.5">
              Nama lengkap
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              autoComplete="name"
              placeholder="Contoh: Budi Santoso"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CDEAEF] bg-[#F8FDFF] text-sm text-[#0D3843] outline-none focus:ring-2 focus:ring-[#4FD1DE] focus:bg-white transition-all"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-bold text-[#0D3843] mb-1.5">
              Kelompok Usia
            </span>
            <select
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#CDEAEF] bg-[#F8FDFF] text-sm text-[#0D3843] outline-none focus:ring-2 focus:ring-[#4FD1DE] focus:bg-white transition-all"
            >
              <option value="">— pilih —</option>
              {AGE_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset>
          <legend className="block text-xs font-bold text-[#0D3843] mb-2">
            {lockedPersona
              ? 'Peran Anda'
              : 'Pilih peran sesuai arahan penguji (Target: 10 A & 10 B)'}
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(['A', 'B'] as PersonaCode[]).map((code) => {
              const info = PERSONAS[code];
              const isSelected = persona === code;
              const isLockedOut = lockedPersona !== null && lockedPersona !== code;
              return (
                <label
                  key={code}
                  className={`flex items-start gap-3 p-4 rounded-2xl border transition-all ${
                    isLockedOut
                      ? 'opacity-45 cursor-not-allowed bg-[#F8FAFC] border-[#E2E8F0]'
                      : isSelected
                      ? 'bg-[#F0F9FF] border-[#0284C7] ring-2 ring-[#4FD1DE]/40 cursor-pointer'
                      : 'bg-[#F8FDFF] border-[#CDEAEF] hover:border-[#14A9BC] cursor-pointer'
                  }`}
                >
                  <input
                    type="radio"
                    name="persona"
                    checked={isSelected}
                    disabled={isLockedOut}
                    onChange={() => setPersona(code)}
                    className="sr-only"
                  />
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white ${
                      code === 'A' ? 'bg-[#0284C7]' : 'bg-[#10B981]'
                    }`}
                  >
                    {code === 'A' ? (
                      <UsersRound className="w-4 h-4" />
                    ) : (
                      <UserRound className="w-4 h-4" />
                    )}
                  </span>
                  <span className="text-xs">
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-[#CDEAEF] text-[#0284C7] mb-1">
                      Persona {code}
                    </span>
                    <b className="block text-sm text-[#0D3843]">{info.title}</b>
                    <small className="block text-[11.5px] text-[#4E7682] mt-0.5 leading-relaxed">
                      {info.role}
                    </small>
                  </span>
                </label>
              );
            })}
          </div>
          {lockedPersona && (
            <p className="text-xs text-[#64748B] mt-2">
              Peran sudah ditetapkan penguji melalui tautan.
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend className="block text-xs font-bold text-[#0D3843] mb-2">
            Seberapa sering Anda membaca grafik atau dashboard data?
          </legend>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {LITERACY_LABELS.map((label, idx) => {
              const val = idx + 1;
              const isSelected = literacy === val;
              return (
                <label
                  key={label}
                  className={`p-3 rounded-xl border text-center cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-xs'
                      : 'bg-[#F8FDFF] text-[#0D3843] border-[#CDEAEF] hover:border-[#14A9BC]'
                  }`}
                >
                  <input
                    type="radio"
                    name="literacy"
                    checked={isSelected}
                    onChange={() => setLiteracy(val)}
                    className="sr-only"
                  />
                  <b className="block text-base font-extrabold">{val}</b>
                  <small
                    className={`block text-[10.5px] mt-0.5 leading-tight ${
                      isSelected ? 'text-white/90' : 'text-[#4E7682]'
                    }`}
                  >
                    {label}
                  </small>
                </label>
              );
            })}
          </div>
        </fieldset>

        {error && (
          <p className="text-xs font-semibold text-[#B42318]" role="alert">
            {error}
          </p>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <span>Lanjut</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </section>
  );
};

export const ConsentStep: React.FC<{
  profile: RespondentProfile;
  onBack: () => void;
  onNext: () => void;
}> = ({ profile, onBack, onNext }) => {
  const [checks, setChecks] = useState<boolean[]>(CONSENT_ITEMS.map(() => false));
  const [error, setError] = useState('');
  const allChecked = checks.every(Boolean);

  return (
    <section className="bento-card p-6 sm:p-8 bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm">
      <StepHeader
        kicker="Langkah 2"
        title="Pernyataan kesediaan sukarela"
        subtitle="Mohon dibaca dengan saksama. Salinannya dapat dicetak atau disimpan sebagai PDF di akhir sesi."
      />

      <div className="p-5 rounded-2xl bg-[#F8FDFF] border border-[#CDEAEF] space-y-4">
        <div className="flex items-center gap-2.5 text-sm text-[#0D3843]">
          <ShieldCheck className="w-5 h-5 text-[#10B981] flex-shrink-0" />
          <p>
            Saya, <strong>{profile.name}</strong>, responden dengan peran{' '}
            <strong>
              {PERSONAS[profile.persona].title} (Persona {profile.persona})
            </strong>
            , menyatakan bahwa:
          </p>
        </div>

        <div className="space-y-2.5">
          {CONSENT_ITEMS.map((item, idx) => (
            <label
              key={item}
              className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all text-xs leading-relaxed ${
                checks[idx]
                  ? 'bg-white border-[#10B981] text-[#0D3843]'
                  : 'bg-white/70 border-[#D5F0F5] text-[#4E7682] hover:border-[#14A9BC]'
              }`}
            >
              <input
                type="checkbox"
                checked={checks[idx]}
                onChange={(e) => {
                  setError('');
                  setChecks(
                    checks.map((c, cIdx) => (cIdx === idx ? e.target.checked : c))
                  );
                }}
                className="mt-0.5 w-4 h-4 accent-[#0284C7] rounded cursor-pointer flex-shrink-0"
              />
              <span>{item}</span>
            </label>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setError('');
            setChecks(CONSENT_ITEMS.map(() => !allChecked));
          }}
          className="text-xs font-bold text-[#0284C7] hover:underline cursor-pointer"
        >
          {allChecked ? 'Batalkan semua' : 'Centang semua'}
        </button>
      </div>

      {error && (
        <p className="text-xs font-semibold text-[#B42318] mt-3" role="alert">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#CDEAEF] bg-white hover:bg-[#F8FDFF] text-xs font-bold text-[#4E7682] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!allChecked) {
              setError(
                'Centang semua pernyataan untuk melanjutkan. Jika tidak bersedia, Anda boleh menutup halaman ini.'
              );
              return;
            }
            onNext();
          }}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
        >
          <span>Saya bersedia</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};

export const PrintableConsent: React.FC<{
  respondentId: string;
  profile: RespondentProfile;
  consentAt: string;
}> = ({ respondentId, profile, consentAt }) => {
  const dateObj = new Date(consentAt);
  return (
    <article className="consent-print" aria-hidden="true">
      <h1>Pernyataan Kesediaan Sukarela Mengikuti Uji Coba</h1>
      <p className="sub">
        {QUIZ_META.title} · {QUIZ_META.group}
      </p>
      <table>
        <tbody>
          <tr>
            <th>Nama</th>
            <td>{profile.name}</td>
          </tr>
          <tr>
            <th>Kode responden</th>
            <td>{respondentId}</td>
          </tr>
          <tr>
            <th>Peran</th>
            <td>
              {PERSONAS[profile.persona].title} (Persona {profile.persona})
            </td>
          </tr>
          <tr>
            <th>Mode sesi</th>
            <td>{profile.mode}</td>
          </tr>
        </tbody>
      </table>
      <p>Dengan ini saya menyatakan bahwa:</p>
      <ol>
        {CONSENT_ITEMS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
      <div className="print-sign">
        <p>
          Jakarta,{' '}
          {dateObj.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          })}
        </p>
        <p>Yang menyatakan,</p>
        <p className="print-name">
          <b>{profile.name}</b>
        </p>
      </div>
      <p className="foot">
        Disetujui secara elektronik melalui formulir uji pada{' '}
        {dateObj.toLocaleString('id-ID')}.
      </p>
    </article>
  );
};
