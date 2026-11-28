# Design Document: Usability Testing Suite (Munzner Level 3 & 4) untuk Dashboard ISPU DKI Jakarta

**Tanggal:** 2026-11-28  
**Repositori:** `dashboard-ispu-dki-jakarta` (`React 19`, `TypeScript`, `Vite 6`, `Tailwind CSS v4`, `Leaflet`)  
**Referensi Protokol:** `Lembar_Tugas_Praktikum_Pengujian_Level_3_dan_4-v2 (1).md`  
**Referensi Alur Pengujian:** `https://dashboard-prevelensi-stunting-jawa.vercel.app/uji`  

---

## 1. Tujuan & Latar Belakang

Menambahkan sistem *usability testing* terpadu berbasis **Munzner Nested Model (Validasi Level 3 & Level 4)** dan **ISO 9241-11** ke dalam Dashboard ISPU DKI Jakarta (2024–2025), dengan tampilan yang sepenuhnya selaras dengan **Aqua Bento Design System**, tanpa mengganggu tampilan dashboard publik pada halaman utama (`/`).

### Goals
1. **Rute `/` (Halaman Utama):** Menampilkan Dashboard ISPU DKI Jakarta murni tanpa elemen kuis, dengan tambahan fitur *cross-filtering* antar-panel dan tombol *Reset Filter* agar tugas eksplorasi interaktif Level 4 berjalan autentik.
2. **Rute `/quiz` (Usability Testing):** Menjalankan alur uji coba lengkap (Welcome → Profil & Persona A/B → Persetujuan Sukarela → Level 3 *Visual Reverse-Mapping* 3 diagram *blinded* → Level 4 *Task-Based Usability Testing* dengan dashboard interaktif di atas dan kuis/*dock* kontrol di bawah → Kuesioner SUS 10 item → Catatan & Ringkasan Hasil).
3. **Rute `/hasil` (Developer Analytics):** Halaman khusus developer yang dilindungi password aman (*server-side verification* + *HttpOnly signed cookie*), menampilkan seluruh log responden, kalkulasi otomatis seluruh metrik wajib Level 3 & Level 4 (termasuk matriks & rumus **Fleiss' Kappa $\kappa$**, *E2E Accuracy*, *Decode Latency*, *Task Completion Rate*, *Time-on-Task*, *Error Rate*, dan *SUS Score*), tabel komparasi antar-persona, diagnosis perbaikan, serta ekspor CSV siap olah di Excel.
4. **Penyimpanan Persisten Spreadsheet:** Hasil `/quiz` dikirim melalui *Vercel Serverless API* (`/api/submit`) ke **Google Apps Script + Google Sheets**, dan dibaca kembali oleh `/hasil` melalui `/api/results`.
5. **Panduan Setup Developer:** Menyediakan kode `Code.gs` siap tempel dan instruksi konfigurasi Google Apps Script serta Environment Variables di Vercel.

### Non-Goals
- Tidak mengubah skema warna, font (`Poppins` / `DM Sans`), atau dataset (`data_bersih.csv` & `jakarta_kecamatan.json`) yang sudah ada pada dashboard utama.
- Tidak menyediakan manajemen akun/registrasi responden di `/quiz` (cukup identitas sesi & kode responden otomatis).
- Tidak membangun backend database SQL/NoSQL terpisah di luar Google Sheets + Apps Script.

### Anti-Goals
- Menyimpan *password* admin atau secret Google Apps Script di kode *client-side* (`src/`).
- Menampilkan judul, label KPI, atau petunjuk jawaban pada stimulus diagram Level 3 (*blinded testing*).
- Menghitung waktu *loading* peta/iframe sebagai bagian dari *Decode Latency* atau *Time-on-Task*.
- Mengubah layout `/` dengan banner atau tombol promosi kuis.

---

## 2. Pendekatan yang Dipertimbangkan (Approaches)

1. **Opsi 1 — Google Apps Script + Google Sheets + Vercel Serverless Proxy (Dipilih)**
   - *Cara kerja:* `/quiz` mengirim payload JSON ke `/api/submit` (Vercel Serverless), yang meneruskannya ke Google Apps Script Web App (`APPS_SCRIPT_URL` + `APPS_SCRIPT_SECRET`). Halaman `/hasil` login via `/api/auth` (`ADMIN_PASSWORD` + `HttpOnly` HMAC cookie) dan membaca data agregat via `/api/results`.
   - *Trade-off:* Gratis 100%, data langsung masuk ke Google Spreadsheet untuk keperluan lampiran laporan praktikum sekaligus tampil di `/hasil` tanpa layanan database eksternal; membutuhkan satu kali langkah setup Web App Apps Script dan mengisi 4 Environment Variables di Vercel.
2. **Opsi 2 — Upstash Redis / Vercel Blob + Ekspor CSV di `/hasil`**
   - *Trade-off:* Setup langsung di Vercel Storage, namun tidak otomatis masuk ke Google Sheets secara *real-time* (harus unduh CSV manual dari `/hasil`).
3. **Opsi 3 — Static SPA Murni (`localStorage` + Unduh JSON)**
   - *Trade-off:* Tanpa konfigurasi server, namun `/hasil` tidak bisa mengumpulkan data dari 20 responden yang mengerjakan di perangkat berbeda.

---

## 3. Arsitektur Routing, Deployment & Keamanan

### 3.1 Routing & Konfigurasi Vite / Vercel
- **`vite.config.ts`:** Ubah `base: './'` menjadi `base: '/'` agar seluruh rute nested (`/quiz`, `/hasil`, aset CSS/JS, dan JSON) ter-resolve konsisten di dev server maupun produksi Vercel.
- **`vercel.json`:**
  - Rewrite semua rute non-API & non-file statis ke `/index.html`:
    ```json
    {
      "rewrites": [
        { "source": "/api/(.*)", "destination": "/api/$1" },
        { "source": "/((?!assets/|jakarta_kecamatan\\.geojson|.*\\..*).*)", "destination": "/index.html" }
      ]
    }
    ```
- **Client Routing di `src/App.tsx`:** Menggunakan `window.location.pathname` (tanpa menambah dependency router eksternal):
  - `/quiz` → `<QuizPage />`
  - `/hasil` → `<HasilPage />`
  - `/` (dan fallback lainnya) → `<BentoDashboardPage />`
- **Deteksi Mode Uji (`/?uji=<taskId>`):** Ketika `<BentoDashboardPage />` dimuat di dalam `<iframe>` dari `/quiz` dengan parameter query `?uji=A1` (atau `A2`, `B1`, `B2`), dashboard berjalan penuh secara interaktif (termasuk header pencarian, scorecard, peta, bar, YoY, dan hexa-metric) dan mengekspor atribut DOM terstruktur (`data-active-station`, `data-active-trend-tab`, `data-reset-count`) serta elemen interaktif ber-atribut jelas agar *iframe tracker* pada `/quiz` bisa mencatat klik, *dead clicks*, perubahan tab/pencarian, status *cross-filter*, dan *reset filter*.
- **Keamanan Pengiriman & Akses `/hasil`:**
  - *Environment Variables di Vercel:*
    1. `APPS_SCRIPT_URL`: URL Web App deployment Google Apps Script (`https://script.google.com/macros/s/.../exec`).
    2. `APPS_SCRIPT_SECRET`: Token rahasia bersama antara Vercel API & `Code.gs` agar endpoint Google Apps Script tidak bisa di-GET/POST sembarang pihak tanpa secret.
    3. `ADMIN_PASSWORD`: Password rahasia developer untuk login `/hasil`.
    4. `AUTH_SECRET`: Kunci acak panjang (min. 32 karakter) untuk menandatangani token sesi HMAC-SHA256.
  - *Endpoints Vercel Serverless (`api/`):*
    - `POST /api/submit`: Validasi payload dasar (ukuran, `version`, `id`, `profile`, `l3`, `l4`, `sus`), tambahkan `APPS_SCRIPT_SECRET`, kirim ke `APPS_SCRIPT_URL`.
    - `POST /api/auth`: Verifikasi `password` terhadap `process.env.ADMIN_PASSWORD` menggunakan perbandingan *constant-time* (hash SHA-256 kedua sisi lalu `crypto.timingSafeEqual`). Jika cocok, set cookie `ispu_hasil_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` saat HTTPS/production, masa berlaku 24 jam) berisi `exp.signature` berbasis HMAC-SHA256 (`AUTH_SECRET`).
    - `GET /api/auth`: Mengembalikan `{ authenticated: boolean }` dari validasi cookie sesi.
    - `POST /api/logout`: Menghapus cookie `ispu_hasil_session`.
    - `GET /api/results`: Wajib validasi cookie sesi terlebih dahulu (`401` jika tidak valid). Memanggil `APPS_SCRIPT_URL?action=list&secret=...` dan mengembalikan `{ ok: true, results: [...] }`.
  - *Fallback lokal (development tanpa env var):* Jika `APPS_SCRIPT_URL` belum diisi, `/api/submit` mengembalikan status `not_configured` dengan instruksi jelas, dan `/quiz` tetap menyimpan hasil ke `localStorage` + menyediakan tombol Unduh JSON, Salin Ringkasan, serta Cetak Pernyataan PDF sehingga alur uji tidak macet.

---

## 4. Pembaruan Interaksi Dashboard Utama (`/` & `/?uji=...`)

Agar skenario tugas Level 4 (ISO 9241-11 *Cross-Filtering* & *Reset Filter*) berjalan nyata sesuai protokol praktikum, dashboard utama memperoleh peningkatan interaksi ringan yang tetap menjaga gaya Aqua Bento:

1. **Cross-Filtering Terpadu (`selectedStationFilter: StationData | null`):**
   - Menambahkan fungsi helper di `src/utils/dataParser.ts`:
     - `getMonthlyTrendsForStation(stationName?: string | null): MonthlyTrend[]`
     - `getDailyPeakSeriesForStation(stationName?: string | null): DailyPeakPoint[]`
     - `getTopAnomaliesForStation(stationName?: string | null): DailyPeakPoint[]`
     - `getYoYBreakdownForStation(stationName?: string | null): Record<number, YoYCategoryStat>`
     - `getSubIndicesForStation(stationName?: string | null): SubIndexInfo[]`
   - Saat user mengklik poligon kecamatan / pin SPKU di `SpatialMap` atau batang stasiun di `RankingBar`:
     - State `selectedStationFilter` langsung aktif untuk stasiun tersebut (`TrendChart`, `ComparisonStack`, dan `HexaMetricGridPanel` otomatis memfilter ke data stasiun terpilih; bar stasiun aktif pada `RankingBar` mendapat highlight visual).
     - Sebuah **Filter Active Bar** bergaya Aqua Bento muncul tepat di atas Zona 2, menampilkan nama stasiun/kecamatan terpilih, ringkasan rata-rata ISPU, tombol **"Detail & Peta Fokus"** (untuk membuka modal `EnlargedSpatialMap` jika ingin memperbesar peta), dan tombol **`Reset Filter`** (`id="reset-filter-btn"`).
     - Alasan desain: modal detail tidak langsung menutupi `TrendChart` saat user klik peta, sehingga responden bisa langsung melihat efek *cross-filter* pada `TrendChart` di sebelah kiri peta sesuai instruksi Task A1 dan B1.
   - Saat user memilih hasil dari `SearchBarWidget`, `selectedStationFilter` juga aktif (memfilter seluruh grafik + memfokuskan/highlight peta), dan user dapat mengklik `Reset Filter` atau `×` di Search Bar untuk mereset.
   - Pada `SpatialMap`, hover tooltip & pin tetap berfungsi normal, dan klik poligon menandai highlight seleksi pada peta kecil juga.
   - Pada dashboard utama `/`, jika tidak ada filter aktif (`selectedStationFilter === null`), tampilan 100% identik dengan tampilan saat ini.

---

## 5. Rancangan Lengkap `/quiz` (Usability Testing Level 3 & Level 4)

### 5.1 Sistem Visual & Layout
- Mengadopsi layout ergonomic dari referensi `/uji`:
  - **Sidebar kiri (`rail`):** Judul *"Uji Dashboard ISPU DKI"*, 5 langkah progres (*Profil*, *Persetujuan*, *Tebak Diagram*, *Misi Dashboard*, *Kesan*), progress bar, serta badge kode responden aktif (`A-XXXX` / `B-XXXX`).
  - **Kanvas utama (`stage`):** Kartu Aqua Bento (`bg-white rounded-[24px] border border-[#CDEAEF] shadow-sm`) di atas latar `.aqua-bento-bg`, tombol primer gradasi teal/biru `#0284C7` & aksen kuning `#FFC23D`, font `Poppins` & `DM Sans`, dan teks `#0D3843` / `#4E7682`.
  - **Mode Layar Lebar:** Peringatan jika `window.innerWidth < 1100` (disarankan laptop/desktop zoom 100%).
  - **URL Parameter Opsional:** Mendukung `?persona=A` atau `?persona=B` (mengunci pilihan persona sesuai arahan penguji) dan `?mode=mandiri` vs default `Tatap muka 1-on-1`.

### 5.2 Alur 6 Tahap `/quiz`

#### Tahap 0 — Welcome
- Penjelasan singkat ("Yang diuji adalah **dashboard**, bukan Anda"), daftar 3 bagian uji + estimasi durasi (±3 mnt, ±5 mnt, ±2 mnt), aturan pengerjaan, dan tombol **Mulai Uji**.

#### Tahap 1 — Profil Responden
- Input **Nama lengkap** (tidak dipublikasikan dalam laporan, hanya untuk rekap & surat persetujuan), **Usia** (`< 20`, `20–29`, `30–39`, `40–49`, `≥ 50`), **Persona** (2 kartu pilihan:
  - **Persona A — Operator Internal:** Staf teknis/analis DLH DKI Jakarta untuk pemantauan harian dan pengambilan keputusan mitigasi taktis.
  - **Persona B — Warga Publik:** Masyarakat umum DKI Jakarta yang mengakses dashboard untuk transparansi informasi dan kondisi udara sekitar tempat tinggal),
  serta **Skala Literasi Grafik/Dashboard (1–5)** (*Hampir tidak pernah* s.d. *Hampir setiap hari*).

#### Tahap 2 — Persetujuan Sukarela (Consent)
- 4 butir pernyataan kesediaan sukarela (tanpa paksaan, berhenti kapan saja, izin rekam waktu/klik/jawaban untuk praktikum, anonimitas kode responden) dengan tombol *Centang semua* dan konfirmasi lanjut.

#### Tahap 3 — Bagian 1: Level 3 Visual Reverse-Mapping Test (*Blinded Chart Masking*)
- **Intro:** Menjelaskan 3 langkah per diagram (pilih KPI → pilih CBQ → kunci jawaban & nilai keyakinan) serta pratinjau daftar pilihan KPI dan CBQ yang urutannya diacak sekali per responden (`kpiOrder`, `cbqOrder`) dan konsisten untuk ketiga diagram.
- **3 Diagram Blinded (Muncul satu per satu secara acak `order`, dengan jeda "Siap melihat diagram?" → hitung mundur 3-2-1 → tampil stimulus):**
  1. **D1 — Choropleth Map (Peta Sebaran):** Komponen SVG vektor 42 poligon kecamatan DKI Jakarta yang dirender langsung dari `jakarta_kecamatan.json` memakai skala kepekatan `getChoroplethColor` (tanpa judul, tanpa label kecamatan/stasiun, tanpa legenda, `pointer-events-none`).  
     *Kunci Jawaban:* `KPI-1` + `CBQ-1`.
  2. **D2 — Line Trend Chart (Grafik Tren):** Komponen SVG kurva tren bulanan ISPU (23 periode) dalam mode *blinded* (tanpa judul, subjudul, legenda, badge, atau label ambang batas/tooltip).  
     *Kunci Jawaban:* `KPI-2` + `CBQ-2`.
  3. **D3 — Horizontal Bar Chart (Diagram Batang):** Komponen batang horizontal 5 stasiun berurutan (sumbu X 0–100 tanpa judul, tanpa label kata "ISPU", tanpa subjudul/keterangan "Paling Bersih/Beban Tertinggi", menampilkan label anonim `Wilayah A`..`Wilayah E` atau kode netral + panjang batang + angka indeks polos agar encoding panjang batang tetap terbaca tanpa membocorkan makna KPI dari teks judul).  
     *Kunci Jawaban:* `KPI-3` + `CBQ-3`.
- **Opsi Kategorikal Domain ISPU DKI Jakarta:**
  - **KPI (Informasi yang Ditampilkan):**
    - `KPI-1` (**Sebaran Beban Wilayah**): Tingkat rata-rata indeks pencemaran udara di tiap wilayah/kecamatan, dibedakan melalui kepekatan gradasi warna.
    - `KPI-2` (**Dinamika Tren Periode**): Naik-turunnya rata-rata indeks pencemaran udara dari bulan ke bulan selama periode pengamatan.
    - `KPI-3` (**Peringkat Beban Antar-Titik**): Perbandingan peringkat dan selisih rata-rata beban indeks antar 5 titik stasiun pemantau berdasarkan panjang batang dari nol.
  - **CBQ (Pertanyaan Bisnis yang Dijawab):**
    - `CBQ-1` (**Wilayah Risiko Tertinggi**): Wilayah mana di DKI Jakarta yang beban pencemarannya paling tinggi dan perlu diprioritaskan untuk mitigasi?
    - `CBQ-2` (**Laju Perubahan Tren Bulanan**): Bagaimana perubahan kondisi udara antar bulan dan kapan periode puncaknya terjadi?
    - `CBQ-3` (**Peringkat Prioritas Titik Pantau**): Titik stasiun mana yang udaranya paling bersih dan mana yang paling terbebani?
- **Pertanyaan Uji per Persona:**
  - D1 Persona A: *"Berdasarkan pola gradasi warna spasial pada peta ini, indikator pemantauan operasional dan keputusan prioritas mitigasi wilayah apa yang sedang ditunjukkan?"*
  - D1 Persona B: *"Melihat perbedaan kepekatan warna antarwilayah pada peta ini, informasi kondisi lingkungan kota apa yang paling tepat digambarkan?"*
  - D2 Persona A: *"Berdasarkan pergerakan garis deret waktu ini, evaluasi tren kinerja antarperiode apa yang harus Anda laporkan?"*
  - D2 Persona B: *"Melihat naik-turunnya garis dari bulan ke bulan pada grafik ini, perubahan kondisi udara apa yang sedang terjadi?"*
  - D3 Persona A: *"Berdasarkan perbandingan panjang batang horizontal ini, prioritas pengawasan antar titik pemantau mana yang sedang dianalisis?"*
  - D3 Persona B: *"Melihat urutan panjang batang dari atas ke bawah ini, perbandingan kondisi apa yang sedang ditampilkan?"*
- **Timer & Confidence:** `Decode Latency` diukur dengan `performance.now()` sejak stimulus tampil (`requestAnimationFrame` setelah mount komponen) sampai tombol **Kunci jawaban** ditekan. Setelah terkunci, responden memilih **Confidence Score (1–5)** (*Menebak* s.d. *Sangat yakin*). Sistem menghitung `kpiOk`, `cbqOk`, `e2e = kpiOk && cbqOk`, dan `lucky = e2e && confidence <= 2`.

#### Tahap 4 — Bagian 2: Level 4 Task-Based Usability Testing
- **Mekanisme Layar Uji:**
  - Layar pre-misi (`mission-intro`) menampilkan skenario tugas + tombol **Mulai Misi**.
  - Saat mulai, `<iframe>` memuat `/?uji=<taskId>` di bagian atas/utama viewport, sementara **Quiz Dock Aqua Bento** menempel di bagian bawah (`dock`) dengan: badge ID misi (`A1`/`A2`/`B1`/`B2`), teks skenario (dapat di-expand/collapse), **Stopwatch real-time (`0,0 s`)** yang baru mulai berjalan setelah elemen peta & chart di iframe selesai dirender, dan tombol **`Jawab`**.
  - Mengklik **`Jawab`** membuka **Laci Jawaban (`sheet`)** tepat di atas dock dengan input pilihan/angka sesuai tugas, tombol **`Saya menyerah`**, dan tombol **`Kirim jawaban`**. Jika jawaban belum tepat, pesan koreksi muncul dan `wrongSubmits` bertambah, dan stopwatch tetap berjalan agar responden dapat menutup laci dan memeriksa ulang dashboard (atau menyerah).
- **Skenario & Kunci Jawaban Eksak (`data_bersih.csv`):**
  - **Persona A (Operator Internal):**
    - **Task A1 (`Identifikasi Anomali Spasial-Temporal`):**
      - *Skenario:* "Temukan wilayah/stasiun SPKU dengan rata-rata beban ISPU tertinggi (warna paling pekat) pada Peta Koroplet. Klik wilayah tersebut di peta untuk memicu filter otomatis (*cross-filter*) ke Grafik Tren, lalu identifikasi pada bulan apa terjadi lonjakan rata-rata tertinggi di wilayah tersebut serta berapa nilai rata-rata ISPU pada bulan puncak itu."
      - *Target Cross-Filter Terpantau (Keputusan Desain):* `selectedStationFilter === 'DKI5'` (sticky: tercatat `crossfilter: true` bila pernah diaktifkan selama misi, namun tidak memblokir tombol *Kirim jawaban* karena nilai rata-rata puncak `101.4` ISPU pada `DKI5`—berbeda dengan rata-rata kota `94.8`—secara alami mengharuskan responden mengaktifkan *cross-filter* terlebih dahulu agar bisa membaca angka yang benar).
      - *Isian & Kunci:*
        1. `stasiun` (select 5 stasiun): **`DKI5 (Kebon Jeruk)`**
        2. `bulan_puncak` (select bulan 2024–2025): **`Juni 2025`**
        3. `nilai_puncak` (number input, unit ISPU): **`101.4`** (menerima `101.3`–`101.5` via toleransi `±0.15`; rata-rata Juni 2025 khusus `DKI5` adalah `101.37`)
    - **Task A2 (`Perbandingan Peringkat & Parameter Kritis`):**
      - *Skenario:* "Pada Diagram Batang Peringkat 5 SPKU, identifikasi dua stasiun dengan rata-rata ISPU tertinggi, lalu periksa panel Rincian 6 Parameter Pencemar Ambien untuk menemukan satu-satunya parameter yang berstatus 'Melebihi Batas' beserta nilai rata-ratanya (dalam kondisi seluruh DKI)."
      - *Isian & Kunci:*
        1. `dua_tertinggi` (select pasangan stasiun): **`DKI5 (Kebon Jeruk) & DKI2 (Kelapa Gading)`**
        2. `polutan_lebih` (select 6 parameter): **`PM2.5`**
        3. `nilai_mean` (number input, unit ISPU): **`71.4`** (toleransi `±0.15`)
  - **Persona B (Warga Publik):**
    - **Task B1 (`Pencarian Kondisi Wilayah Tempat Tinggal`):**
      - *Skenario:* "Bayangkan Anda tinggal di Kecamatan Jagakarsa. Cari 'Jagakarsa' pada kolom pencarian atas atau klik wilayahnya pada Peta Koroplet untuk memfilter Grafik Tren. Periksa tren 3 bulan terakhir (Sep → Nov 2025): apakah kondisi udara di wilayah tersebut membaik (ISPU turun) atau memburuk (ISPU naik), serta berapa rata-rata ISPU stasiun wilayah tersebut?"
      - *Target Cross-Filter Terpantau (Keputusan Desain):* `selectedStationFilter === 'DKI3'` (sticky passive telemetry `crossfilter: true/false` seperti referensi `/uji`; tidak memblokir kirim agar tetap mengukur kelancaran perilaku alami responden).
      - *Isian & Kunci:*
        1. `kondisi_3bulan` (select): **`Membaik (nilai ISPU turun)`** (`83.9 → 76.9 → 57.3`)
        2. `mean_stasiun` (number input, unit ISPU): **`72.5`** (menerima `72.4`–`72.55` via toleransi `±0.15`, mencakup nilai tampilan `72.5` dan data presisi `72.45`)
    - **Task B2 (`Transparansi Wilayah Terbersih & Reset Filter`):**
      - *Inisialisasi State (Keputusan Desain):* Saat `iframe` dimuat dengan `/?uji=B2`, dashboard otomatis memulai dalam kondisi **terfilter ke `DKI3 (Jagakarsa)`** (melanjutkan konteks filter dari Task B1) sehingga `Filter Active Bar` dan tombol **`Reset Filter`** langsung terlihat sejak awal misi.
      - *Skenario:* "Dashboard saat ini masih menampilkan filter dari wilayah sebelumnya (`DKI3 Jagakarsa`). Gunakan Diagram Batang Peringkat 5 SPKU untuk menemukan stasiun dengan kualitas udara paling bersih (rata-rata ISPU terendah) dan stasiun dengan beban tertinggi, lalu tekan tombol 'Reset Filter' untuk mengembalikan tampilan dashboard ke seluruh DKI Jakarta."
      - *Validasi Interaksi (Keputusan Desain):* Pada `Kirim jawaban` Task B2, sistem memeriksa jawaban formulir **dan** memastikan filter benar-benar sudah di-reset (`data-active-station=""` dan `data-reset-count > 0`); jika user lupa menekan *Reset Filter*, muncul pesan koreksi *"Jangan lupa tekan tombol 'Reset Filter' pada dashboard terlebih dahulu"* (menambah `wrongSubmits`, tanpa menghentikan stopwatch).
      - *Isian & Kunci:*
        1. `stasiun_bersih` (select 5 stasiun): **`DKI4 (Lubang Buaya)`** (`70.8`)
        2. `stasiun_tertinggi` (select 5 stasiun): **`DKI5 (Kebon Jeruk)`** (`76.6`)
- **Log Telemetri Otomatis per Misi:** `task`, `order`, `success`, `gaveUp`, `time` (detik), `wrongSubmits`, `clicks`, `deadClicks`, `filterChanges`, `crossfilter` (boolean/null), `resetUsed` (boolean), `answers`, dan `log` ringkas interaksi DOM.

#### Tahap 5 — Bagian 3: System Usability Scale (SUS)
- 10 pernyataan standar SUS berbahasa Indonesia (disesuaikan konteks dashboard ISPU DKI Jakarta), skala Likert 1 (*Sangat tidak setuju*) – 5 (*Sangat setuju*), mendukung navigasi angka keyboard `1–5`.
- Konversi skor standar: item ganjil `(nilai - 1)`, item genap `(5 - nilai)`, total dikali `2.5` (rentang `0–100`), plus klasifikasi Grade (`≥80.3 A`, `≥74 B`, `≥68 C`, `≥51 D`, `<51 F`).

#### Tahap 6 — Catatan Akhir & Layar Selesai
- Kolom komentar opsional (*Bagian mana yang paling membingungkan & saran perbaikan*, maks. 300 karakter).
- Pengiriman payload ke `POST /api/submit` dengan indikator status (*Mengirim…* / *Terkirim* / *Gagal*).
- Ringkasan personal: skor Tebak Diagram (`x/3` + rata-rata latency), Misi Selesai (`x/2` + rata-rata waktu), dan Skor SUS + Grade.
- Tombol **Cetak / Simpan Pernyataan Kesediaan (PDF)**, **Unduh Data (.json)**, **Salin Ringkasan**, dan **Responden Berikutnya**.

---

## 6. Rancangan Lengkap `/hasil` (Developer Analytics Dashboard)

1. **Gerbang Autentikasi Aman:**
   - Saat mengakses `/hasil`, halaman memanggil `GET /api/auth`. Jika belum terautentikasi, tampil kartu login password bergaya Aqua Bento.
   - Setelah login sukses (`POST /api/auth`), tombol *Logout* dan *Refresh Data* tersedia di header.
2. **Komputasi Metrik Wajib (`src/utils/usabilityMetrics.ts`):**
   - **Ringkasan Eksekutif Uji & Definisi Rumus (Keputusan Desain):**
     - Total Responden (`N`, `n_A`, `n_B`)
     - *E2E Chain Accuracy* (`%` item dengan `e2e === true`, target `≥ 85%`)
     - *Decode Latency* (`Mean ± SD` detik dari seluruh percobaan L3, target `≤ 10 dtk`)
     - *Task Completion Rate* (`%` misi dengan `success === true && !gaveUp`, target `≥ 90%`)
     - *Mean Time-on-Task* (utama: rata-rata `time` detik pada misi `success === true` untuk membandingkan terhadap target `≤ 30 dtk`, sekaligus menampilkan rata-rata seluruh percobaan termasuk `gaveUp` sebagai informasi tambahan)
     - *Mean Error Rate* (didefinisikan eksplisit sebagai rata-rata `wrongSubmits + deadClicks` per misi, dan dipecah terpisah menjadi `Mean Wrong Submits` serta `Mean Dead Clicks` di tabel rincian & CSV)
     - *Mean SUS Score* (target `≥ 75`, Grade B/Good)
   - **Perhitungan Matriks & Fleiss' Kappa ($\kappa$) Otomatis:**
     - Menghitung distribusi frekuensi kategorikal `CBQ-1`, `CBQ-2`, `CBQ-3` per diagram (`D1`, `D2`, `D3`) berdasarkan kelompok: **Operator Internal ($\kappa_{Internal}$)**, **Warga Publik ($\kappa_{Publik}$)**, dan **Total ($\kappa_{Total}$)** menggunakan rumus standar Fleiss' Kappa:
       - $P_i = \frac{1}{n(n-1)} \sum_{j=1}^{k} n_{ij}(n_{ij} - 1)$
       - $\bar{P} = \frac{1}{N_{items}} \sum_{i=1}^{N_{items}} P_i$
       - $\bar{P}_e = \sum_{j=1}^{k} p_j^2$, dengan $p_j = \frac{1}{N_{items} \cdot n} \sum_{i=1}^{N_{items}} n_{ij}$
       - $\kappa = \frac{\bar{P} - \bar{P}_e}{1 - \bar{P}_e}$ (target kelulusan $\kappa \ge 0{,}75$).
     - Menampilkan tabel matriks distribusi frekuensi (D1, D2, D3 × CBQ-1, CBQ-2, CBQ-3), nilai $P_i$, *Majority Vote (Modus)* & persentasenya dibandingkan Ground Truth, rata-rata *Confidence Score*, serta jumlah *Lucky Guess* (`e2e && confidence <= 2`).
   - **Tabel Komparasi Antar Persona (Persona A vs Persona B):** Membandingkan seluruh metrik Level 3 & Level 4 berdampingan untuk mendeteksi kesenjangan literasi visual.
   - **Diagnosis & Rekomendasi Perbaikan Otomatis:** Mengidentifikasi diagram dengan akurasi/mayoritas `< 85%` atau meleset dari Ground Truth, $P_i$ terendah, rata-rata *confidence* terendah, atau *error rate* tertinggi.
   - **Daftar Responden & Detail Modal:** Filter berdasarkan persona (`Semua` / `Persona A` / `Persona B`), pencarian nama/kode, serta laci/modal rincian log per responden (jawaban L3, waktu & klik log L4, skor SUS per item, komentar).
   - **Ekspor Laporan Siap Pakai (CSV Multi-Bagian / Spreadsheet-Ready):**
     - Menyediakan tombol **Unduh CSV Rekap Lengkap (Excel-Ready)** ber-BOM UTF-8 yang menghasilkan tabel log mentah responden + matriks Fleiss' Kappa + rekap komparasi Persona A vs B + skor SUS, siap dibuka langsung di Microsoft Excel atau Google Sheets.

---

## 7. Integrasi Google Apps Script (`docs/SETUP_GOOGLE_SHEETS_VERCEL.md`)

Akan dibuat file panduan lengkap berisi:
1. Skrip `Code.gs` siap tempel untuk Google Apps Script yang otomatis membuat 4 sheet terstruktur di Google Spreadsheet aktif saat pertama kali menerima data:
   - `Raw_JSON` (1 baris per responden dengan JSON utuh + ringkasan kolom utama agar `doGet` mudah mengembalikan data lengkap ke `/hasil`)
   - `Ringkasan_Responden` (ID, waktu, nama, usia, persona, literasi, mode, Acc_E2E, rata2 latency, completion rate, skor SUS, grade, komentar)
   - `Log_Level_3` (1 baris per diagram per responden: diagram, urutan, kpi, cbq, kpiOk, cbqOk, e2e, latency, confidence, lucky)
   - `Log_Level_4` (1 baris per task per responden: task, order, success, gaveUp, time, wrongSubmits, clicks, deadClicks, filterChanges, crossfilter, resetUsed, answers)
2. Instruksi langkah demi langkah: buat Google Sheet → *Extensions > Apps Script* → tempel `Code.gs` + atur `SECRET` → *Deploy > New deployment > Web app* (Execute as: *Me*, Who has access: *Anyone*) → salin Web App URL.
3. Instruksi konfigurasi **Vercel Environment Variables** (`APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, `ADMIN_PASSWORD`, `AUTH_SECRET`) dan *redeploy*.

---

## 8. Hal yang Diserahkan ke Implementer / Rencana Kerja

- Pembuatan helper komputasi per-stasiun di `src/utils/dataParser.ts` dan unit perhitungan metrik (`usabilityMetrics.ts`) beserta unit test verifikasi rumus SUS, toleransi jawaban, dan Fleiss' Kappa.
- Struktur komponen modular di `src/components/quiz/` dan `src/components/hasil/` agar tidak menumpuk dalam satu file raksasa.
- Serverless API di `api/submit.ts`, `api/auth.ts`, `api/results.ts`, `api/logout.ts` dengan penanganan error & validasi tipe yang rapi.
