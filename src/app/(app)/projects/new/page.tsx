import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Info, Sparkles } from "lucide-react";
import { createProject } from "@/lib/actions/projects";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Proyek baru" };

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3">
          <Link href="/projects">
            <ArrowLeft />
            Kembali ke proyek
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Proyek baru
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Susun kesepakatan awal sekaligus. Scope bisa direvisi dan dibuat versi
          barunya nanti.
        </p>
      </div>

      {params.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {params.error}
        </div>
      ) : null}

      <form action={createProject} className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informasi proyek</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="name">Nama proyek</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="Website Redesign — Nara Studio"
                  required
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="description">Deskripsi</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Ringkasan pekerjaan, tujuan, dan konteks proyek."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select id="status" name="status" defaultValue="active">
                  <option value="draft">Draft</option>
                  <option value="active">Aktif</option>
                  <option value="on_hold">Ditahan</option>
                  <option value="completed">Selesai</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="deadline">Deadline</Label>
                <Input id="deadline" name="deadline" type="date" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="budget">Nilai proyek</Label>
                <Input
                  id="budget"
                  name="budget"
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="18500000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="progress">Progress awal (%)</Label>
                <Input
                  id="progress"
                  name="progress"
                  type="number"
                  min="0"
                  max="100"
                  defaultValue="0"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Klien</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="client_name">Nama klien</Label>
                <Input
                  id="client_name"
                  name="client_name"
                  placeholder="Nara Studio"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="client_company">Perusahaan</Label>
                <Input
                  id="client_company"
                  name="client_company"
                  placeholder="PT Nara Kreatif"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="client_email">Email klien</Label>
                <Input
                  id="client_email"
                  name="client_email"
                  type="email"
                  placeholder="hello@narastudio.id"
                />
                <p className="text-xs text-muted-foreground">
                  Email dipakai untuk mengirim link portal dan notifikasi.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Scope awal</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="requirements">Requirements</Label>
                <Textarea
                  id="requirements"
                  name="requirements"
                  placeholder="Apa yang harus dicapai? Halaman apa saja, fitur apa, target hasilnya."
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deliverables">Deliverables</Label>
                <Textarea
                  id="deliverables"
                  name="deliverables"
                  placeholder="Figma file, website, dokumentasi, training, dll."
                  rows={3}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="included_services">Termasuk (satu per baris)</Label>
                  <Textarea
                    id="included_services"
                    name="included_services"
                    placeholder={"Desain 6 halaman\nImplementasi responsif\nCMS blog"}
                    rows={5}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="excluded_services">Tidak termasuk (satu per baris)</Label>
                  <Textarea
                    id="excluded_services"
                    name="excluded_services"
                    placeholder={"Copywriting\nFoto produk\nMaintenance"}
                    rows={5}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="revision_limit">Batas revisi</Label>
                  <Input
                    id="revision_limit"
                    name="revision_limit"
                    type="number"
                    min="0"
                    max="100"
                    defaultValue="2"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Deadline scope</Label>
                  <div className="flex h-10 items-center rounded-lg border border-dashed border-input bg-muted/50 px-3 text-sm text-muted-foreground">
                    Mengikuti deadline proyek
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Sparkles className="size-4 text-pine-600" />
                Kenapa scope awal penting?
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                Scope menjadi dasar AI untuk menilai apakah permintaan klien masuk
                akal untuk dikerjakan gratis atau perlu change request.
              </p>
              <p>
                Tulis hal yang <strong className="text-foreground">tidak termasuk</strong>{" "}
                sejelas mungkin. Bagian ini yang paling sering menyelamatkan margin.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Info className="size-4 text-muted-foreground" />
                Setelah dibuat
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>1. Buat link portal untuk klien.</p>
              <p>2. Klien melihat scope dan mengirim revisi.</p>
              <p>3. Setiap permintaan dianalisis AI.</p>
              <p>4. Tambahan pekerjaan menjadi change request.</p>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2">
            <SubmitButton pendingLabel="Membuat proyek…">Buat proyek</SubmitButton>
            <Button asChild variant="outline">
              <Link href="/projects">Batal</Link>
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
