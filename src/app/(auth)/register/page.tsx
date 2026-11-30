import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Daftar" };

export default function RegisterPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Buat workspace pertama</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Gratis untuk mulai. Tidak perlu kartu kredit.
        </p>
      </div>

      <RegisterForm />

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Dengan mendaftar, kamu menyetujui ketentuan penggunaan dan kebijakan
        privasi ScopePilot.
      </p>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          ← Kembali ke halaman utama
        </Link>
      </p>
    </div>
  );
}
