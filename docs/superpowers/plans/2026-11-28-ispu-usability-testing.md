# ISPU DKI Jakarta Usability Testing Suite (Level 3 & 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menambahkan alur usability testing Munzner Level 3 & Level 4 lengkap (`/quiz`), dashboard analitik developer berpassword (`/hasil`), proxy serverless Google Sheets (`/api/*`), dan *cross-filtering* antar-komponen pada Dashboard ISPU DKI Jakarta tanpa mengubah tampilan halaman utama (`/`).

**Architecture:** Aplikasi Vite + React 19 + Tailwind CSS v4 menggunakan routing berbasis `window.location.pathname` (`/` → Dashboard Utama, `/quiz` → Usability Testing, `/hasil` → Developer Analytics) dengan `vercel.json` rewrite untuk SPA dan Vercel Serverless Functions (`/api/submit`, `/api/auth`, `/api/results`, `/api/logout`) yang mem-proxy Google Apps Script Web App (`APPS_SCRIPT_URL` + `APPS_SCRIPT_SECRET`). Autentikasi `/hasil` memakai verifikasi *constant-time* `ADMIN_PASSWORD` dan cookie `HttpOnly` bertanda tangan HMAC-SHA256.

**Tech Stack:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Leaflet, Lucide React, Node.js `crypto` & `node:test` + `esbuild` (untuk verifikasi unit test tanpa menambah dependensi npm).

**Spec:** `docs/superpowers/specs/2026-11-28-ispu-usability-testing-design.md`

## Global Constraints
- Halaman utama `/` harus tampil murni sebagai Dashboard ISPU DKI Jakarta tanpa banner, tombol, atau elemen kuis.
- Tidak menyimpan `ADMIN_PASSWORD`, `AUTH_SECRET`, `APPS_SCRIPT_URL`, atau `APPS_SCRIPT_SECRET` di kode `src/` (*client bundle*).
- Desain UI `/quiz` dan `/hasil` wajib selaras dengan **Aqua Bento Design System** (`#D7F1F4`–`#B9E6EC`, `#FFFFFF`, `#0D3843`, `#0284C7`, `#14A9BC`, `#FFC23D`, font `Poppins` / `DM Sans`).
- Stimulus Level 3 wajib dalam kondisi *blinded* (tanpa judul, subjudul, legenda, satuan indikator, atau label KPI) dan `Decode Latency` diukur setelah stimulus tampil.
- Mode uji `/?uji=B2` otomatis memulai dengan filter aktif `DKI3 (Jagakarsa)` agar tombol `Reset Filter` langsung terlihat dan wajib ditekan sebelum jawaban B2 dikirim.

## Review Focus
- Pengiriman `/quiz` saat `APPS_SCRIPT_URL` belum dikonfigurasi tidak boleh crash atau menghilangkan hasil; harus menyimpan ke `localStorage` dan mengembalikan status `not_configured` agar user tetap bisa unduh JSON / salin ringkasan.
- Verifikasi `/api/auth` dan `/api/results` wajib menolak cookie yang dimodifikasi, kedaluwarsa, atau tanpa cookie (`401`), serta memakai perbandingan hash panjang-tetap (`timingSafeEqual`) agar tidak rentan *timing attack* atau crash perbedaan panjang string.
- Perhitungan *Fleiss' Kappa* pada `usabilityMetrics.ts` harus menangani kasus 0 responden, 1 responden (`n < 2`), atau kondisi seluruh penilai memilih kategori sama ($\bar{P}_e = 1$) tanpa menghasilkan `NaN` atau `Infinity`.
- Pada Level 4 Task B1 dan A1, input angka pengguna dengan koma desimal Indonesia (mis. `72,5` atau `101,4`) maupun titik (`72.5`, `101.4`) dan angka presisi (`72.45`, `101.37`) harus diterima oleh parser toleransi `±0.15`.
- Pada `BentoDashboardPage`, mengklik stasiun lalu menekan `Reset Filter` harus mengembalikan seluruh grafik (`TrendChart`, `ComparisonStack`, `HexaMetricGridPanel`, `SpatialMap`, `RankingBar`) ke agregat seluruh DKI Jakarta dan memperbarui atribut `data-active-station=""` serta `data-reset-count`.

---

### Task 1: Konfigurasi Routing Vercel, Vite Base, & Serverless Auth/Sheets API

**Files:**
- Modify: `vite.config.ts:5-7`
- Create: `vercel.json`
- Create: `api/_lib/types.ts`
- Create: `api/_lib/crypto.ts`
- Create: `api/auth.ts`
- Create: `api/logout.ts`
- Create: `api/submit.ts`
- Create: `api/results.ts`
- Test: `tests/api-crypto-handlers.test.ts`

**Interfaces:**
- Produces `api/_lib/crypto.ts`:
  - `safeEqualPassword(input: string, expected: string): boolean`
  - `createSessionToken(secret: string, ttlSeconds?: number, nowMs?: number): string`
  - `verifySessionToken(token: string | undefined, secret: string, nowMs?: number): boolean`
  - `parseCookies(cookieHeader: string | undefined): Record<string, string>`
  - `buildSessionCookie(token: string, maxAgeSeconds: number, isProd: boolean): string`
  - `buildClearCookie(isProd: boolean): string`
- Produces HTTP endpoints: `POST /api/auth`, `GET /api/auth`, `POST /api/logout`, `POST /api/submit`, `GET /api/results`.

- [ ] **Step 1: Write the failing test**

Buat `tests/api-crypto-handlers.test.ts` yang menguji:
1. `safeEqualPassword` mengembalikan `true` hanya untuk string identik (termasuk beda panjang tanpa throw).
2. `createSessionToken` + `verifySessionToken` lolos untuk token valid, menolak token yang diubah 1 karakter, menolak token kedaluwarsa, dan menolak secret yang berbeda.
3. `parseCookies` mengekstrak `ispu_hasil_session` dari header cookie multi-entry yang mengandung `=`.
4. Handler `api/auth.ts` (`POST` password salah → `401`, password benar → `200` + `Set-Cookie`, `GET` tanpa cookie → `{ authenticated: false }`), `api/results.ts` (`GET` tanpa cookie → `401`), dan `api/submit.ts` (`POST` tanpa `APPS_SCRIPT_URL` → `200` `{ ok: false, status: 'not_configured' }`, payload invalid → `400`).

- [ ] **Step 2: Run test to verify it fails**

Run: `.\node_modules\.bin\esbuild tests/api-crypto-handlers.test.ts --bundle --platform=node --format=esm --outfile=tests/.tmp-api.mjs && node --test tests/.tmp-api.mjs`
Expected: FAIL karena file `api/_lib/crypto.ts` dan handlers belum ada.

- [ ] **Step 3: Implement `vite.config.ts`, `vercel.json`, `api/_lib/*`, and `api/*.ts`**

1. Ubah `base: './'` menjadi `base: '/'` di `vite.config.ts`.
2. Buat `vercel.json` dengan rewrite non-`/api/` non-file statis ke `/index.html`.
3. Buat `api/_lib/types.ts` (`ApiRequest`, `ApiResponse` kompatibel dengan Vercel Node runtime tanpa dependency eksternal).
4. Buat `api/_lib/crypto.ts` menggunakan `node:crypto` (`createHash('sha256')`, `timingSafeEqual`, `createHmac('sha256', secret)`).
5. Buat `api/auth.ts`, `api/logout.ts`, `api/submit.ts`, `api/results.ts` dengan validasi method, ukuran/struktur payload, pembacaan env vars (`ADMIN_PASSWORD`, `AUTH_SECRET`, `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`), dan status error yang informatif tanpa membocorkan secret.

- [ ] **Step 4: Run test to verify it passes**

Run: `.\node_modules\.bin\esbuild tests/api-crypto-handlers.test.ts --bundle --platform=node --format=esm --outfile=tests/.tmp-api.mjs && node --test tests/.tmp-api.mjs`
Expected: PASS (all assertions green).

- [ ] **Step 5: Commit**

```bash
git add vite.config.ts vercel.json api/ tests/api-crypto-handlers.test.ts
git commit -m "feat(api): tambah routing vercel, serverless auth hmac, dan proxy google sheets"
```

---

### Task 2: Cross-Filtering Dashboard Utama (`/` & `/?uji=...`) & Pre-Filter Mode `B2`

**Files:**
- Modify: `src/utils/dataParser.ts`
- Modify: `src/components/charts/TrendChart.tsx`
- Modify: `src/components/charts/SpatialMap.tsx`
- Modify: `src/components/charts/RankingBar.tsx`
- Modify: `src/components/charts/ComparisonStack.tsx`
- Modify: `src/components/bento/HexaMetricGridPanel.tsx`
- Modify: `src/pages/BentoDashboardPage.tsx`
- Test: `tests/data-parser-crossfilter.test.ts`

**Interfaces:**
- Produces `src/utils/dataParser.ts`:
  - `getStationFilteredRows(stationName?: string | null): RawIspuRow[]`
  - `getMonthlyTrendsForStation(stationName?: string | null): MonthlyTrend[]`
  - `getDailyPeakSeriesForStation(stationName?: string | null): DailyPeakPoint[]`
  - `getTopAnomaliesForStation(stationName?: string | null, limit?: number): DailyPeakPoint[]`
  - `getYoYBreakdownForStation(stationName?: string | null): Record<number, YoYCategoryStat>`
  - `getSubIndicesForStation(stationName?: string | null): SubIndexInfo[]`
- Modifies component props:
  - `TrendChart`: `{ selectedStation?: StationData | null; blinded?: boolean }`
  - `RankingBar`: `{ onSelectStation?: (st: StationData) => void; selectedStationId?: string | null; blinded?: boolean }`
  - `SpatialMap`: `{ onSelectStation?: (st: StationData, kecamatanName?: string) => void; searchQuery?: string; selectedStationId?: string | null }`
  - `ComparisonStack`: `{ selectedStation?: StationData | null }`
  - `HexaMetricGridPanel`: `{ onSelectSubIndex?: (info: SubIndexInfo) => void; selectedStation?: StationData | null }`

- [ ] **Step 1: Write the failing test**

Buat `tests/data-parser-crossfilter.test.ts` (atau test parser murni yang menguji fungsi agregasi pada `RAW_CSV_ROWS` / CSV sample):
1. `getMonthlyTrendsForStation('DKI5 (Kebon Jeruk)')` menghasilkan puncak bulanan `2025-06` (`Juni 2025`) dengan `avgIspu` ≈ `101.37` (berbeda dari agregat DKI `94.83`).
2. `getMonthlyTrendsForStation('DKI3 (Jagakarsa)')` menghasilkan 3 bulan terakhir (`2025-09` = `83.87`, `2025-10` = `76.9`, `2025-11` ≈ `57.28`, tren turun/membaik).
3. `getMonthlyTrendsForStation(null)` identik dengan `MONTHLY_TRENDS`.
4. `getYoYBreakdownForStation('DKI4 (Lubang Buaya)')` dan `getSubIndicesForStation('DKI5 (Kebon Jeruk)')` hanya mengagregasi baris stasiun tersebut.

- [ ] **Step 2: Run test to verify it fails**

Run: `.\node_modules\.bin\esbuild tests/data-parser-crossfilter.test.ts --bundle --platform=node --format=esm --loader:.csv=text --outfile=tests/.tmp-parser.mjs && node --test tests/.tmp-parser.mjs`
Expected: FAIL dengan error fungsi belum diekspor di `dataParser.ts`.

- [ ] **Step 3: Implement cross-filter data helpers and wire dashboard components**

1. Ekspor helper per-stasiun di `src/utils/dataParser.ts` (gunakan kembali `buildMonthlyTrends`, `buildDailyPeakSeries`, `buildYoYBreakdown`, `buildSubIndices` agar tidak ada duplikasi logika).
2. Perbarui `TrendChart.tsx` agar memproses data dari `selectedStation?.name` dan mendukung prop `blinded` (menyembunyikan header, tab switcher, label batas baik/sedang teks, tooltip, dan footer untuk mode Level 3).
3. Perbarui `SpatialMap.tsx` agar menerima `selectedStationId` dan menandai highlight poligon stasiun aktif pada peta utama.
4. Perbarui `RankingBar.tsx` agar menerima `selectedStationId` (highlight visual batang aktif) dan `blinded` (menyembunyikan header, unit "ISPU", badge "Paling Bersih/Beban Tertinggi", label batas sumbu teks, dan footer, serta menyamarkan nama menjadi `Titik 1`..`Titik 5` atau kode netral untuk Level 3).
5. Perbarui `ComparisonStack.tsx` dan `HexaMetricGridPanel.tsx` untuk memfilter data saat `selectedStation` aktif.
6. Perbarui `BentoDashboardPage.tsx`:
   - State `selectedStationFilter`, `selectedKecamatanFilter`, `detailModalStation`, `resetCount`.
   - Saat mount, cek `new URLSearchParams(window.location.search).get('uji')`: jika `'B2'`, inisialisasi `selectedStationFilter` ke `STATIONS.find(s => s.id === 'DKI3')`.
   - Klik di peta (`SpatialMap`), bar (`RankingBar`), atau pilihan di `SearchBarWidget` langsung memperbarui `selectedStationFilter` (memicu *cross-filter* ke seluruh zona).
   - Tampilkan **Filter Active Bar** bergaya Aqua Bento di atas Zona 2 ketika `selectedStationFilter` aktif, lengkap dengan tombol `"Detail & Peta Fokus"` (membuka modal `EnlargedSpatialMap`) dan tombol **`Reset Filter`** (`id="reset-filter-btn"`).
   - Tambah atribut DOM `data-uji-dashboard="1"`, `data-active-station={selectedStationFilter?.id ?? ''}`, dan `data-reset-count={String(resetCount)}` pada root pembungkus agar parent iframe dapat memantau perubahan state secara presisi.

- [ ] **Step 4: Run test & TypeScript check to verify they pass**

Run: `.\node_modules\.bin\esbuild tests/data-parser-crossfilter.test.ts --bundle --platform=node --format=esm --loader:.csv=text --outfile=tests/.tmp-parser.mjs && node --test tests/.tmp-parser.mjs && .\node_modules\.bin\tsc --noEmit`
Expected: PASS (0 failures, 0 TypeScript errors).

- [ ] **Step 5: Commit**

```bash
git add src/utils/dataParser.ts src/components/ src/pages/BentoDashboardPage.tsx tests/data-parser-crossfilter.test.ts
git commit -m "feat(dashboard): tambah cross-filtering antar panel, reset filter, dan mode pre-filter uji B2"
```

---

### Task 3: Konfigurasi Uji Quiz, Blinded Choropleth SVG, & Iframe Interaction Tracker

**Files:**
- Create: `src/utils/quizConfig.ts`
- Create: `src/components/quiz/BlindedChoroplethSvg.tsx`
- Create: `src/utils/iframeTracker.ts`
- Test: `tests/quiz-config-and-grading.test.ts`

**Interfaces:**
- Produces `src/utils/quizConfig.ts`:
  - `PERSONAS`, `KPI_OPTIONS`, `CBQ_OPTIONS`, `L3_DIAGRAMS`, `L4_TASKS`, `SUS_STATEMENTS`, `CONFIDENCE_LABELS`, `AGE_GROUPS`, `LITERACY_LABELS`, `CONSENT_ITEMS`
  - `getTasksForPersona(persona: 'A' | 'B'): QuizTaskSpec[]`
  - `parseNumericInput(raw: string): number | null`
  - `checkFieldAnswer(field: TaskFieldSpec, rawValue: string): boolean`
  - `computeSusScore(answers: number[]): number | null`
  - `getSusGrade(score: number): { grade: string; label: string }`
  - `generateRespondentId(persona: 'A' | 'B', rng?: () => number): string`
  - `shuffleArray<T>(items: T[], rng?: () => number): T[]`
  - `sanitizeText(text: string, maxLen?: number): string`
  - `formatSummaryText(payload: QuizSubmissionPayload): string`
- Produces `src/utils/iframeTracker.ts`:
  - `readDashboardState(doc: Document | null | undefined): { activeStation: string; resetCount: number; ready: boolean }`
  - `attachDashboardTracker(doc: Document, startPerfNow: number, maxLogs?: number): TrackerHandle`

- [ ] **Step 1: Write the failing test**

Buat `tests/quiz-config-and-grading.test.ts`:
1. `checkFieldAnswer` pada Task A1 (`stasiun`: `'DKI5 (Kebon Jeruk)'`, `bulan_puncak`: `'Juni 2025'`, `nilai_puncak`: `'101,4'` dan `'101.37'` lulus, `'94.8'` gagal).
2. `checkFieldAnswer` pada Task B1 (`kondisi_3bulan`: `'Membaik (nilai ISPU turun)'`, `mean_stasiun`: `'72,5'`, `'72.45'`, `'72.4'` lulus dalam toleransi `±0.15`, `'70.8'` gagal).
3. `computeSusScore`: semua `5` → `100`, semua `1` → `0`, semua `3` → `50`, array tidak lengkap (`[5,4,...]` length 9 atau mengandung `0`) → `null`.
4. `getSusGrade`: `85 → A`, `75 → B`, `70 → C`, `55 → D`, `40 → F`.
5. `generateRespondentId('A')` selalu match `/^A-[A-Z2-9]{4}$/`.

- [ ] **Step 2: Run test to verify it fails**

Run: `.\node_modules\.bin\esbuild tests/quiz-config-and-grading.test.ts --bundle --platform=node --format=esm --outfile=tests/.tmp-quizcfg.mjs && node --test tests/.tmp-quizcfg.mjs`
Expected: FAIL dengan error modul tidak ditemukan.

- [ ] **Step 3: Implement `quizConfig.ts`, `BlindedChoroplethSvg.tsx`, and `iframeTracker.ts`**

1. Tulis `src/utils/quizConfig.ts` sesuai seluruh skenario, opsi KPI/CBQ domain ISPU, 4 Task Level 4 dengan kunci eksak dari `data_bersih.csv`, 10 item SUS, dan helper format/sanitasi.
2. Tulis `src/components/quiz/BlindedChoroplethSvg.tsx`: memproyeksikan 42 fitur poligon & multipoligon `jakarta_kecamatan.json` ke `<svg viewBox="0 0 560 400">` dengan koreksi aspek lintang `Math.cos((-6.2 * Math.PI) / 180)`, diwarnai `getChoroplethColor(st.avgIspu)` tanpa judul, tanpa label, dan `pointer-events-none`.
3. Tulis `src/utils/iframeTracker.ts`: membaca `data-uji-dashboard`, `data-active-station`, `data-reset-count`, serta mencatat klik interaktif, *dead clicks*, dan perubahan input/search di dalam iframe tanpa mengganggu interaksi user.

- [ ] **Step 4: Run test to verify it passes**

Run: `.\node_modules\.bin\esbuild tests/quiz-config-and-grading.test.ts --bundle --platform=node --format=esm --outfile=tests/.tmp-quizcfg.mjs && node --test tests/.tmp-quizcfg.mjs && .\node_modules\.bin\tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/quizConfig.ts src/components/quiz/BlindedChoroplethSvg.tsx src/utils/iframeTracker.ts tests/quiz-config-and-grading.test.ts
git commit -m "feat(quiz): tambah konfigurasi soal l3-l4 ispu, peta svg blinded, dan tracker iframe"
```

---

### Task 4: Mesin Komputasi Metrik Praktikum (Fleiss' Kappa, Diagnosis, & Ekspor CSV)

**Files:**
- Create: `src/utils/usabilityMetrics.ts`
- Test: `tests/usability-metrics.test.ts`

**Interfaces:**
- Produces `src/utils/usabilityMetrics.ts`:
  - `computeFleissKappa(responses: QuizSubmissionPayload[]): FleissKappaSummary` (untuk kategori CBQ pada D1, D2, D3; berisi `kappaTotal`, `kappaInternal`, `kappaPublik`, `matrix`, `pBar`, `peBar`)
  - `computeAggregateMetrics(responses: QuizSubmissionPayload[]): AggregateUsabilityReport` (mencakup metrik Total, Persona A, Persona B, Modus/Majority Vote per diagram, Lucky Guess count, Task Completion Rate, Time-on-Task success vs all, Mean Wrong Submits, Mean Dead Clicks, Mean Error Rate, Mean SUS Score, dan `diagnosisItems`)
  - `generateExcelCsv(responses: QuizSubmissionPayload[]): string`

- [ ] **Step 1: Write the failing test**

Buat `tests/usability-metrics.test.ts`:
1. Kasus kesepakatan sempurna (seluruh responden memilih CBQ-1 untuk D1, CBQ-2 untuk D2, CBQ-3 untuk D3): `kappaTotal === 1`, `accE2E === 100`.
2. Kasus data campuran terkontrol (4 responden dengan distribusi diketahui) diverifikasi terhadap hasil hitungan manual rumus Fleiss' Kappa ($P_i$, $\bar{P}$, $\bar{P}_e$, $\kappa$).
3. Edge case kosong (`[]`), responden tunggal (`n = 1` → `kappa = null`, tidak `NaN`), dan semua memilih 1 kategori saja di semua diagram ($\bar{P}_e = 1$ → tidak `NaN` / `Infinity`).
4. Verifikasi `luckyCount` bertambah hanya jika `e2e === true && confidence <= 2`.
5. Verifikasi `meanTimeSuccess` menghitung rata-rata hanya untuk `success === true`, `meanErrorRate` = rata-rata `wrongSubmits + deadClicks`, dan `diagnosisItems` mendeteksi diagram dengan mayoritas `< 85%` atau meleset dari Ground Truth.
6. Verifikasi `generateExcelCsv` diawali BOM `\uFEFF`, meng-escape tanda kutip/koma, dan memuat bagian Matriks Fleiss' Kappa serta Log Responden.

- [ ] **Step 2: Run test to verify it fails**

Run: `.\node_modules\.bin\esbuild tests/usability-metrics.test.ts --bundle --platform=node --format=esm --outfile=tests/.tmp-metrics.mjs && node --test tests/.tmp-metrics.mjs`
Expected: FAIL karena `src/utils/usabilityMetrics.ts` belum ada.

- [ ] **Step 3: Implement `src/utils/usabilityMetrics.ts`**

Implementasikan rumus Fleiss' Kappa ($\kappa_{Internal}$, $\kappa_{Publik}$, $\kappa_{Total}$), statistik deskriptif (Mean & Sample SD), agregasi per persona & per diagram/task, mesin diagnosis otomatis, dan generator CSV ber-BOM UTF-8 yang terstruktur rapi untuk laporan Excel.

- [ ] **Step 4: Run test to verify it passes**

Run: `.\node_modules\.bin\esbuild tests/usability-metrics.test.ts --bundle --platform=node --format=esm --outfile=tests/.tmp-metrics.mjs && node --test tests/.tmp-metrics.mjs && .\node_modules\.bin\tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/usabilityMetrics.ts tests/usability-metrics.test.ts
git commit -m "feat(metrics): tambah kalkulasi fleiss kappa, metrik l3-l4, diagnosis, dan ekspor csv"
```

---

### Task 5: Halaman `/quiz` Selaras Aqua Bento (Alur Lengkap Uji Level 3, Level 4, & SUS)

**Files:**
- Modify: `src/styles/tokens.css`
- Create: `src/components/quiz/QuizRail.tsx`
- Create: `src/components/quiz/QuizStepsIntro.tsx`
- Create: `src/components/quiz/Level3Section.tsx`
- Create: `src/components/quiz/Level4Section.tsx`
- Create: `src/components/quiz/SusAndFinishSection.tsx`
- Create: `src/pages/QuizPage.tsx`

**Interfaces:**
- Consumes `quizConfig.ts`, `BlindedChoroplethSvg.tsx`, `TrendChart.tsx` (`blinded`), `RankingBar.tsx` (`blinded`), `iframeTracker.ts`.
- Produces `QuizPage` component untuk rute `/quiz`, mengirim payload akhir ke `POST /api/submit` dan fallback menyimpan ke `localStorage` dengan kunci `ispu_uji_<id>`.

- [ ] **Step 1: Tambahkan utility styling Aqua Bento Quiz & print rules di `src/styles/tokens.css`**

Tambahkan aturan `@media print` untuk `.consent-print` (agar hanya formulir pernyataan kesediaan yang tercetak rapi saat klik "Cetak PDF") serta animasi ringan/scrollbar bila dibutuhkan, tetap memanfaatkan kelas Tailwind & token Aqua Bento (`--bento-teal-600`, `--bento-yellow-500`, `--bento-ink`, dll.).

- [ ] **Step 2: Buat komponen modular `/quiz` (`QuizRail`, `QuizStepsIntro`, `Level3Section`, `Level4Section`, `SusAndFinishSection`)**

1. `QuizRail.tsx`: Sidebar kiri Aqua Bento menampilkan judul *"Uji Dashboard ISPU DKI"*, 5 langkah progres, progress bar, dan badge kode responden (`A-XXXX` / `B-XXXX`).
2. `QuizStepsIntro.tsx`: `WelcomeStep` (daftar 3 bagian + peringatan `window.innerWidth < 1100`), `ProfileStep` (Nama, Usia, Persona A/B dengan `?persona=` lock, Literasi 1–5), `ConsentStep` (4 checklist + Centang semua), dan `PrintableConsent`.
3. `Level3Section.tsx`: `Level3IntroStep` (pratinjau pilihan KPI & CBQ) + `Level3DiagramStep` (siap → hitung mundur 3-2-1 → tampil stimulus `BlindedChoroplethSvg` / `TrendChart blinded` / `RankingBar blinded` + radio KPI & CBQ + timer `Decode Latency` via `performance.now()` → layar `Confidence 1–5`).
4. `Level4Section.tsx`: `Level4IntroStep` (preview dok bawah) + `Level4TaskStep` (`pre` skenario → `loading` iframe `/?uji=${task.id}` → `run` dengan dok kontrol Aqua Bento di bawah layar, stopwatch real-time, tombol expand/ringkas skenario, laci jawaban `sheet` dengan tombol `Saya menyerah` & `Kirim jawaban`, serta validasi khusus Task B2 memastikan `resetCount > 0 && activeStation === ''`).
5. `SusAndFinishSection.tsx`: `SusStep` (10 pernyataan Likert 1–5 + keyboard `1–5`), `CommentStep` (saran maks. 300 karakter), dan `DoneStep` (status kirim ke `/api/submit`, 3 kartu skor ringkas, tombol Cetak PDF, Unduh JSON, Salin Ringkasan, Responden Berikutnya).

- [ ] **Step 3: Buat `src/pages/QuizPage.tsx` yang mengorkestrasi seluruh state sesi uji & pengiriman `/api/submit`**

Pastikan:
- Pengacakan `order` (D1/D2/D3), `kpiOrder`, dan `cbqOrder` dilakukan sekali saat masuk sesi.
- Proteksi `beforeunload` aktif saat sesi berjalan sebelum `done`.
- `POST /api/submit` menangani response `200`, `not_configured`, atau error jaringan dengan graceful fallback `localStorage`.

- [ ] **Step 4: Verify TypeScript & Vite build**

Run: `.\node_modules\.bin\tsc --noEmit && npm run build`
Expected: PASS (exit 0, tidak ada error TS maupun bundling Vite).

- [ ] **Step 5: Commit**

```bash
git add src/styles/tokens.css src/components/quiz/ src/pages/QuizPage.tsx
git commit -m "feat(quiz): bangun halaman usability testing /quiz selaras aqua bento"
```

---

### Task 6: Halaman `/hasil` Developer Analytics, Integrasi Routing `App.tsx`, & Panduan Google Sheets

**Files:**
- Create: `src/components/hasil/LoginGate.tsx`
- Create: `src/components/hasil/KappaMatrixCard.tsx`
- Create: `src/components/hasil/RespondentDetailModal.tsx`
- Create: `src/pages/HasilPage.tsx`
- Modify: `src/App.tsx`
- Modify: `index.html`
- Create: `docs/SETUP_GOOGLE_SHEETS_VERCEL.md`

**Interfaces:**
- Consumes `usabilityMetrics.ts`, `/api/auth`, `/api/results`, `/api/logout`.
- Produces routing lengkap di `src/App.tsx` untuk `/`, `/quiz`, dan `/hasil`, serta panduan setup Google Apps Script + `Code.gs`.

- [ ] **Step 1: Buat komponen `/hasil` (`LoginGate`, `KappaMatrixCard`, `RespondentDetailModal`, `HasilPage`)**

1. `LoginGate.tsx`: Kartu login Aqua Bento meminta password developer, memanggil `POST /api/auth`, menampilkan pesan error bila salah atau bila server env belum diatur.
2. `KappaMatrixCard.tsx`: Menampilkan matriks frekuensi kategorikal (D1, D2, D3 × CBQ-1, CBQ-2, CBQ-3), $P_i$, Modus vs Ground Truth, badge lulus/perlu perbaikan ($\kappa \ge 0.75$), untuk tab/bagian Total, Operator Internal, dan Warga Publik.
3. `RespondentDetailModal.tsx`: Modal rincian 1 responden (profil, log L3, log L4 termasuk `clicks`/`deadClicks`/`crossfilter`/`log`, jawaban SUS per item, komentar).
4. `HasilPage.tsx`:
   - Mengecek sesi via `GET /api/auth`.
   - Mengambil data via `GET /api/results` (plus tombol opsional muat cache lokal `localStorage` untuk pengujian offline sebelum deploy!).
   - Menampilkan kartu KPI eksekutif, Tabel Komparasi Antar Persona (A vs B), `KappaMatrixCard`, Diagnosis & Rekomendasi Perbaikan Otomatis, Daftar Responden terfilter, tombol **Unduh CSV Rekap (Excel-Ready)**, Refresh, dan Logout.

- [ ] **Step 2: Hubungkan routing di `src/App.tsx` & rapikan `index.html`**

- Di `src/App.tsx`, baca `window.location.pathname` (`/` → `BentoDashboardPage`, `/quiz` → `QuizPage`, `/hasil` → `HasilPage`) dan perbarui `document.title` sesuai halaman aktif.

- [ ] **Step 3: Tulis `docs/SETUP_GOOGLE_SHEETS_VERCEL.md`**

Sertakan:
- Kode `Code.gs` lengkap & teruji secara logika untuk Google Apps Script (membuat 4 sheet: `Raw_JSON`, `Ringkasan_Responden`, `Log_Level_3`, `Log_Level_4`, memverifikasi `secret`, menyimpan baris saat `doPost`, mengembalikan array JSON saat `doGet`).
- Tutorial langkah demi langkah bagi pemula (buka Google Sheets → Extensions → Apps Script → paste kode → Deploy Web App → isi 4 Env Vars di Vercel: `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, `ADMIN_PASSWORD`, `AUTH_SECRET` → Redeploy).

- [ ] **Step 4: Run ALL unit tests, TypeScript check, Vite build, and clean temp test bundles**

Run: `.\node_modules\.bin\esbuild tests/api-crypto-handlers.test.ts --bundle --platform=node --format=esm --outfile=tests/.tmp-api.mjs && node --test tests/.tmp-api.mjs && .\node_modules\.bin\esbuild tests/data-parser-crossfilter.test.ts --bundle --platform=node --format=esm --loader:.csv=text --outfile=tests/.tmp-parser.mjs && node --test tests/.tmp-parser.mjs && .\node_modules\.bin\esbuild tests/quiz-config-and-grading.test.ts --bundle --platform=node --format=esm --outfile=tests/.tmp-quizcfg.mjs && node --test tests/.tmp-quizcfg.mjs && .\node_modules\.bin\esbuild tests/usability-metrics.test.ts --bundle --platform=node --format=esm --outfile=tests/.tmp-metrics.mjs && node --test tests/.tmp-metrics.mjs && Remove-Item tests/.tmp-*.mjs -Force && npm run build`
Expected: ALL unit tests PASS, `tsc` PASS, `vite build` PASS (`dist/` terbarui).

- [ ] **Step 5: Commit**

```bash
git add src/components/hasil/ src/pages/HasilPage.tsx src/App.tsx index.html docs/SETUP_GOOGLE_SHEETS_VERCEL.md dist/
git commit -m "feat(hasil): tambah dashboard analitik /hasil berpassword, routing app, dan panduan google sheets"
```

---

## Self-Review Checklist
- **Spec Coverage:**
  - Rute `/` murni tanpa kuis + cross-filtering + Reset Filter → Task 2 & Task 6
  - Rute `/quiz` alur Level 3 (blinded D1-D3, latency, KPI/CBQ, confidence) + Level 4 (live iframe + bottom dock + stopwatch + A1/A2/B1/B2 + B2 pre-filter DKI3) + SUS 10 item + Consent PDF → Task 2, 3, 5
  - Rute `/hasil` auth password aman (constant-time + HMAC HttpOnly cookie) + Fleiss' Kappa ($\kappa_{Internal}, \kappa_{Publik}, \kappa_{Total}$) + komparasi persona + diagnosis + ekspor CSV Excel-ready → Task 1, 4, 6
  - Proxy Google Apps Script + panduan setup `Code.gs` & Vercel Env → Task 1 & Task 6
- **Type Consistency:** `QuizSubmissionPayload`, `Level3ItemResult`, `Level4TaskResult` didefinisikan di `quizConfig.ts` dan dikonsumsi identik di `usabilityMetrics.ts`, `QuizPage.tsx`, `HasilPage.tsx`, dan `api/submit.ts`.
- **Review Focus:** Semua 5 skenario tepi di Review Focus memiliki test pada Task 1, Task 2, Task 3, dan Task 4.
