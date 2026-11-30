import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  FileText,
  MessageSquareText,
  Paperclip,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import { RevisionStatusBadge, ChangeRequestStatusBadge } from "@/components/status-badge";
import { getPortalContext, getSignedUrls } from "@/lib/portal";
import {
  approvePortalScope,
  respondPortalChangeRequest,
  submitPortalRevision,
} from "@/lib/actions/portal";
import { daysUntil, formatCurrency, formatDate, fromNow } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Portal klien",
  robots: { index: false, follow: false },
};

export default async function PortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{
    submitted?: string;
    approved?: string;
    updated?: string;
    error?: string;
  }>;
}) {
  const { token } = await params;
  const query = await searchParams;

  let context = null;
  try {
    context = await getPortalContext(token);
  } catch {
    context = null;
  }

  if (!context) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
        <Card className="w-full max-w-md text-center">
          <CardContent className="flex flex-col items-center pt-8 pb-8">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <TriangleAlert className="size-6" />
            </span>
            <h1 className="mt-4 text-xl font-semibold">Link portal tidak valid</h1>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Link ini sudah kedaluwarsa, dicabut, atau tidak pernah ada. Minta
              link baru ke freelancer yang mengelola proyekmu.
            </p>
            <Button asChild className="mt-6" variant="outline">
              <Link href="/">Kembali ke beranda</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const {
    project,
    workspace,
    currentScope,
    revisions,
    changeRequests,
    revisionCount,
    invite,
  } = context;

  const attachmentPaths = revisions.flatMap((revision) =>
    (revision.attachments ?? []).map((attachment) => attachment.path),
  );
  const signedUrls = await getSignedUrls(attachmentPaths);
  const days = daysUntil(project.deadline);
  const limit = currentScope?.revision_limit ?? 0;
  const pendingChanges = changeRequests.filter((change) => change.status === "pending");
  const clientLabel = project.client?.name ?? invite.email ?? "Klien";

  const message =
    query.submitted === "1"
      ? {
          tone: "success" as const,
          text: "Permintaan berhasil dikirim. Freelancer akan meninjau dan menghubungimu jika perlu klarifikasi.",
        }
      : query.approved === "scope"
        ? { tone: "success" as const, text: "Scope berhasil disetujui. Terima kasih!" }
        : query.approved === "change"
          ? {
              tone: "success" as const,
              text: "Change request disetujui. Freelancer akan menindaklanjuti pekerjaan tambahan ini.",
            }
          : query.updated === "change"
            ? { tone: "success" as const, text: "Keputusan change request sudah tersimpan." }
            : query.error
              ? { tone: "error" as const, text: query.error }
              : null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <Logo href="/" />
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              <ShieldCheck className="size-3" />
              Portal klien
            </Badge>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {workspace.name}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-5 py-8">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Proyek untuk {clientLabel}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                {project.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {project.description ??
                  "Ringkasan pekerjaan, revisi, dan persetujuan proyek."}
              </p>
            </div>
            <Badge variant="success">Aktif</Badge>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-muted/70 p-3.5">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CircleDollarSign className="size-3.5" />
                Nilai proyek
              </p>
              <p className="mt-1 text-lg font-semibold">
                {formatCurrency(
                  currentScope?.original_price ?? project.budget,
                  workspace.currency,
                )}
              </p>
            </div>
            <div className="rounded-xl bg-muted/70 p-3.5">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MessageSquareText className="size-3.5" />
                Revisi terpakai
              </p>
              <p className="mt-1 text-lg font-semibold">
                {revisionCount} / {limit}
              </p>
            </div>
            <div className="rounded-xl bg-muted/70 p-3.5">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarClock className="size-3.5" />
                Deadline
              </p>
              <p className="mt-1 text-lg font-semibold">
                {formatDate(project.deadline, "d MMM yyyy")}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {days === null
                  ? "Belum ditentukan"
                  : days < 0
                    ? `Lewat ${Math.abs(days)} hari`
                    : days === 0
                      ? "Hari ini"
                      : `${days} hari lagi`}
              </p>
            </div>
          </div>
        </section>

        {message ? (
          <div
            className={
              message.tone === "success"
                ? "rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                : "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            }
          >
            {message.text}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
          <Card id="scope">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="size-4 text-pine-600" />
                  Scope agreement
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  {currentScope
                    ? `${currentScope.title} · versi ${currentScope.version}`
                    : "Scope belum tersedia"}
                </p>
              </div>
              {currentScope?.approved_at ? (
                <Badge variant="success">
                  <CheckCircle2 className="size-3" />
                  Disetujui
                </Badge>
              ) : (
                <Badge variant="warning">Menunggu persetujuan</Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {currentScope ? (
                <>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Requirements
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                      {currentScope.requirements ?? "Belum diisi."}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Deliverables
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                      {currentScope.deliverables ?? "Belum diisi."}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                      <p className="text-xs font-semibold text-emerald-800">Termasuk</p>
                      <ul className="mt-2 space-y-1 text-xs text-emerald-900/80">
                        {currentScope.included_services.length ? (
                          currentScope.included_services.map((item) => (
                            <li key={item} className="flex gap-1.5">
                              <CheckCircle2 className="mt-0.5 size-3 shrink-0" />
                              {item}
                            </li>
                          ))
                        ) : (
                          <li>Belum diisi.</li>
                        )}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-red-200 bg-red-50/50 p-3">
                      <p className="text-xs font-semibold text-red-800">Tidak termasuk</p>
                      <ul className="mt-2 space-y-1 text-xs text-red-900/80">
                        {currentScope.excluded_services.length ? (
                          currentScope.excluded_services.map((item) => (
                            <li key={item} className="flex gap-1.5">
                              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-red-400" />
                              {item}
                            </li>
                          ))
                        ) : (
                          <li>Belum diisi.</li>
                        )}
                      </ul>
                    </div>
                  </div>

                  {currentScope.approved_at ? (
                    <p className="flex items-center gap-1.5 text-xs text-emerald-700">
                      <CheckCircle2 className="size-3.5" />
                      Disetujui {formatDate(currentScope.approved_at, "d MMM yyyy HH:mm")}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-muted-foreground">
                        Dengan menyetujui, kamu menyepakati deliverables dan batas
                        revisi di atas.
                      </p>
                      <form action={approvePortalScope.bind(null, token)}>
                        <SubmitButton pendingLabel="Menyetujui…">
                          Setujui scope
                        </SubmitButton>
                      </form>
                    </div>
                  )}
                </>
              ) : (
                <p className="rounded-xl bg-muted/60 px-4 py-8 text-center text-sm text-muted-foreground">
                  Freelancer belum menambahkan scope untuk proyek ini.
                </p>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Progress proyek</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Penyelesaian</span>
                    <span className="font-medium">{project.progress}%</span>
                  </div>
                  <Progress value={project.progress} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-lg bg-muted p-2.5">
                    <p className="text-[10px] text-muted-foreground">Revisi</p>
                    <p className="mt-0.5 text-sm font-semibold">
                      {revisionCount} / {limit}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted p-2.5">
                    <p className="text-[10px] text-muted-foreground">Sisa kuota</p>
                    <p className="mt-0.5 text-sm font-semibold">
                      {Math.max(limit - revisionCount, 0)}
                    </p>
                  </div>
                </div>
                {pendingChanges.length > 0 ? (
                  <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                    {pendingChanges.length} change request menunggu keputusanmu.
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Butuh perubahan?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>
                  Kirim permintaan lewat formulir di bawah. Permintaan di luar scope
                  akan ditinjau sebagai change request dengan biaya dan deadline
                  terpisah.
                </p>
                <p className="rounded-lg bg-muted/70 p-3 text-xs">
                  Semua permintaan dan persetujuan tercatat sebagai riwayat proyek.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <Card id="revisi">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-pine-600" />
              Kirim revisi atau permintaan
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Jelaskan sedetail mungkin. Lampirkan referensi jika perlu.
            </p>
          </CardHeader>
          <CardContent>
            <form
              action={submitPortalRevision.bind(null, token)}
              encType="multipart/form-data"
              className="grid gap-4"
            >
              <div className="space-y-2">
                <Label htmlFor="portal-title">Judul permintaan</Label>
                <Input
                  id="portal-title"
                  name="title"
                  placeholder="Ganti copy hero dan tambah foto tim"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="portal-description">Detail</Label>
                <Textarea
                  id="portal-description"
                  name="description"
                  rows={4}
                  placeholder="Bagian mana yang ingin diubah, dan seperti apa hasil yang diharapkan?"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="portal-files">Lampiran (opsional, maks. 5 MB)</Label>
                <input
                  id="portal-files"
                  name="attachments"
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.zip,.txt"
                  className="block w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-xs file:font-medium hover:file:bg-muted/80"
                />
              </div>
              <div className="flex justify-end">
                <SubmitButton pendingLabel="Mengirim…">
                  Kirim permintaan
                </SubmitButton>
              </div>
            </form>
          </CardContent>
        </Card>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Riwayat permintaan</h2>
            <Badge variant="secondary">{revisions.length} permintaan</Badge>
          </div>

          {revisions.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
                  <MessageSquareText className="mx-auto size-5 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium">Belum ada permintaan</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Permintaan yang kamu kirim akan muncul di sini.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {revisions.map((revision) => (
                <Card key={revision.id}>
                  <CardContent className="pt-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold">{revision.title}</p>
                          <RevisionStatusBadge status={revision.status} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {revision.requested_by === "client" ? "Dari kamu" : "Dari freelancer"}{" "}
                          · {fromNow(revision.created_at)}
                        </p>
                      </div>
                      <Clock3 className="size-4 text-muted-foreground" />
                    </div>

                    {revision.description ? (
                      <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">
                        {revision.description}
                      </p>
                    ) : null}

                    {revision.attachments.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {revision.attachments.map((file) => (
                          <a
                            key={file.path}
                            href={signedUrls[file.path] ?? "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2.5 py-1.5 text-xs hover:bg-muted"
                          >
                            <Paperclip className="size-3.5" />
                            {file.name}
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section id="change-requests" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Change request</h2>
            <Badge variant={pendingChanges.length > 0 ? "warning" : "secondary"}>
              {pendingChanges.length} menunggu
            </Badge>
          </div>

          {changeRequests.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
                  <XCircle className="mx-auto size-5 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium">Tidak ada change request</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Jika ada pekerjaan tambahan di luar scope, detailnya muncul di sini
                    untuk disetujui.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {changeRequests.map((change) => (
                <Card
                  key={change.id}
                  className={change.status === "pending" ? "border-amber-200" : undefined}
                >
                  <CardContent className="pt-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold">{change.title}</p>
                          <ChangeRequestStatusBadge status={change.status} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Diajukan {fromNow(change.created_at)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">
                          +{formatCurrency(change.additional_cost, workspace.currency)}
                        </p>
                        {change.deadline_days > 0 ? (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            +{change.deadline_days} hari kerja
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {change.description ? (
                      <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">
                        {change.description}
                      </p>
                    ) : null}

                    {change.status === "pending" ? (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                        <form action={respondPortalChangeRequest.bind(null, token)}>
                          <input type="hidden" name="change_id" value={change.id} />
                          <input type="hidden" name="decision" value="approved" />
                          <SubmitButton pendingLabel="Menyetujui…">
                            Setujui tambahan
                          </SubmitButton>
                        </form>
                        <form action={respondPortalChangeRequest.bind(null, token)}>
                          <input type="hidden" name="change_id" value={change.id} />
                          <input type="hidden" name="decision" value="rejected" />
                          <SubmitButton variant="outline" pendingLabel="Menolak…">
                            Tolak
                          </SubmitButton>
                        </form>
                      </div>
                    ) : (
                      <p className="mt-3 flex items-center gap-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
                        {change.status === "approved" ? (
                          <>
                            <CheckCircle2 className="size-3.5 text-emerald-600" />
                            Disetujui dan akan ditagihkan sesuai kesepakatan.
                          </>
                        ) : (
                          <>
                            <XCircle className="size-3.5" />
                            Ditolak. Pekerjaan ini tidak akan dikerjakan.
                          </>
                        )}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        <footer className="border-t border-border pt-6 pb-10 text-center text-xs text-muted-foreground">
          <p>
            Portal aman dari {workspace.name} · Link berlaku sampai{" "}
            {formatDate(invite.expires_at, "d MMM yyyy HH:mm")}
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" />
            Dibuat dengan ScopePilot
          </p>
        </footer>
      </main>
    </div>
  );
}
