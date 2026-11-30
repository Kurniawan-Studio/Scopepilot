import Link from "next/link";
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  MessageSquareText,
  Users,
} from "lucide-react";
import type { ProjectDetail } from "@/lib/types";
import { setProjectStatus } from "@/lib/actions/projects";
import { daysUntil, formatCurrency, formatDate, fromNow } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { RevisionStatusBadge } from "@/components/status-badge";

export function OverviewTab({
  detail,
  currency,
}: {
  detail: ProjectDetail;
  currency: string;
}) {
  const { project, currentScope, financials, revisions, changeRequests } = detail;
  const days = daysUntil(project.deadline);
  const approvedChanges = changeRequests.filter((change) => change.status === "approved");
  const pendingChanges = changeRequests.filter((change) => change.status === "pending");

  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Scope aktif</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                {currentScope
                  ? `${currentScope.title} · versi ${currentScope.version}`
                  : "Belum ada scope"}
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/projects/${project.id}?tab=scope`}>
                Kelola scope
                <ArrowUpRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {currentScope ? (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-muted/70 p-3.5">
                    <p className="text-xs text-muted-foreground">Nilai scope</p>
                    <p className="mt-1 text-lg font-semibold">
                      {formatCurrency(currentScope.original_price, currency)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-muted/70 p-3.5">
                    <p className="text-xs text-muted-foreground">Batas revisi</p>
                    <p className="mt-1 text-lg font-semibold">
                      {revisions.length} / {currentScope.revision_limit}
                    </p>
                  </div>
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
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
                <FileText className="mx-auto size-5 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium">Scope belum dibuat</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Tambahkan scope agar AI bisa menilai permintaan klien.
                </p>
                <Button asChild size="sm" className="mt-4">
                  <Link href={`/projects/${project.id}?tab=scope`}>Buat scope</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Revisi terbaru</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/projects/${project.id}?tab=revisions`}>Lihat semua</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {revisions.length === 0 ? (
              <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground">
                Belum ada revisi. Klien bisa mengirim lewat portal.
              </p>
            ) : (
              <div className="space-y-2">
                {revisions.slice(0, 4).map((revision) => (
                  <div
                    key={revision.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{revision.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {revision.requested_by === "client" ? "Klien" : "Kamu"} ·{" "}
                        {fromNow(revision.created_at)}
                      </p>
                    </div>
                    <RevisionStatusBadge status={revision.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Ringkasan keuangan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Nilai scope</span>
              <span className="font-medium">
                {formatCurrency(financials?.original_price ?? project.budget, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Tambahan disetujui</span>
              <span className="font-medium text-emerald-700">
                +{formatCurrency(financials?.additional_charges ?? 0, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <span className="font-medium">Total proyek</span>
              <span className="font-semibold">
                {formatCurrency(financials?.total_value ?? project.budget, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Sudah dibayar</span>
              <span className="font-medium text-emerald-700">
                {formatCurrency(financials?.paid_amount ?? 0, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2.5 text-sm">
              <span className="font-medium text-amber-900">Sisa tagihan</span>
              <span className="font-semibold text-amber-900">
                {formatCurrency(financials?.outstanding ?? 0, currency)}
              </span>
            </div>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href={`/projects/${project.id}?tab=finance`}>
                <CircleDollarSign />
                Kelola invoice
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Klien & deadline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Users className="size-4" />
              </span>
              <div>
                <p className="font-medium">{project.client?.name ?? "Tanpa klien"}</p>
                <p className="text-xs text-muted-foreground">
                  {project.client?.email ?? "Email belum diisi"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <CalendarClock className="size-4" />
              </span>
              <div>
                <p className="font-medium">{formatDate(project.deadline, "d MMMM yyyy")}</p>
                <p className="text-xs text-muted-foreground">
                  {days === null
                    ? "Tanpa deadline"
                    : days < 0
                      ? `Lewat ${Math.abs(days)} hari`
                      : days === 0
                        ? "Jatuh tempo hari ini"
                        : `${days} hari lagi`}
                </p>
              </div>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">{project.progress}%</span>
              </div>
              <Progress value={project.progress} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Aksi cepat</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingChanges.length > 0 ? (
              <Link
                href={`/projects/${project.id}?tab=changes`}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900"
              >
                {pendingChanges.length} change request menunggu
                <ArrowUpRight className="size-3.5" />
              </Link>
            ) : null}
            {approvedChanges.length > 0 ? (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="success">{approvedChanges.length} disetujui</Badge>
                {formatCurrency(
                  approvedChanges.reduce(
                    (sum, change) => sum + Number(change.additional_cost),
                    0,
                  ),
                  currency,
                )}{" "}
                tambahan
              </p>
            ) : null}
            <form action={setProjectStatus} className="flex gap-2">
              <input type="hidden" name="project_id" value={project.id} />
              <Select name="status" defaultValue={project.status} className="h-9 text-xs">
                <option value="draft">Draft</option>
                <option value="active">Aktif</option>
                <option value="on_hold">Ditahan</option>
                <option value="completed">Selesai</option>
                <option value="archived">Arsip</option>
              </Select>
              <Button type="submit" size="sm" variant="outline">
                Simpan
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
