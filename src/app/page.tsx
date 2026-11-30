import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Bot,
  Check,
  ChevronRight,
  CircleDollarSign,
  FileCheck2,
  FolderKanban,
  Gauge,
  Globe2,
  LockKeyhole,
  MessageSquareText,
  Sparkles,
  TriangleAlert,
  Users,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const features = [
  {
    icon: FileCheck2,
    title: "Scope agreement",
    description:
      "Catat deliverable, harga, limit revisi, dan hal yang tidak termasuk. Setiap perubahan tersimpan sebagai versi baru.",
  },
  {
    icon: Bot,
    title: "AI scope detection",
    description:
      "Setiap permintaan klien dianalisis: masuk scope, di luar scope, atau perlu klarifikasi — lengkap dengan rekomendasi.",
  },
  {
    icon: MessageSquareText,
    title: "Portal klien",
    description:
      "Klien melihat progres, mengirim revisi, dan menyetujui change request lewat link aman tanpa perlu membuat akun.",
  },
  {
    icon: CircleDollarSign,
    title: "Change request & invoice",
    description:
      "Ubah permintaan tambahan menjadi biaya dan deadline baru. Buat invoice dan lacak pembayaran dari satu tempat.",
  },
  {
    icon: Gauge,
    title: "Analitik margin",
    description:
      "Lihat pendapatan, rata-rata revisi, completion rate, dan proyek yang mendekati deadline.",
  },
  {
    icon: LockKeyhole,
    title: "Aman by default",
    description:
      "Row Level Security, token portal yang bisa dicabut, validasi server, dan audit log untuk setiap aktivitas.",
  },
];

const steps = [
  {
    number: "01",
    title: "Susun kesepakatan",
    description:
      "Buat proyek, masukkan scope, harga, deadline, dan batas revisi. Kirim link portal ke klien.",
  },
  {
    number: "02",
    title: "Kelola permintaan",
    description:
      "Revisi masuk dengan klasifikasi AI. Yang di luar scope otomatis menjadi change request.",
  },
  {
    number: "03",
    title: "Tagih tanpa debat",
    description:
      "Klien menyetujui tambahan biaya, invoice dibuat, dan riwayat pekerjaan tersimpan rapi.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#fitur" className="transition-colors hover:text-foreground">
              Fitur
            </a>
            <a href="#cara-kerja" className="transition-colors hover:text-foreground">
              Cara kerja
            </a>
            <a href="#keamanan" className="transition-colors hover:text-foreground">
              Keamanan
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Masuk</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">
                Coba gratis
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="grid-pattern absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" />
          <div className="container-page relative grid gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-24">
            <div>
              <Badge variant="outline" className="gap-2 border-pine-200 bg-pine-50/70 text-pine-700">
                <Sparkles className="size-3.5" />
                Untuk freelancer & studio kecil
              </Badge>
              <h1 className="font-display mt-5 max-w-2xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Kelola scope.
                <br />
                <span className="underline decoration-accent decoration-[3px] underline-offset-[10px]">
                  Lindungi margin.
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                ScopePilot mencatat kesepakatan, melacak revisi, dan mengubah
                permintaan di luar scope menjadi change request berbayar — sebelum
                pekerjaan itu menghabiskan waktumu.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/register">
                    Mulai gratis
                    <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/login">
                    Lihat dashboard
                    <ChevronRight />
                  </Link>
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <Check className="size-4 text-emerald-600" />
                  Tanpa kartu kredit
                </span>
                <span className="inline-flex items-center gap-2">
                  <Check className="size-4 text-emerald-600" />
                  Portal klien tanpa akun
                </span>
                <span className="inline-flex items-center gap-2">
                  <Check className="size-4 text-emerald-600" />
                  Siap deploy ke Vercel
                </span>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-3 rounded-2xl border border-pine-200/70" />
              <div className="relative rounded-xl border border-border bg-card p-4 shadow-lg shadow-pine-950/[0.06] sm:p-5">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Proyek aktif</p>
                    <p className="mt-0.5 text-sm font-semibold">Website Redesign — Nara Studio</p>
                  </div>
                  <Badge variant="success">Aktif</Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-muted/70 p-3">
                    <p className="text-[11px] text-muted-foreground">Nilai proyek</p>
                    <p className="mt-1 text-sm font-semibold">Rp 18.500.000</p>
                  </div>
                  <div className="rounded-xl bg-muted/70 p-3">
                    <p className="text-[11px] text-muted-foreground">Revisi terpakai</p>
                    <p className="mt-1 text-sm font-semibold">2 / 3</p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">72%</span>
                  </div>
                  <Progress value={72} />
                </div>

                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                      <TriangleAlert className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-semibold text-amber-950">
                          Permintaan baru terdeteksi
                        </p>
                        <Badge variant="danger">Di luar scope</Badge>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-amber-800">
                        “Tambah halaman pricing dan integrasi payment gateway.”
                      </p>
                      <p className="mt-2 text-[11px] font-medium text-amber-900">
                        Rekomendasi: buat change request + Rp 4.500.000, +5 hari.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-border p-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="inline-flex size-7 items-center justify-center rounded-full bg-pine-100 text-[10px] font-semibold text-pine-700">
                      NS
                    </span>
                    <div>
                      <p className="font-medium">Nara Studio</p>
                      <p className="text-[11px] text-muted-foreground">Menunggu persetujuan</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline">
                    Review
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card/60">
          <div className="container-page grid gap-6 py-8 sm:grid-cols-3">
            {[
              { value: "3×", label: "lebih cepat menyusun change request" },
              { value: "100%", label: "riwayat revisi dan persetujuan tercatat" },
              { value: "0", label: "akun klien yang perlu dibuat" },
            ].map((stat) => (
              <div key={stat.label} className="flex items-baseline gap-3">
                <span className="text-3xl font-semibold tracking-tight text-pine-600">
                  {stat.value}
                </span>
                <span className="max-w-[16rem] text-sm text-muted-foreground">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section id="fitur" className="container-page py-20">
          <div className="max-w-2xl">
            <Badge variant="secondary">Semua yang dibutuhkan</Badge>
            <h2 className="font-display mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Dari kesepakatan awal sampai invoice terakhir.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Tidak perlu berpindah antara spreadsheet, chat, dan aplikasi invoice.
              ScopePilot menyatukan alur kerja freelance yang paling sering bocor.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-pine-50 text-pine-600 transition-colors group-hover:bg-pine-600 group-hover:text-white">
                  <feature.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-sidebar py-20 text-white">
          <div className="container-page grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <Badge className="border-white/15 bg-white/10 text-pine-200">
                <Bot className="size-3.5" />
                AI scope detection
              </Badge>
              <h2 className="font-display mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Deteksi scope creep sebelum jadi kerja gratis.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65">
                Tempel permintaan klien, dan ScopePilot membandingkannya dengan
                deliverables, layanan yang termasuk, serta batas revisi. Hasilnya
                berupa verdict, tingkat risiko, dan saran tindakan yang bisa langsung
                dipakai.
              </p>
              <ul className="mt-7 space-y-3 text-sm text-white/75">
                {[
                  "Klasifikasi revisi vs pekerjaan tambahan",
                  "Deteksi permintaan yang melanggar batas revisi",
                  "Saran harga tambahan dan penyesuaian deadline",
                  "Semua analisis tersimpan sebagai audit trail",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Bot className="size-4 text-pine-300" />
                  Analisis permintaan
                </div>
                <Badge variant="danger">High risk</Badge>
              </div>
              <div className="mt-4 space-y-4 text-sm">
                <div>
                  <p className="text-xs uppercase tracking-wide text-white/40">Permintaan klien</p>
                  <p className="mt-1.5 rounded-lg bg-white/5 p-3 text-white/80">
                    “Bisa tambah halaman blog dan dashboard analytics? Sekalian
                    integrasi dengan payment gateway ya.”
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-white/5 p-3">
                    <p className="text-xs text-white/40">Verdict</p>
                    <p className="mt-1 font-medium text-red-300">Di luar scope</p>
                  </div>
                  <div className="rounded-lg bg-white/5 p-3">
                    <p className="text-xs text-white/40">Estimasi tambahan</p>
                    <p className="mt-1 font-medium">Rp 8.500.000</p>
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-3 text-emerald-200">
                  <p className="text-xs font-semibold">Rekomendasi</p>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                    Kirim change request terpisah, tambahkan 10 hari kerja, dan minta
                    persetujuan klien sebelum mulai.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-page py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div className="order-2 lg:order-1">
              <div className="rounded-2xl border border-border bg-card p-5 shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe2 className="size-4 text-pine-600" />
                    <p className="text-sm font-semibold">Portal klien</p>
                  </div>
                  <Badge variant="outline">scopepilot.app/portal/••••</Badge>
                </div>
                <div className="mt-5 rounded-xl border border-border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Website Redesign</p>
                      <p className="mt-1 text-sm font-semibold">Nara Studio</p>
                    </div>
                    <Badge variant="success">Disetujui</Badge>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: "Nilai", value: "Rp 18,5 jt" },
                      { label: "Revisi", value: "2 / 3" },
                      { label: "Deadline", value: "12 Des" },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg bg-muted p-2.5">
                        <p className="text-[10px] text-muted-foreground">{item.label}</p>
                        <p className="mt-0.5 text-xs font-semibold">{item.value}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs">
                      <span>Revisi hero section</span>
                      <Badge variant="info">Dikerjakan</Badge>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs">
                      <span>Tambah halaman pricing</span>
                      <Badge variant="warning">Menunggu approval</Badge>
                    </div>
                  </div>
                  <Button className="mt-4 w-full" size="sm">
                    Setujui change request
                  </Button>
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <Badge variant="secondary">Klien tetap tenang</Badge>
              <h2 className="font-display mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Satu link. Semua yang perlu klien lihat.
              </h2>
              <p className="mt-4 text-muted-foreground">
                Tidak ada lagi screenshot spreadsheet atau thread chat yang panjang.
                Klien melihat scope, progres, revisi, dan change request dalam bahasa
                yang jelas.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Users, text: "Tanpa akun, tanpa password" },
                  { icon: BellRing, text: "Notifikasi revisi & approval" },
                  { icon: FolderKanban, text: "Riwayat permintaan lengkap" },
                  { icon: TriangleAlert, text: "Batas revisi terlihat jelas" },
                ].map((item) => (
                  <div
                    key={item.text}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-sm"
                  >
                    <item.icon className="size-4 text-pine-600" />
                    {item.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="border-y border-border bg-card/60 py-20">
          <div className="container-page">
            <div className="max-w-2xl">
              <Badge variant="secondary">Alur kerja</Badge>
              <h2 className="font-display mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                Tiga langkah, margin lebih aman.
              </h2>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step) => (
                <div key={step.number} className="rounded-2xl border border-border bg-card p-6">
                  <span className="text-xs font-semibold tracking-widest text-pine-500">
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="keamanan" className="container-page py-20">
          <div className="grid gap-10 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
            <div>
              <Badge variant="secondary">
                <LockKeyhole className="size-3.5" />
                Keamanan
              </Badge>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight">
                Data proyek dan klien tetap terisolasi.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                ScopePilot dibangun dengan Row Level Security di PostgreSQL. Setiap
                query hanya bisa membaca workspace yang memang menjadi milik pengguna.
                Link portal memakai token acak yang di-hash, punya masa berlaku, dan
                bisa dicabut kapan saja.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                "Row Level Security",
                "Token portal di-hash",
                "Server-side authorization",
                "Validasi input Zod",
                "Audit log aktivitas",
                "File validation",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 rounded-xl bg-muted/70 px-3.5 py-3 text-sm"
                >
                  <Check className="size-4 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="container-page pb-20">
          <div className="relative overflow-hidden rounded-xl bg-sidebar px-6 py-14 text-center text-white shadow-xl sm:px-12">
            <div className="hairline-grid absolute inset-0" />
            <div className="relative mx-auto max-w-2xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Berhenti mengerjakan revisi yang tidak dibayar.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-pine-100">
                Buat workspace pertamamu, masukkan satu proyek, dan lihat bagaimana
                ScopePilot menjaga batas pekerjaan tetap jelas.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" className="bg-white text-pine-700 hover:bg-pine-50">
                  <Link href="/register">
                    Mulai gratis
                    <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white/25 bg-white/5 text-white hover:bg-white/10"
                >
                  <Link href="/login">Masuk ke dashboard</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card/60">
        <div className="container-page flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden sm:inline">© {new Date().getFullYear()} ScopePilot</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-foreground">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Daftar
            </Link>
            <a href="mailto:hello@scopepilot.app" className="hover:text-foreground">
              Kontak
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
