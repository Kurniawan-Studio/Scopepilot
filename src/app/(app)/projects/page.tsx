import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  FolderKanban,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getProjects } from "@/lib/data";
import { daysUntil, formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/empty-state";
import { ProjectStatusBadge } from "@/components/status-badge";

export const metadata: Metadata = { title: "Proyek" };

const filters = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "on_hold", label: "Ditahan" },
  { value: "completed", label: "Selesai" },
  { value: "draft", label: "Draft" },
  { value: "archived", label: "Arsip" },
];

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; deleted?: string }>;
}) {
  const params = await searchParams;
  const { workspace } = await requireUser();
  const projects = await getProjects(workspace.id, {
    q: params.q,
    status: params.status,
  });
  const activeStatus = params.status ?? "all";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Proyek</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Semua kesepakatan, deadline, dan progres klien dalam satu daftar.
          </p>
        </div>
        <Button asChild>
          <Link href="/projects/new">
            <Plus />
            Proyek baru
          </Link>
        </Button>
      </div>

      {params.deleted === "1" ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Proyek berhasil dihapus.
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {filters.map((filter) => {
            const query = new URLSearchParams();
            if (params.q) query.set("q", params.q);
            if (filter.value !== "all") query.set("status", filter.value);
            const href = query.toString() ? `/projects?${query}` : "/projects";
            const active = activeStatus === filter.value;
            return (
              <Link
                key={filter.value}
                href={href}
                className={
                  active
                    ? "whitespace-nowrap rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-white"
                    : "whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                }
              >
                {filter.label}
              </Link>
            );
          })}
        </div>

        <form className="flex flex-1 gap-2 lg:max-w-md" action="/projects">
          {activeStatus !== "all" ? (
            <input type="hidden" name="status" value={activeStatus} />
          ) : null}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={params.q}
              placeholder="Cari proyek atau deskripsi…"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline" size="icon" aria-label="Cari">
            <SlidersHorizontal />
          </Button>
        </form>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={params.q ? "Tidak ada proyek yang cocok" : "Belum ada proyek"}
          description={
            params.q
              ? "Coba kata kunci lain atau hapus filter status."
              : "Buat proyek pertama untuk mulai menyusun scope, mengirim portal klien, dan melacak revisi."
          }
          action={
            <Button asChild>
              <Link href="/projects/new">
                <Plus />
                Buat proyek
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const days = daysUntil(project.deadline);
            return (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="group flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{project.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {project.client?.name ?? "Tanpa klien"}
                    </p>
                  </div>
                  <ProjectStatusBadge status={project.status} />
                </div>

                <p className="mt-3 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                  {project.description ?? "Belum ada deskripsi."}
                </p>

                <div className="mt-4 flex items-center gap-3">
                  <Progress value={project.progress} className="h-1.5" />
                  <span className="w-9 text-right text-xs font-medium text-muted-foreground">
                    {project.progress}%
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-muted/70 p-2.5">
                    <p className="text-muted-foreground">Nilai</p>
                    <p className="mt-0.5 font-semibold">
                      {formatCurrency(project.budget, workspace.currency, {
                        compact: true,
                      })}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/70 p-2.5">
                    <p className="text-muted-foreground">Deadline</p>
                    <p className="mt-0.5 flex items-center gap-1 font-semibold">
                      <CalendarClock className="size-3" />
                      {formatDate(project.deadline, "d MMM")}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                  <span>
                    {days === null
                      ? "Tanpa deadline"
                      : days < 0
                        ? `Lewat ${Math.abs(days)} hari`
                        : days === 0
                          ? "Jatuh tempo hari ini"
                          : `${days} hari lagi`}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                    Buka
                    <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Menampilkan {projects.length} proyek
          {params.q ? ` untuk “${params.q}”` : ""}.
        </span>
        {activeStatus !== "all" ? (
          <Badge variant="secondary">
            Filter: {filters.find((item) => item.value === activeStatus)?.label}
          </Badge>
        ) : null}
      </div>
    </div>
  );
}
