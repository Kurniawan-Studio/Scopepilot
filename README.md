# ScopePilot

Platform manajemen kesepakatan dan revisi proyek untuk freelancer. ScopePilot membantu mendokumentasikan scope, mengelola versi kesepakatan, melacak revisi, dan mengubah permintaan di luar scope menjadi change request berbayar — tanpa percakapan yang berulang di chat.

> Dibangun dengan Next.js 16 (App Router), TypeScript, Tailwind CSS, Supabase, Zod, React Hook Form, Recharts, dan Gemini API.

---

## Fitur

| Modul | Ringkasan |
| --- | --- |
| Autentikasi | Email/password, Google OAuth, reset password, rate limiting |
| Dashboard | Ringkasan proyek, revisi, pendapatan, dan aktivitas terbaru |
| Proyek | CRUD proyek, status, deadline, budget, progres, arsip |
| Scope & versi | Scope awal + versioning, persetujuan klien, perbandingan versi |
| Portal klien | Link privat per proyek untuk melihat scope & menyetujui tanpa akun |
| Revisi | Pencatatan revisi, batas kuota, lampiran, penandaan billable |
| Deteksi scope | Analisis AI (Gemini) + fallback heuristik untuk setiap permintaan |
| Change request | Usulan biaya & deadline tambahan, alur persetujuan klien |
| Keuangan | Invoice, pembayaran, outstanding, laporan pendapatan |
| Notifikasi | In-app + email (Resend), preferensi per kategori |
| Analitik | Pendapatan, jam kerja, laju revisi, kinerja klien (Recharts) |
| Dokumen & ekspor | Agreement HTML/PDF, CSV revisi/change/audit/keuangan, JSON backup |
| Asisten AI | Analisis permintaan, saran harga & hari kerja |
| Keamanan | RLS Supabase, token portal secure-hash, rate limit server SQL |
| Pengaturan | Profil, workspace, tema terang/gelap, notifikasi, hapus akun |

---

## Arsitektur singkat

- `src/app/(app)` — halaman autentikasi (dashboard, proyek, klien, analitik, notifikasi, pengaturan).
- `src/app/portal/[token]` — portal klienpublic tanpa login, diamankan dengan token random 32-byte yang disimpan sebagai hash.
- `src/app/api` — endpoint ekspor data (JSON, agreement, CSV).
- `src/lib/actions` — Server Actions untuk semua mutasi (dengan validasi Zod).
- `src/lib/data.ts` — query read-only Supabase + derivasi dashboard/analitik.
- `src/lib/ai.ts` — integrasi Gemini dengan fallback heuristik bila API key tidak ada.
- `src/lib/notify.ts` — notifikasi in-app + email transaksional via Resend.
- `supabase/schema.sql` — seluruh skema tabel, RLS policy, trigger, storage bucket, dan fungsi rate limit.

---

## Menjalankan secara lokal

### 1. Install dependensi

```bash
npm install
```

### 2. Siapkan environment

```bash
cp .env.example .env.local
```

Isi minimal (wajib):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Opsional:

```env
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.5-flash
RESEND_API_KEY=...
RESEND_FROM="ScopePilot <notifications@yourdomain.com>"
```

### 3. Jalankan skema database

1. Buka Supabase Dashboard → **SQL Editor**.
2. Salin seluruh isi `supabase/schema.sql`.
3. Jalankan (Run). SQL ini idempoten — aman dijalankan ulang.
4. Aktifkan Google provider di **Authentication → Providers** bila ingin login Google. Tambahkan `http://localhost:3000/auth/callback` pada **URL Configuration → Redirect URLs**.
5. Untuk Resend, verifikasi domain pengirim agar email tidak masuk spam.

### 4. Jalankan aplikasi

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

### 5. Muat data demo

Daftar akun, lalu buka **Pengaturan → Data & export → Muat data demo**. Ini mengisi workspace dengan klien, proyek, scope, revisi, change request, invoice, dan notifikasi contoh sehingga seluruh fitur bisa langsung dicoba.

> Tanpa `GEMINI_API_KEY`, analisis scope tetap bekerja menggunakan aturan heuristik (deteksi kata kunci, batas revisi, dan nilai proyek). Tanpa `RESEND_API_KEY`, notifikasi tetap muncul di aplikasi.

---

## Skrip

```bash
npm run dev      # development server (Turbopack)
npm run build    # production build
npm run start    # jalankan hasil build
npm run lint     # ESLint
npx tsc --noEmit # type check tanpa build
```

---

## Deploy ke Vercel

1. Import repository ke Vercel.
2. Tambahkan seluruh environment variable di atas di **Project Settings → Environment Variables**.
3. Pastikan `NEXT_PUBLIC_APP_URL` diisi dengan domain produksi (mis. `https://scopepilot.vercel.app`).
4. Tambahkan domain tersebut ke Supabase **URL Configuration** (Site URL + Redirect URLs).
5. Deploy. Skema database tetap dijalankan sekali melalui Supabase SQL Editor.

---

## Catatan keamanan

- `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server (Server Actions / Route Handlers). Jangan pernah mengisi variabel dengan prefix `NEXT_PUBLIC_`.
- Portal klien menggunakan token acak yang disimpan sebagai SHA-256 hash; token mentah hanya muncul sekali saat dibuat dan tidak bisa ditebak dari ID proyek.
- Rate limiting aktif untuk login, register, reset password, OAuth, dan aksi portal (tersimpan di tabel `rate_limit_events`).
- Semua tabel bisnis dilindungi Row Level Security (RLS) berdasarkan keanggotaan workspace.

---

## Struktur direktori (ringkas)

```
src/
├── app/
│   ├── (app)/                 # halaman latch autentikasi
│   ├── api/
│   │   ├── documents/[kind]/  # agreement, revisi, change, audit, keuangan
│   │   └── export/            # backup JSON workspace
│   ├── auth/callback/         # OAuth + email confirm handler
│   ├── login/ register/ forgot-password/ reset-password/
│   ├── portal/[token]/        # portal klien
│   └── invoices/[id]/print/   # cetak invoice
├── components/                # UI primitive + app shell + form
└── lib/
    ├── actions/               # Server Actions (mutasi)
    ├── ai.ts                  # Gemini + heuristik
    ├── auth.ts                # sesi & workspace context
    ├── data.ts                # query & derivasi data
    ├── email.ts               # Resend client
    ├── notify.ts              # notifikasi in-app + email
    ├── portal.ts              # token & signed URL
    ├── rate-limit.ts          # rate limiting
    ├── supabase/              # client browser/server/admin
    ├── types.ts               # tipe domain
    ├── utils.ts               # format & helper
    └── validation.ts          # skema Zod
supabase/
└── schema.sql                 # source of truth database
```
