import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  CircleDollarSign,
  Download,
  FileText,
  GitPullRequest,
  LayoutDashboard,
  Link2,
  MessageSquareText,
  Pencil,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getProjectDetail } from "@/lib/data";
import { getSignedUrls } from "@/lib/portal";
import { daysUntil, formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ProjectStatusBadge } from "@/components/status-badge";
import { DeleteProjectButton } from "@/components/delete-project-button";
import { OverviewTab } from "./tabs/overview";
import { ScopeTab } from "./tabs/scope";
import { RevisionsTab } from "./tabs/revisions";
import { ChangesTab } from "./tabs/changes";
import { FinanceTab } from "./tabs/finance";
import { PortalTab } from "./tabs/portal";
import { ActivityTab } from "./tabs/activity";

export const metadata: Metadata = { title: "Detail proyek" };

const tabs = [
  { value: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { value: "scope", label: "Scope", icon: FileText },
  { value: "revisions", label: "Revisi", icon: MessageSquareText },
  { value: "changes", label: "Change request", icon: GitPullRequest },
  { value: "finance", label: "Keuangan", icon: CircleDollarSign },
  { value: "portal", label: "Portal klien", icon: Link2 },
  { value: "activity", label: "Aktivitas", icon: Activity },
];

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    tab?: string;
    invite?: string;
    error?: string;
    created?: string;
    saved?: string;
    updated?: string;
    analyzed?: string;
    paid?: string;
    revoked?: string;
  }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { workspace } = await requireUser();
  const detail = await getProjectDetail(id, workspace.id);

  if (!detail) notFound();

  const { project, currentScope, revisions, financials } = detail;
  const activeTab = tabs.some((tab) => tab.value === query.tab)
    ? (query.tab as string)
    : "overview";
  const days = daysUntil(project.deadline);

  const attachmentPaths = revisions.flatMap((revision) =>
    (revision.attachments ?? []).map((attachment) => attachment.path),
  );
  const signedUrls = await getSignedUrls(attachmentPaths);

  const message =
    query.created === "1"
      ? "Proyek dan scope awal berhasil dibuat."
      : query.saved === "1"
        ? "Perubahan berhasil disimpan."
        : query.updated === "1"
          ? "Status berhasil diperbarui."
          : query.analyzed === "1"
            ? "Analisis AI berhasil diperbarui."
            : query.paid === "1"
              ? "Invoice ditandai lunas dan pembayaran tercatat."
              : query.revoked === "1"
                ? "Link portal berhasil dicabut."
                : null;

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3">
          <Link href="/projects">
            <ArrowLeft />
            Semua proyek
          </Link>
        </Button>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {project.name}
              </h1>
              <ProjectStatusBadge status={project.status} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {project.client?.name ?? "Tanpa klien"}
              {project.client?.company ? ` · ${project.client.company}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-1">
              <Button asChild variant="ghost" size="sm">
                <Link
                  href={`/api/documents/agreement?project=${project.id}`}
                  prefetch={false}
                  target="_blank"
                >
                  <FileText />
                  Agreement
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link
                  href={`/api/documents/revisions?project=${project.id}`}
                  prefetch={false}
                >
                  <Download />
                  Revisi CSV
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link
                  href={`/api/documents/changes?project=${project.id}`}
                  prefetch={false}
                >
                  <Download />
                  Change CSV
                </Link>
              </Button>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/projects/${project.id}/edit`}>
                <Pencil />
                Edit
              </Link>
            </Button>
            <DeleteProjectButton projectId={project.id} />
          </div>
        </div>
      </div>

      {query.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {query.error}
        </div>
      ) : null}
      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarClock className="size-3.5" />
              Deadline
            </p>
            <p className="mt-1 text-sm font-semibold">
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
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Nilai proyek</p>
            <p className="mt-1 text-sm font-semibold">
              {formatCurrency(financials?.total_value ?? project.budget, workspace.currency)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatCurrency(financials?.outstanding ?? 0, workspace.currency)} belum
              dibayar
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Revisi</p>
            <p className="mt-1 text-sm font-semibold">
              {revisions.length} / {currentScope?.revision_limit ?? 0}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {Math.max((currentScope?.revision_limit ?? 0) - revisions.length, 0)} sisa
              kuota
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">{project.progress}%</span>
            </div>
            <Progress value={project.progress} className="mt-2" />
            <p className="mt-2 text-xs text-muted-foreground">
              {detail.changeRequests.filter((change) => change.status === "pending").length}{" "}
              change request pending
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="overflow-x-auto border-b border-border">
        <nav className="flex min-w-max gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.value;
            return (
              <Link
                key={tab.value}
                href={`/projects/${project.id}?tab=${tab.value}`}
                className={
                  active
                    ? "flex items-center gap-2 border-b-2 border-primary px-3 py-2.5 text-sm font-medium text-primary"
                    : "flex items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                }
              >
                <tab.icon className="size-4" />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {activeTab === "overview" ? (
        <OverviewTab detail={detail} currency={workspace.currency} />
      ) : null}
      {activeTab === "scope" ? (
        <ScopeTab detail={detail} currency={workspace.currency} />
      ) : null}
      {activeTab === "revisions" ? (
        <RevisionsTab detail={detail} signedUrls={signedUrls} />
      ) : null}
      {activeTab === "changes" ? (
        <ChangesTab detail={detail} currency={workspace.currency} />
      ) : null}
      {activeTab === "finance" ? (
        <FinanceTab detail={detail} currency={workspace.currency} />
      ) : null}
      {activeTab === "portal" ? (
        <PortalTab detail={detail} inviteToken={query.invite} />
      ) : null}
      {activeTab === "activity" ? <ActivityTab detail={detail} /> : null}
    </div>
  );
}
