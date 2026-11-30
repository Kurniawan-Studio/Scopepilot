import type { Metadata } from "next";
import Link from "next/link";
import {
  Bot,
  CheckCircle2,
  Database,
  Download,
  Mail,
  Sparkles,
  User,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getProjects } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { seedDemoData } from "@/lib/actions/demo";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SubmitButton } from "@/components/submit-button";
import {
  DangerZone,
  PreferencesForm,
  ProfileForm,
  SecurityPanel,
  WorkspaceForm,
} from "./settings-forms";

export const metadata: Metadata = { title: "Pengaturan" };

function StatusRow({
  label,
  description,
  active,
}: {
  label: string;
  description: string;
  active: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <Badge variant={active ? "success" : "secondary"}>
        {active ? <CheckCircle2 className="size-3" /> : null}
        {active ? "Aktif" : "Belum diisi"}
      </Badge>
    </div>
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const params = await searchParams;
  const { user, profile, workspace } = await requireUser();
  const projects = await getProjects(workspace.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Pengaturan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola profil, workspace, keamanan, dan integrasi.
        </p>
      </div>

      {params.demo === "exists" ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Data demo hanya bisa dimuat saat workspace masih kosong.
        </div>
      ) : null}
      {params.demo === "error" ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Gagal memuat data demo. Periksa koneksi Supabase dan schema database.
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="size-4 text-pine-600" />
                Profil
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Nama ini tampil di dashboard dan email notifikasi.
              </p>
            </CardHeader>
            <CardContent>
              <ProfileForm profile={profile} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="size-4 text-pine-600" />
                Workspace
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Workspace adalah ruang terisolasi untuk klien dan proyekmu.
              </p>
            </CardHeader>
            <CardContent>
              <WorkspaceForm workspace={workspace} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Preferensi</CardTitle>
              <p className="text-sm text-muted-foreground">
                Tampilan, notifikasi email/in-app, dan privasi.
              </p>
            </CardHeader>
            <CardContent>
              <PreferencesForm profile={profile} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data & export</CardTitle>
              <p className="text-sm text-muted-foreground">
                Unduh seluruh data workspace dalam format JSON, atau muat contoh
                proyek untuk eksplorasi.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="outline">
                  <Link href="/api/export" prefetch={false}>
                    <Download />
                    Export data JSON
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/api/documents/activity" prefetch={false}>
                    <Download />
                    Audit log CSV
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/api/documents/finance" prefetch={false}>
                    <Download />
                    Laporan keuangan CSV
                  </Link>
                </Button>
                {projects.length === 0 ? (
                  <form action={seedDemoData}>
                    <SubmitButton variant="outline" pendingLabel="Memuat demo…">
                      <Sparkles />
                      Muat data demo
                    </SubmitButton>
                  </form>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Workspace sudah berisi {projects.length} proyek.
                  </p>
                )}
              </div>
              <Separator />
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p className="text-muted-foreground">
                  Email akun:{" "}
                  <span className="font-medium text-foreground">{user.email}</span>
                </p>
                <p className="text-muted-foreground">
                  Bergabung:{" "}
                  <span className="font-medium text-foreground">
                    {formatDate(user.created_at, "d MMM yyyy")}
                  </span>
                </p>
                <p className="text-muted-foreground">
                  Workspace ID:{" "}
                  <span className="font-mono text-xs text-foreground">
                    {workspace.id.slice(0, 8)}
                  </span>
                </p>
                <p className="text-muted-foreground">
                  ScopePilot versi:{" "}
                  <span className="font-medium text-foreground">0.1.0 MVP</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Keamanan</CardTitle>
            </CardHeader>
            <CardContent>
              <SecurityPanel />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="size-4 text-pine-600" />
                Integrasi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <StatusRow
                label="Supabase"
                description="Auth, database, dan storage"
                active={isSupabaseConfigured()}
              />
              <Separator />
              <StatusRow
                label="Gemini AI"
                description="Analisis scope creep (fallback heuristik jika kosong)"
                active={Boolean(process.env.GEMINI_API_KEY)}
              />
              <Separator />
              <StatusRow
                label="Resend"
                description="Email transaksional (opsional)"
                active={Boolean(process.env.RESEND_API_KEY)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="size-4 text-pine-600" />
                Tips menjaga margin
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>• Selalu isi bagian “tidak termasuk” di setiap scope.</p>
              <p>• Gunakan portal klien agar semua permintaan tercatat.</p>
              <p>• Tinjau verdict AI sebelum menyetujui pekerjaan gratis.</p>
              <p>• Kirim invoice dari tab keuangan proyek.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="size-4 text-muted-foreground" />
                Butuh bantuan?
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p>
                Baca README proyek untuk panduan setup Supabase, environment
                variable, dan deployment Vercel.
              </p>
            </CardContent>
          </Card>

          <Card className="border-red-200">
            <CardHeader>
              <CardTitle className="text-red-700">Hapus akun</CardTitle>
            </CardHeader>
            <CardContent>
              <DangerZone />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
