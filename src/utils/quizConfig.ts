export type PersonaCode = 'A' | 'B';
export type DiagramId = 'D1' | 'D2' | 'D3';
export type KpiCode = 'KPI-1' | 'KPI-2' | 'KPI-3';
export type CbqCode = 'CBQ-1' | 'CBQ-2' | 'CBQ-3';
export type TaskId = 'A1' | 'A2' | 'B1' | 'B2';

export interface RespondentProfile {
  name: string;
  persona: PersonaCode;
  age: string;
  literacy: number;
  mode: string;
}

export interface Level3ItemResult {
  diagram: DiagramId;
  order: number;
  kpi: KpiCode;
  cbq: CbqCode;
  kpiOk: boolean;
  cbqOk: boolean;
  e2e: boolean;
  latency: number;
  confidence: number;
  lucky: boolean;
}

export interface Level4TaskResult {
  task: TaskId;
  order: number;
  success: boolean;
  gaveUp: boolean;
  time: number;
  wrongSubmits: number;
  clicks: number;
  deadClicks: number;
  filterChanges: number;
  crossfilter: boolean | null;
  resetUsed: boolean;
  answers: Record<string, string>;
  log: string;
}

export interface QuizSubmissionPayload {
  version: number;
  id: string;
  startedAt: string;
  submittedAt: string;
  durationSec: number;
  profile: RespondentProfile;
  consent: {
    agreed: boolean;
    at: string;
  };
  l3: Level3ItemResult[];
  l4: Level4TaskResult[];
  sus: number[];
  susScore: number;
  comment: string;
  device?: {
    screen: string;
    viewport: string;
    userAgent: string;
  };
}

export interface L3DiagramSpec {
  id: DiagramId;
  idiom: string;
  key: { kpi: KpiCode; cbq: CbqCode };
  question: Record<PersonaCode, string>;
}

export interface TaskFieldSpec {
  key: string;
  label: string;
  type: 'select' | 'number';
  options?: string[];
  unit?: string;
  placeholder?: string;
  answer: string | number;
  tolerance?: number;
}

export interface QuizTaskSpec {
  id: TaskId;
  persona: PersonaCode;
  title: string;
  goal: string;
  text: string;
  targetStationId?: string;
  requireResetFilter?: boolean;
  fields: TaskFieldSpec[];
}

export const QUIZ_META = {
  title: 'Uji Dashboard ISPU DKI Jakarta',
  subtitle: 'Protokol Validasi Munzner Level 3 & Level 4 • 2024–2025',
  group: 'Praktikum Visualisasi Data · Evaluasi Dashboard ISPU DKI Jakarta',
  minWidth: 1100
};

export const PERSONAS: Record<
  PersonaCode,
  { title: string; short: string; role: string }
> = {
  A: {
    title: 'Operator Internal',
    short: 'Operator',
    role: 'Anda berperan sebagai staf teknis/analis Dinas Lingkungan Hidup (DLH) DKI Jakarta yang memakai dashboard ini untuk pemantauan operasional harian dan pengambilan keputusan taktis.'
  },
  B: {
    title: 'Warga Publik',
    short: 'Warga',
    role: 'Anda berperan sebagai warga DKI Jakarta yang membuka dashboard ini untuk mencari informasi kondisi kualitas udara di sekitar wilayah tempat tinggal secara mandiri.'
  }
};

export const KPI_OPTIONS: Record<KpiCode, { tag: string; text: string }> = {
  'KPI-1': {
    tag: 'Sebaran beban wilayah',
    text: 'Tingkat rata-rata beban ISPU antarwilayah kecamatan di DKI Jakarta, dibedakan melalui kepekatan warna.'
  },
  'KPI-2': {
    tag: 'Dinamika tren periode',
    text: 'Pergerakan naik-turunnya rata-rata indeks kualitas udara dari bulan ke bulan selama periode pengamatan.'
  },
  'KPI-3': {
    tag: 'Peringkat antar titik pantau',
    text: 'Perbandingan peringkat dan selisih beban indeks antar 5 stasiun pemantau berdasarkan panjang batang dari nol.'
  }
};

export const CBQ_OPTIONS: Record<CbqCode, { tag: string; text: string }> = {
  'CBQ-1': {
    tag: 'Wilayah kepadatan/risiko tertinggi',
    text: 'Wilayah mana di DKI Jakarta yang memiliki beban pencemaran tertinggi dan perlu diprioritaskan untuk mitigasi?'
  },
  'CBQ-2': {
    tag: 'Laju perubahan tren bulanan',
    text: 'Bagaimana pola perubahan kondisi udara antarbulan dan kapan periode puncak lonjakannya terjadi?'
  },
  'CBQ-3': {
    tag: 'Peringkat prioritas titik pantau',
    text: 'Stasiun pemantau mana yang paling bersih dan mana yang paling terbebani sehingga perlu prioritas pengawasan?'
  }
};

export const L3_DIAGRAMS: L3DiagramSpec[] = [
  {
    id: 'D1',
    idiom: 'Choropleth Map (Peta Sebaran)',
    key: { kpi: 'KPI-1', cbq: 'CBQ-1' },
    question: {
      A: 'Berdasarkan pola gradasi warna spasial pada peta ini, indikator pemantauan operasional dan keputusan prioritas mitigasi wilayah apa yang sedang ditunjukkan?',
      B: 'Melihat perbedaan kepekatan warna antarwilayah pada peta ini, informasi kondisi lingkungan kota apa yang paling tepat digambarkan?'
    }
  },
  {
    id: 'D2',
    idiom: 'Line Trend (Grafik Tren)',
    key: { kpi: 'KPI-2', cbq: 'CBQ-2' },
    question: {
      A: 'Berdasarkan pergerakan garis deret waktu ini, evaluasi tren kinerja antarperiode apa yang harus Anda laporkan?',
      B: 'Melihat naik-turunnya garis dari bulan ke bulan pada grafik ini, perubahan kondisi apa yang sedang terjadi?'
    }
  },
  {
    id: 'D3',
    idiom: 'Horizontal Bar (Diagram Batang)',
    key: { kpi: 'KPI-3', cbq: 'CBQ-3' },
    question: {
      A: 'Berdasarkan perbandingan panjang batang horizontal ini, prioritas pengawasan antar titik pemantau mana yang sedang dianalisis?',
      B: 'Melihat urutan panjang batang dari atas ke bawah ini, perbandingan kondisi apa yang sedang ditampilkan?'
    }
  }
];

export const STATION_NAMES = [
  'DKI1 (Bundaran HI)',
  'DKI2 (Kelapa Gading)',
  'DKI3 (Jagakarsa)',
  'DKI4 (Lubang Buaya)',
  'DKI5 (Kebon Jeruk)'
];

export const MONTH_PERIOD_OPTIONS = [
  'Jan 2024',
  'Feb 2024',
  'Mar 2024',
  'Apr 2024',
  'Mei 2024',
  'Jun 2024',
  'Jul 2024',
  'Agu 2024',
  'Sep 2024',
  'Okt 2024',
  'Nov 2024',
  'Des 2024',
  'Jan 2025',
  'Feb 2025',
  'Mar 2025',
  'Apr 2025',
  'Mei 2025',
  'Jun 2025',
  'Jul 2025',
  'Agu 2025',
  'Sep 2025',
  'Okt 2025',
  'Nov 2025'
];

export const MONTH_ANSWER_ALIASES: Record<string, string> = {
  'Jun 2025': 'Juni 2025'
};

export const MONTH_OPTIONS_DISPLAY = MONTH_PERIOD_OPTIONS.map((m) =>
  m === 'Jun 2025' ? 'Juni 2025' : m
);

export const TOP_PAIR_OPTIONS = [
  'DKI5 (Kebon Jeruk) & DKI2 (Kelapa Gading)',
  'DKI5 (Kebon Jeruk) & DKI1 (Bundaran HI)',
  'DKI2 (Kelapa Gading) & DKI3 (Jagakarsa)',
  'DKI3 (Jagakarsa) & DKI4 (Lubang Buaya)'
];

export const POLLUTANT_OPTIONS = ['PM2.5', 'PM10', 'SO2', 'CO', 'O3', 'NO2'];

export const TREND_CONDITION_OPTIONS = [
  'Membaik (nilai ISPU turun)',
  'Memburuk (nilai ISPU naik)',
  'Tetap sama'
];

export const L4_TASKS: QuizTaskSpec[] = [
  {
    id: 'A1',
    persona: 'A',
    title: 'Identifikasi Anomali Spasial-Temporal',
    goal: 'Peta Koroplet → klik wilayah beban tertinggi → Grafik Tren',
    text: 'Temukan wilayah/stasiun SPKU dengan rata-rata beban ISPU tertinggi (warna paling pekat) pada Peta Koroplet. Klik wilayah tersebut pada peta untuk memicu filter otomatis (cross-filter) ke Grafik Tren, lalu sebutkan pada bulan apa terjadi lonjakan rata-rata tertinggi di wilayah tersebut beserta nilai rata-rata ISPU bulan puncaknya.',
    targetStationId: 'DKI5',
    fields: [
      {
        key: 'stasiun',
        label: 'Stasiun dengan beban rata-rata tertinggi',
        type: 'select',
        options: STATION_NAMES,
        answer: 'DKI5 (Kebon Jeruk)'
      },
      {
        key: 'bulan_puncak',
        label: 'Bulan dengan rata-rata ISPU tertinggi di stasiun itu',
        type: 'select',
        options: MONTH_OPTIONS_DISPLAY,
        answer: 'Juni 2025'
      },
      {
        key: 'nilai_puncak',
        label: 'Rata-rata ISPU pada bulan puncak tersebut',
        type: 'number',
        unit: 'ISPU',
        placeholder: 'contoh: 101,4',
        answer: 101.4,
        tolerance: 0.15
      }
    ]
  },
  {
    id: 'A2',
    persona: 'A',
    title: 'Perbandingan Peringkat & Parameter Kritis',
    goal: 'Peringkat 5 SPKU → Rincian 6 Parameter Ambien',
    text: 'Pastikan tampilan berada pada seluruh DKI (klik Reset Filter bila filter wilayah masih aktif). Pada Diagram Batang Peringkat 5 SPKU, bandingkan dan pilih dua stasiun dengan rata-rata ISPU tertinggi, lalu periksa panel Rincian 6 Parameter Pencemar Ambien untuk menemukan satu-satunya parameter dengan status "Melebihi Batas" beserta nilai rata-ratanya.',
    fields: [
      {
        key: 'dua_tertinggi',
        label: 'Dua stasiun dengan rata-rata ISPU tertinggi',
        type: 'select',
        options: TOP_PAIR_OPTIONS,
        answer: 'DKI5 (Kebon Jeruk) & DKI2 (Kelapa Gading)'
      },
      {
        key: 'polutan_lebih',
        label: 'Parameter yang berstatus "Melebihi Batas"',
        type: 'select',
        options: POLLUTANT_OPTIONS,
        answer: 'PM2.5'
      },
      {
        key: 'nilai_mean',
        label: 'Rata-rata nilai parameter tersebut',
        type: 'number',
        unit: 'ISPU',
        placeholder: 'contoh: 71,4',
        answer: 71.4,
        tolerance: 0.15
      }
    ]
  },
  {
    id: 'B1',
    persona: 'B',
    title: 'Pencarian Kondisi Wilayah Tempat Tinggal',
    goal: 'Cari/klik Kecamatan Jagakarsa → Grafik Tren 3 bulan terakhir',
    text: 'Bayangkan Anda tinggal di Kecamatan Jagakarsa. Cari "Jagakarsa" pada kolom pencarian atas atau klik wilayahnya pada Peta Koroplet untuk memfilter Grafik Tren. Periksa tren 3 bulan terakhir (Sep → Nov 2025): apakah kualitas udara membaik atau memburuk, serta berapa rata-rata ISPU stasiun wilayah tersebut?',
    targetStationId: 'DKI3',
    fields: [
      {
        key: 'kondisi_3bulan',
        label: 'Arah kondisi udara 3 bulan terakhir (Sep → Nov 2025)',
        type: 'select',
        options: TREND_CONDITION_OPTIONS,
        answer: 'Membaik (nilai ISPU turun)'
      },
      {
        key: 'mean_stasiun',
        label: 'Rata-rata ISPU wilayah stasiun Jagakarsa (DKI3)',
        type: 'number',
        unit: 'ISPU',
        placeholder: 'contoh: 72,5',
        answer: 72.5,
        tolerance: 0.15
      }
    ]
  },
  {
    id: 'B2',
    persona: 'B',
    title: 'Transparansi Wilayah Terbersih & Reset Filter',
    goal: 'Peringkat 5 SPKU → Reset Filter ke seluruh DKI',
    text: 'Dashboard saat ini masih menampilkan filter wilayah sebelumnya (DKI3 Jagakarsa). Gunakan Diagram Batang Peringkat 5 SPKU untuk menemukan stasiun paling bersih dan stasiun dengan beban tertinggi, lalu tekan tombol "Reset Filter" agar tampilan kembali ke seluruh DKI Jakarta.',
    requireResetFilter: true,
    fields: [
      {
        key: 'stasiun_bersih',
        label: 'Stasiun dengan kualitas udara paling bersih',
        type: 'select',
        options: STATION_NAMES,
        answer: 'DKI4 (Lubang Buaya)'
      },
      {
        key: 'stasiun_tertinggi',
        label: 'Stasiun dengan beban ISPU rata-rata tertinggi',
        type: 'select',
        options: STATION_NAMES,
        answer: 'DKI5 (Kebon Jeruk)'
      }
    ]
  }
];

export const SUS_STATEMENTS = [
  'Saya berpikir akan sering menggunakan dashboard ini.',
  'Saya merasa dashboard ini rumit untuk digunakan.',
  'Saya merasa dashboard ini mudah digunakan.',
  'Saya membutuhkan bantuan orang teknis untuk dapat menggunakan dashboard ini.',
  'Saya merasa fitur-fitur dashboard ini (peta, grafik tren, diagram batang, pencarian) terintegrasi dengan baik.',
  'Saya merasa ada banyak hal yang tidak konsisten pada dashboard ini.',
  'Saya merasa kebanyakan orang akan cepat memahami cara menggunakan dashboard ini.',
  'Saya merasa dashboard ini membingungkan.',
  'Saya merasa percaya diri saat menggunakan dashboard ini.',
  'Saya perlu banyak belajar sebelum dapat menggunakan dashboard ini.'
];

export const CONSENT_ITEMS = [
  'Saya mengikuti uji coba dashboard ini secara sukarela, tanpa paksaan dan tanpa imbalan yang mengikat.',
  'Saya memahami bahwa yang diuji adalah dashboard, bukan kemampuan saya, dan saya boleh berhenti kapan saja tanpa konsekuensi.',
  'Saya mengizinkan jawaban, waktu pengerjaan, dan aktivitas klik saya selama uji direkam dan diolah untuk laporan evaluasi visualisasi data.',
  'Saya memahami bahwa nama saya tidak akan dipublikasikan dalam laporan; hasil disajikan dengan kode responden.'
];

export const CONFIDENCE_LABELS = [
  'Menebak',
  'Ragu-ragu',
  'Cukup yakin',
  'Yakin',
  'Sangat yakin'
];

export const LITERACY_LABELS = [
  'Hampir tidak pernah',
  'Jarang',
  'Kadang-kadang',
  'Sering',
  'Hampir setiap hari'
];

export const SUS_SCALE_LABELS = [
  'Sangat tidak setuju',
  'Tidak setuju',
  'Netral',
  'Setuju',
  'Sangat setuju'
];

export const AGE_GROUPS = ['< 20', '20–29', '30–39', '40–49', '≥ 50'];

export function getBlindedBarLabel(index: number): string {
  return `Baris ${String.fromCharCode(65 + index)}`;
}

export function getTasksForPersona(persona: PersonaCode): QuizTaskSpec[] {
  return L4_TASKS.filter((task) => task.persona === persona);
}

export function parseNumericInput(raw: string): number | null {
  const normalized = raw
    .replace(/ispu/gi, '')
    .replace(/%/g, '')
    .trim()
    .replace(/,/g, '.');
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

export function checkFieldAnswer(field: TaskFieldSpec, rawValue: string): boolean {
  if (field.type === 'select') {
    return rawValue === String(field.answer);
  }
  const parsed = parseNumericInput(rawValue);
  if (parsed === null || typeof field.answer !== 'number') return false;
  const tol = field.tolerance ?? 0.15;
  return Math.abs(parsed - field.answer) <= tol + 1e-9;
}

export function computeSusScore(answers: number[]): number | null {
  if (
    answers.length !== 10 ||
    answers.some((v) => !Number.isInteger(v) || v < 1 || v > 5)
  ) {
    return null;
  }
  const total = answers.reduce(
    (sum, val, idx) => sum + (idx % 2 === 0 ? val - 1 : 5 - val),
    0
  );
  return total * 2.5;
}

export function getSusGrade(score: number): { grade: string; label: string } {
  if (score >= 80.3) return { grade: 'A', label: 'Sangat baik' };
  if (score >= 74) return { grade: 'B', label: 'Baik' };
  if (score >= 68) return { grade: 'C', label: 'Cukup' };
  if (score >= 51) return { grade: 'D', label: 'Kurang' };
  return { grade: 'F', label: 'Buruk' };
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateRespondentId(
  persona: PersonaCode,
  rng: () => number = Math.random
): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(rng() * alphabet.length)];
  }
  return `${persona}-${suffix}`;
}

export function sanitizeText(text: string, maxLen: number = 300): string {
  return text
    .replace(/[\t\r\n;|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function formatSummaryText(payload: QuizSubmissionPayload): string {
  const f1 = (v: number) => v.toFixed(1);
  return [
    `HASIL UJI DASHBOARD ISPU DKI JAKARTA ${payload.id}`,
    `[PROFIL];${payload.profile.name};${payload.profile.persona};${payload.profile.age};literasi ${payload.profile.literacy};${payload.profile.mode}`,
    ...payload.l3.map(
      (item) =>
        `[L3];${item.diagram};urutan ${item.order};${item.kpi};${item.cbq};E2E ${
          item.e2e ? 1 : 0
        };${f1(item.latency)} s;yakin ${item.confidence}`
    ),
    ...payload.l4.map(
      (task) =>
        `[L4];${task.task};sukses ${task.success ? 1 : 0};${f1(
          task.time
        )} s;salah ${task.wrongSubmits};klik ${task.clicks};tanpa respons ${
          task.deadClicks
        };filter ${task.filterChanges};cross ${
          task.crossfilter === null ? '-' : task.crossfilter ? 1 : 0
        };reset ${task.resetUsed ? 1 : 0}`
    ),
    `[SUS];${payload.sus.join(';')};skor ${payload.susScore}`,
    `[META];${payload.startedAt};${payload.durationSec} s;${
      payload.device?.viewport ?? '-'
    }`
  ].join('\n');
}
