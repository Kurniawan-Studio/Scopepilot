"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-20 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700">
        <AlertTriangle className="size-5" />
      </span>
      <h1 className="mt-5 font-display text-2xl">Halaman tidak bisa dimuat</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Terjadi kesalahan saat mengambil data. Coba lagi — jika masalah tetap ada,
        periksa koneksi Supabase dan konfigurasi environment.
      </p>
      {error.message ? (
        <p className="mt-3 rounded-lg bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
          {error.message}
        </p>
      ) : null}
      <Button onClick={reset} className="mt-6">
        <RotateCcw />
        Coba lagi
      </Button>
    </div>
  );
}
