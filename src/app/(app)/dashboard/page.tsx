import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  FolderKanban,
  MessageSquareText,
  Sparkles,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/data";
import { seedDemoData } from "@/lib/actions/demo";
import { daysUntil, formatCurrency, fromNow } from "@/lib/utils";
import type { ChangeRequest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";
import { ProjectStatusBadge } from "@/components/status-badge";
import { RevenueChart } from "@/components/charts/revenue-chart";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Dashboard" };

const activityLabels: Record<string, string> = {
  "project.created": "membuat proyek",
  "project.updated": "memperbarui proyek",
  "project.status_changed": "mengubah status proyek",
  "scope.version_created": "membuat versi scope baru",
  "revision.created": "menambahkan revisi",
  "revision.analyzed": "menganalisis revisi",
  "revision.status_changed": "memperbarui status revisi",
  "change_request.created": "membuat change request",
  "change_request.approved": "menyetujui change request",
  "change_request.rejected": "menolak change request",
  "invoice.created": "membuat invoice",
  "invoice.paid": "menandai invoice lunas",
  "portal.invite_created": "membuat link portal",
  "portal.invite_revoked": "mencabut link portal",
  "scope.approved": "menyetujui scope",
  "revision.client_approved": "menyetujui revisi",
  "revision.client_rejected": "menolak revisi",
  "change_request.client_approved": "menyetujui change request",
  "change_request.client_rejected": "menolak change request",
};

function activityText(action: string) {
  return activityLabels[action] ?? action.replaceAll("_", " ").replaceAll(".", " ");
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string; message?: string }>;
}) {
  const params = await searchParams;
  const { user, profile, workspace } = await requireUser();
  const data = await getDashboardData(workspace.id);

  const firstName = (profile.full_name ?? user.email ?? "teman").split(" ")[0];
  const activeProjects = data.projects
    .filter((project) => project.status === "active")
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-muted-foreground">
            {format(new Date(), "EEEE, d MMMM yyyy", { locale: idLocale })}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Halo, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ini ringkasan pekerjaan dan margin kamu hari ini.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/analytics">
              Lihat analitik
              <ArrowUpRight />
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/projects/new">Proyek baru</Link>
          </Button>
        </div>
      </div>

      {params.demo === "1" ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Data demo berhasil dimuat. Jelajahi dashboard, proyek, portal klien, dan
          invoice untuk melihat alur lengkapnya.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Proyek aktif"
          value={String(data.activeCount)}
          hint={`${data.completedCount} proyek selesai`}
          icon={FolderKanban}
          tone="pine"
        />
        <StatCard
          label="Menunggu persetujuan"
          value={String(data.pendingApprovals)}
          hint="Change request dari klien"
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          label="Revisi berjalan"
          value={String(data.pendingRevisions)}
          hint="Pending atau dikerjakan"
          icon={MessageSquareText}
          tone="sky"
        />
        <StatCard
          label="Nilai proyek"
          value={formatCurrency(data.totalValue, workspace.currency, { compact: true })}
          hint={`${formatCurrency(data.outstanding, workspace.currency, {
            compact: true,
          })} belum dibayar`}
          icon={Wallet}
          tone="emerald"
        />
      </div>

      {data.projects.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={Sparkles}
              title="Workspace masih kosong"
              description="Mulai dengan proyek pertama, atau muat data contoh untuk melihat bagaimana ScopePilot bekerja dari scope sampai invoice."
              action={
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button asChild>
                    <Link href="/projects/new">Buat proyek pertama</Link>
                  </Button>
                  <form action={seedDemoData}>
                    <SubmitButton variant="outline" pendingLabel="Memuat demo…">
                      Muat data demo
                    </SubmitButton>
                  </form>
                </div>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
            <Card>
              <CardHeader className="flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>Pendapatan 6 bulan</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Invoice yang sudah lunas
                  </p>
                </div>
                <Badge variant="success">
                  {formatCurrency(data.paidAmount, workspace.currency, {
                    compact: true,
                  })}{" "}
                  diterima
                </Badge>
              </CardHeader>
              <CardContent>
                <RevenueChart data={data.monthlyRevenue} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>Deadline terdekat</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Proyek aktif dalam 30 hari
                  </p>
                </div>
                <CalendarClock className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="space-y-3">
                {data.upcomingDeadlines.length === 0 ? (
                  <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground">
                    Tidak ada deadline dalam waktu dekat.
                  </p>
                ) : (
                  data.upcomingDeadlines.map((project) => {
                    const days = daysUntil(project.deadline);
                    return (
                      <Link
                        key={project.id}
                        href={`/projects/${project.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3 transition-colors hover:bg-muted/50"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{project.name}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {project.client?.name ?? "Tanpa klien"}
                          </p>
                        </div>
                        <Badge
                          variant={
                            days !== null && days <= 3
                              ? "danger"
                              : days !== null && days <= 7
                                ? "warning"
                                : "secondary"
                          }
                        >
                          {days === 0 ? "Hari ini" : `${days} hari`}
                        </Badge>
                      </Link>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Proyek aktif</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/projects">
                    Semua proyek
                    <ArrowRight />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {activeProjects.length === 0 ? (
                  <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground">
                    Belum ada proyek aktif.
                  </p>
                ) : (
                  activeProjects.map((project) => (
                    <Link
                      key={project.id}
                      href={`/projects/${project.id}`}
                      className="block rounded-xl border border-border p-4 transition-colors hover:bg-muted/40"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{project.name}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {project.client?.name ?? "Tanpa klien"} ·{" "}
                            {formatCurrency(project.budget, workspace.currency, {
                              compact: true,
                            })}
                          </p>
                        </div>
                        <ProjectStatusBadge status={project.status} />
                      </div>
                      <div className="mt-3 flex items-center gap-3">
                        <Progress value={project.progress} className="h-1.5" />
                        <span className="w-9 text-right text-xs font-medium text-muted-foreground">
                          {project.progress}%
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Menunggu persetujuan</CardTitle>
                <Badge variant={data.pendingApprovals > 0 ? "warning" : "secondary"}>
                  {data.pendingApprovals}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.pendingChangeRequests.length === 0 ? (
                  <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground">
                    Tidak ada change request yang menunggu.
                  </p>
                ) : (
                  (data.pendingChangeRequests as (ChangeRequest & {
                    projects?: { name: string };
                  })[]).map((change) => (
                    <Link
                      key={change.id}
                      href={`/projects/${change.project_id}?tab=changes`}
                      className="block rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 transition-colors hover:bg-amber-50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-amber-950">
                          {change.title}
                        </p>
                        <Badge variant="warning">Pending</Badge>
                      </div>
                      <p className="mt-1 text-xs text-amber-800/80">
                        {change.projects?.name ?? "Proyek"} ·{" "}
                        {formatCurrency(change.additional_cost, workspace.currency, {
                          compact: true,
                        })}
                      </p>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Aktivitas terbaru</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/projects">Lihat semua</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {data.recentActivity.length === 0 ? (
                <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground">
                  Aktivitas akan muncul di sini.
                </p>
              ) : (
                <ol className="space-y-4">
                  {data.recentActivity.map((activity) => (
                    <li key={activity.id} className="flex gap-3">
                      <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        {activity.action.startsWith("invoice") ? (
                          <CircleDollarSign className="size-4" />
                        ) : activity.action.startsWith("revision") ? (
                          <MessageSquareText className="size-4" />
                        ) : activity.action.startsWith("change") ? (
                          <Clock3 className="size-4" />
                        ) : (
                          <CheckCircle2 className="size-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1 border-b border-border/60 pb-4 last:border-0 last:pb-0">
                        <p className="text-sm">
                          <span className="font-medium">
                            {activity.actor_type === "client" ? "Klien" : "Kamu"}
                          </span>{" "}
                          <span className="text-muted-foreground">
                            {activityText(activity.action)}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {fromNow(activity.created_at)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
