import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Download,
  MessageSquareText,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAnalyticsData } from "@/lib/data";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatCard } from "@/components/stat-card";
import { ProjectStatusBadge } from "@/components/status-badge";
import { RevenueChart } from "@/components/charts/revenue-chart";
import { RevisionChart } from "@/components/charts/revision-chart";

export const metadata: Metadata = { title: "Analitik" };

export default async function AnalyticsPage() {
  const { workspace } = await requireUser();
  const data = await getAnalyticsData(workspace.id);

  const financialByProject = new Map(
    data.financials.map((row) => [row.project_id, row]),
  );
  const rankedProjects = [...data.projects]
    .map((project) => ({
      project,
      financials: financialByProject.get(project.id),
    }))
    .sort(
      (a, b) =>
        Number(b.financials?.total_value ?? b.project.budget) -
        Number(a.financials?.total_value ?? a.project.budget),
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Analitik
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kesehatan bisnis, margin, dan pola revisi dari seluruh proyek.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/api/export" prefetch={false}>
            <Download />
            Export JSON
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total nilai proyek"
          value={formatCurrency(data.totalValue, workspace.currency, { compact: true })}
          hint={`${formatCurrency(data.paidAmount, workspace.currency, {
            compact: true,
          })} sudah dibayar`}
          icon={Wallet}
          tone="pine"
        />
        <StatCard
          label="Piutang"
          value={formatCurrency(data.outstanding, workspace.currency, { compact: true })}
          hint="Sisa tagihan dari invoice"
          icon={CircleDollarSign}
          tone="amber"
        />
        <StatCard
          label="Rata-rata revisi"
          value={`${data.averageRevisions}×`}
          hint={`${data.totalRevisions} revisi dari ${data.totalProjects} proyek`}
          icon={MessageSquareText}
          tone="sky"
        />
        <StatCard
          label="Completion rate"
          value={`${data.completionRate}%`}
          hint={`${data.completed} dari ${data.totalProjects} proyek selesai`}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="size-4 text-pine-600" />
                Pendapatan 6 bulan
              </CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Berdasarkan invoice berstatus lunas.
              </p>
            </div>
            <Badge variant="success">
              {formatCurrency(data.paidAmount, workspace.currency, { compact: true })}
            </Badge>
          </CardHeader>
          <CardContent>
            <RevenueChart data={data.monthlyRevenue} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="size-4 text-pine-600" />
              Distribusi status revisi
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {data.pendingRevisions} revisi masih menunggu tindakan.
            </p>
          </CardHeader>
          <CardContent>
            <RevisionChart data={data.revisionsByStatus} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Performa per proyek</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Nilai kontrak, pembayaran, dan sisa tagihan.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/projects">
              Semua proyek
              <ArrowUpRight />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {rankedProjects.length === 0 ? (
            <p className="rounded-xl bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Belum ada data proyek untuk dianalisis.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Proyek</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Nilai</TableHead>
                  <TableHead className="text-right">Dibayar</TableHead>
                  <TableHead className="text-right">Sisa</TableHead>
                  <TableHead className="w-40">Progress</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rankedProjects.map(({ project, financials }) => {
                  const total = Number(financials?.total_value ?? project.budget);
                  const paid = Number(financials?.paid_amount ?? 0);
                  const outstanding = Number(financials?.outstanding ?? total - paid);
                  return (
                    <TableRow key={project.id}>
                      <TableCell>
                        <Link
                          href={`/projects/${project.id}`}
                          className="font-medium hover:text-primary"
                        >
                          {project.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {project.client?.name ?? "Tanpa klien"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <ProjectStatusBadge status={project.status} />
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(total, workspace.currency, { compact: true })}
                      </TableCell>
                      <TableCell className="text-right text-emerald-700">
                        {formatCurrency(paid, workspace.currency, { compact: true })}
                      </TableCell>
                      <TableCell className="text-right text-amber-700">
                        {formatCurrency(outstanding, workspace.currency, {
                          compact: true,
                        })}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={project.progress} className="h-1.5" />
                          <span className="w-8 text-right text-xs text-muted-foreground">
                            {project.progress}%
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Proyek selesai
            </p>
            <p className="mt-2 text-2xl font-semibold">{data.completed}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {data.completionRate}% dari total proyek
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Revisi pending
            </p>
            <p className="mt-2 text-2xl font-semibold text-amber-600">
              {data.pendingRevisions}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Perlu ditinjau atau dikerjakan
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Proyek aktif
            </p>
            <p className="mt-2 text-2xl font-semibold text-pine-600">
              {data.projects.filter((project) => project.status === "active").length}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Sedang dikerjakan saat ini
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
