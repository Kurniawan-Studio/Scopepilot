import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Password baru" };

export default function ResetPasswordPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Buat password baru</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Link reset hanya berlaku sekali. Setelah disimpan, kamu akan diarahkan ke
          dashboard.
        </p>
      </div>
      <ResetForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Link sudah kedaluwarsa?{" "}
        <Link href="/forgot-password" className="font-medium text-primary hover:underline">
          Minta link baru
        </Link>
      </p>
    </div>
  );
}
