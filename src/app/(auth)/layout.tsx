import Link from "next/link";
import { CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="grid-pattern absolute inset-0 opacity-[0.07]" />
        <div className="relative">
          <Logo href="/" inverted />
        </div>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80">
            <Sparkles className="size-3.5 text-pine-300" />
            Scope creep, dikendalikan.
          </span>
          <h2 className="mt-6 text-3xl font-semibold leading-tight text-white">
            Setiap revisi punya batas. Setiap tambahan punya harga.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/65">
            ScopePilot membantu freelancer mencatat kesepakatan, melacak revisi,
            dan mengubah permintaan di luar scope menjadi change request yang
            disetujui klien.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-white/75">
            {[
              "Scope agreement dengan versioning",
              "Portal klien tanpa akun",
              "Deteksi scope creep berbasis AI",
              "Invoice dan tracking pembayaran",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <CheckCircle2 className="size-4 text-emerald-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-white/45">
          <ShieldCheck className="size-4" />
          Data terisolasi per workspace dengan Row Level Security.
        </div>
      </aside>

      <main className="flex flex-col bg-background">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Logo href="/" />
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
            Kembali
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
