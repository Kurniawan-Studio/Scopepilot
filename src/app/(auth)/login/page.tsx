import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string; error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Selamat datang kembali</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Masuk untuk mengelola proyek, scope, dan revisi klien.
        </p>
      </div>

      {!configured ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-medium">
            <AlertTriangle className="size-4" />
            Supabase belum dikonfigurasi
          </p>
          <p className="mt-1 text-amber-800">
            Isi <code className="rounded bg-amber-100 px-1">.env.local</code> dari{" "}
            <code className="rounded bg-amber-100 px-1">.env.example</code>, jalankan
            schema di <code className="rounded bg-amber-100 px-1">supabase/schema.sql</code>,
            lalu restart server.
          </p>
        </div>
      ) : null}

      {params.message === "check-email" ? (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          Akun dibuat. Cek email untuk verifikasi, lalu masuk kembali.
        </div>
      ) : null}

      {params.message === "password-updated" ? (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          Password berhasil diperbarui. Silakan masuk.
        </div>
      ) : null}

      {params.error === "google" ? (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Login Google gagal. Pastikan provider Google sudah diaktifkan di Supabase.
        </div>
      ) : null}

      <LoginForm next={params.next} />

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Dengan masuk, kamu menyetujui ketentuan penggunaan dan kebijakan privasi
        ScopePilot.
      </p>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          ← Kembali ke halaman utama
        </Link>
      </p>
    </div>
  );
}
