# Panduan Setup Google Sheets + Vercel untuk `/quiz` & `/hasil`

Panduan ini menjelaskan langkah menyambungkan formulir uji coba `/quiz` ke Google Spreadsheet dan mengaktifkan autentikasi berpassword untuk halaman `/hasil`.

---

## Bagian 1 — Membuat Google Spreadsheet & Apps Script

1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru (misal beri nama: `Hasil Usability Testing ISPU DKI Jakarta`).
2. Di menu atas spreadsheet, klik **Extensions (Ekstensi) → Apps Script**.
3. Hapus seluruh isi editor default (`Code.gs`), lalu **salin dan tempel seluruh kode berikut**:

```javascript
// Ganti nilai SHARED_SECRET dengan string acak buatan Anda sendiri (harus sama dengan APPS_SCRIPT_SECRET di Vercel)
const SHARED_SECRET = 'GANTI_DENGAN_SECRET_ACAK_YANG_AMAN';

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    }
  }
  return sheet;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    if (SHARED_SECRET && data.secret !== SHARED_SECRET) {
      return jsonOut({ ok: false, error: 'Unauthorized secret' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const cleanPayload = Object.assign({}, data);
    delete cleanPayload.secret;

    // 1. Sheet Raw_JSON (dipakai /api/results untuk memulihkan seluruh objek di /hasil)
    const rawSheet = getOrCreateSheet(ss, 'Raw_JSON', [
      'Timestamp',
      'ID',
      'Persona',
      'Nama',
      'SUS_Score',
      'JSON'
    ]);
    rawSheet.appendRow([
      new Date().toISOString(),
      cleanPayload.id || '',
      (cleanPayload.profile && cleanPayload.profile.persona) || '',
      (cleanPayload.profile && cleanPayload.profile.name) || '',
      cleanPayload.susScore || 0,
      JSON.stringify(cleanPayload)
    ]);

    // 2. Sheet Ringkasan_Responden
    const l3 = Array.isArray(cleanPayload.l3) ? cleanPayload.l3 : [];
    const l4 = Array.isArray(cleanPayload.l4) ? cleanPayload.l4 : [];
    const e2eCount = l3.filter((x) => x.e2e).length;
    const avgLatency = l3.length
      ? l3.reduce((s, x) => s + Number(x.latency || 0), 0) / l3.length
      : 0;
    const taskSuccess = l4.filter((t) => t.success && !t.gaveUp).length;

    const sumSheet = getOrCreateSheet(ss, 'Ringkasan_Responden', [
      'Submitted_At',
      'Kode_Responden',
      'Nama',
      'Persona',
      'Usia',
      'Literasi_Grafik',
      'Mode_Sesi',
      'Durasi_Detik',
      'E2E_L3',
      'Mean_Latency_Detik',
      'Task_L4_Sukses',
      'SUS_Score',
      'Komentar'
    ]);
    sumSheet.appendRow([
      cleanPayload.submittedAt || new Date().toISOString(),
      cleanPayload.id || '',
      (cleanPayload.profile && cleanPayload.profile.name) || '',
      (cleanPayload.profile && cleanPayload.profile.persona) || '',
      (cleanPayload.profile && cleanPayload.profile.age) || '',
      (cleanPayload.profile && cleanPayload.profile.literacy) || '',
      (cleanPayload.profile && cleanPayload.profile.mode) || '',
      cleanPayload.durationSec || 0,
      e2eCount + '/' + l3.length,
      Number(avgLatency.toFixed(2)),
      taskSuccess + '/' + l4.length,
      cleanPayload.susScore || 0,
      cleanPayload.comment || ''
    ]);

    // 3. Sheet Log_Level_3
    const l3Sheet = getOrCreateSheet(ss, 'Log_Level_3', [
      'Kode_Responden',
      'Persona',
      'Diagram',
      'Urutan',
      'KPI',
      'CBQ',
      'KPI_Benar',
      'CBQ_Benar',
      'E2E_Benar',
      'Decode_Latency_Detik',
      'Confidence',
      'Lucky_Guess'
    ]);
    l3.forEach((item) => {
      l3Sheet.appendRow([
        cleanPayload.id || '',
        (cleanPayload.profile && cleanPayload.profile.persona) || '',
        item.diagram,
        item.order,
        item.kpi,
        item.cbq,
        item.kpiOk ? 1 : 0,
        item.cbqOk ? 1 : 0,
        item.e2e ? 1 : 0,
        Number(Number(item.latency || 0).toFixed(2)),
        item.confidence,
        item.lucky ? 1 : 0
      ]);
    });

    // 4. Sheet Log_Level_4
    const l4Sheet = getOrCreateSheet(ss, 'Log_Level_4', [
      'Kode_Responden',
      'Persona',
      'Task',
      'Urutan',
      'Sukses',
      'Menyerah',
      'Time_On_Task_Detik',
      'Wrong_Submits',
      'Total_Klik',
      'Dead_Clicks',
      'Filter_Changes',
      'Crossfilter',
      'Reset_Filter',
      'Jawaban_JSON',
      'Log_Klik'
    ]);
    l4.forEach((t) => {
      l4Sheet.appendRow([
        cleanPayload.id || '',
        (cleanPayload.profile && cleanPayload.profile.persona) || '',
        t.task,
        t.order,
        t.success ? 1 : 0,
        t.gaveUp ? 1 : 0,
        Number(Number(t.time || 0).toFixed(2)),
        t.wrongSubmits || 0,
        t.clicks || 0,
        t.deadClicks || 0,
        t.filterChanges || 0,
        t.crossfilter === null ? '-' : t.crossfilter ? 1 : 0,
        t.resetUsed ? 1 : 0,
        JSON.stringify(t.answers || {}),
        t.log || ''
      ]);
    });

    return jsonOut({ ok: true, id: cleanPayload.id });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  try {
    const secret = (e && e.parameter && e.parameter.secret) || '';
    if (SHARED_SECRET && secret !== SHARED_SECRET) {
      return jsonOut({ ok: false, error: 'Unauthorized secret' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const rawSheet = ss.getSheetByName('Raw_JSON');
    if (!rawSheet) {
      return jsonOut({ ok: true, results: [] });
    }

    const values = rawSheet.getDataRange().getValues();
    const results = [];
    for (let i = 1; i < values.length; i++) {
      const jsonCell = values[i][5];
      if (!jsonCell) continue;
      try {
        results.push(JSON.parse(String(jsonCell)));
      } catch (parseErr) {
        // skip corrupted row
      }
    }

    return jsonOut({ ok: true, results: results });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
```

4. Klik ikon **Save (Simpan)**.
5. Klik **Deploy → New deployment**:
   - Klik ikon roda gigi di samping *Select type* → pilih **Web app**.
   - *Description*: `ISPU Usability Testing API v1`.
   - *Execute as*: **Me** (*Saya*).
   - *Who has access*: **Anyone** (*Siapa saja*) — akses tetap aman karena dilindungi `SHARED_SECRET` yang hanya diketahui server Vercel.
   - Klik **Deploy**.
6. Jika muncul pop-up **Authorize access**, pilih akun Google Anda → klik **Advanced** → **Go to ... (unsafe)** → **Allow**.
7. Salin **Web app URL** yang berakhiran `/exec`.

> **Catatan:** Setiap kali Anda mengubah kode di `Code.gs`, Anda wajib klik **Deploy → Manage deployments → ikon pensil (Edit) → Version: New version → Deploy** agar perubahan berlaku.

---

## Bagian 2 — Mengatur Environment Variables di Vercel

1. Masuk ke dashboard project Anda di [Vercel](https://vercel.com).
2. Buka **Settings → Environment Variables**.
3. Tambahkan **4 variabel** berikut (centang *Production*, *Preview*, *Development*):

| Name | Contoh / Isi | Fungsi |
|---|---|---|
| `APPS_SCRIPT_URL` | `https://script.google.com/macros/s/AKfycb.../exec` | Endpoint Web App Google Apps Script dari Bagian 1 |
| `APPS_SCRIPT_SECRET` | Nilai yang sama persis dengan `SHARED_SECRET` di `Code.gs` | Mencegah orang luar mengirim/membaca sheet tanpa melewati API Vercel |
| `ADMIN_PASSWORD` | Password kuat buatan Anda sendiri | Password login untuk membuka halaman `/hasil` |
| `AUTH_SECRET` | String acak minimal 32 karakter | Kunci penandatanganan *HttpOnly cookie* sesi developer |

4. Setelah menyimpan semua variabel, buka tab **Deployments** → klik menu `•••` pada deployment terbaru → pilih **Redeploy** agar Vercel memuat Environment Variables baru.

---

## Bagian 3 — Ringkasan Endpoint Aplikasi

- **`/`**: Dashboard ISPU DKI Jakarta murni (tanpa kuis).
- **`/quiz`**: Halaman pengujian Level 3, Level 4, dan SUS.
  - Opsional URL parameter: `/quiz?persona=A` atau `/quiz?persona=B` untuk mengunci peran sesuai arahan penguji, serta `&mode=mandiri` untuk responden daring.
- **`/hasil`**: Dashboard analitik developer berpassword (Fleiss' Kappa $\kappa_{Internal}, \kappa_{Publik}, \kappa_{Total}$, Akurasi E2E, Latency, SUS, Diagnosis Perbaikan, dan Unduh CSV Siap Excel).
