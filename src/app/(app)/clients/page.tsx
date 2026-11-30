import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Building2, FolderKanban, Mail, StickyNote, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getClients } from "@/lib/data";
import { formatDate, initials } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { ProjectStatusBadge } from "@/components/status-badge";
import type { ProjectStatus } from "@/lib/types";
import { ClientFormDialog, DeleteClientButton } from "./client-form-dialog";

export const metadata: Metadata = { title: "Klien" };

export default async function ClientsPage() {
  const { workspace } = await requireUser();
  const clients = await getClients(workspace.id);
  const projectCount = clients.reduce((sum, client) => sum + client.projects.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Klien</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Direktori klien, kontak, dan proyek yang sedang berjalan.
          </p>
        </div>
        <ClientFormDialog />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 pt-5">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-pine-50 text-pine-600">
              <Users className="size-4" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Total klien</p>
              <p className="text-xl font-semibold">{clients.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-5">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <FolderKanban className="size-4" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Proyek terhubung</p>
              <p className="text-xl font-semibold">{projectCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-5">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Mail className="size-4" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Dengan email</p>
              <p className="text-xl font-semibold">
                {clients.filter((client) => client.email).length}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {clients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Belum ada klien"
          description="Tambahkan klien pertama, atau buat proyek baru dan isi data klien langsung dari form proyek."
          action={<ClientFormDialog />}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {clients.map((client) => (
            <Card key={client.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col pt-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-pine-100 text-sm font-semibold text-pine-700">
                      {initials(client.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{client.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {client.company ?? "Tanpa perusahaan"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <ClientFormDialog client={client} />
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                  {client.email ? (
                    <p className="flex items-center gap-2">
                      <Mail className="size-3.5" />
                      <a href={`mailto:${client.email}`} className="hover:text-foreground">
                        {client.email}
                      </a>
                    </p>
                  ) : (
                    <p className="flex items-center gap-2">
                      <Mail className="size-3.5" />
                      Email belum diisi
                    </p>
                  )}
                  <p className="flex items-center gap-2">
                    <Building2 className="size-3.5" />
                    Klien sejak {formatDate(client.created_at, "d MMM yyyy")}
                  </p>
                  {client.notes ? (
                    <p className="flex items-start gap-2">
                      <StickyNote className="mt-0.5 size-3.5 shrink-0" />
                      <span className="line-clamp-2">{client.notes}</span>
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    Proyek ({client.projects.length})
                  </p>
                  {client.projects.length === 0 ? (
                    <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                      Belum ada proyek.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-1.5">
                      {client.projects.slice(0, 3).map((project) => (
                        <Link
                          key={project.id}
                          href={`/projects/${project.id}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border px-2.5 py-1.5 text-xs transition-colors hover:bg-muted/50"
                        >
                          <span className="truncate">{project.name}</span>
                          <ProjectStatusBadge status={project.status as ProjectStatus} />
                        </Link>
                      ))}
                      {client.projects.length > 3 ? (
                        <p className="text-xs text-muted-foreground">
                          +{client.projects.length - 3} proyek lainnya
                        </p>
                      ) : null}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <Link
                    href={`/projects?q=${encodeURIComponent(client.name)}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Lihat proyek
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                  <DeleteClientButton client={client} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
