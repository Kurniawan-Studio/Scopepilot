import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-20 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl border border-border bg-muted text-primary">
        <FileQuestion className="size-5" />
      </span>
      <h1 className="mt-5 font-display text-2xl">Data tidak ditemukan</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Proyek atau halaman yang kamu cari mungkin sudah dihapus, dipindahkan, atau
        bukan bagian dari workspace ini.
      </p>
      <Button asChild className="mt-6">
        <Link href="/projects">Kembali ke proyek</Link>
      </Button>
    </div>
  );
}
