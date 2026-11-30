import { Activity, Bot, User, Users } from "lucide-react";
import type { ProjectDetail } from "@/lib/types";
import { formatDate, fromNow } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const labels: Record<string, string> = {
  "project.created": "Proyek dibuat",
  "project.updated": "Proyek diperbarui",
  "project.status_changed": "Status proyek diubah",
  "scope.version_created": "Versi scope baru dibuat",
  "revision.created": "Revisi ditambahkan",
  "revision.analyzed": "Revisi dianalisis AI",
  "revision.status_changed": "Status revisi diubah",
  "revision.client_approved": "Revisi disetujui klien",
  "revision.client_rejected": "Revisi ditolak klien",
  "change_request.created": "Change request dibuat",
  "change_request.approved": "Change request disetujui",
  "change_request.rejected": "Change request ditolak",
  "change_request.client_approved": "Change request disetujui klien",
  "change_request.client_rejected": "Change request ditolak klien",
  "invoice.created": "Invoice dibuat",
  "invoice.paid": "Invoice ditandai lunas",
  "portal.invite_created": "Link portal dibuat",
  "portal.invite_revoked": "Link portal dicabut",
  "scope.approved": "Scope disetujui klien",
};

export function ActivityTab({ detail }: { detail: ProjectDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="size-4 text-muted-foreground" />
          Audit log
        </CardTitle>
      </CardHeader>
      <CardContent>
        {detail.activities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
            <Activity className="mx-auto size-5 text-muted-foreground" />
            <p className="mt-2 text-sm font-medium">Belum ada aktivitas</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Setiap perubahan penting akan tercatat di sini.
            </p>
          </div>
        ) : (
          <ol className="relative space-y-5 border-l border-border pl-5">
            {detail.activities.map((activity) => (
              <li key={activity.id} className="relative">
                <span className="absolute -left-[26px] top-0.5 inline-flex size-3 items-center justify-center rounded-full border-2 border-background bg-pine-400" />
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">
                    {labels[activity.action] ??
                      activity.action.replaceAll("_", " ").replaceAll(".", " ")}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    {activity.actor_type === "client" ? (
                      <Users className="size-3" />
                    ) : activity.actor_type === "system" ? (
                      <Bot className="size-3" />
                    ) : (
                      <User className="size-3" />
                    )}
                    {activity.actor_type === "client" ? "Klien" : "Kamu"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDate(activity.created_at, "d MMM yyyy HH:mm")} ·{" "}
                  {fromNow(activity.created_at)}
                </p>
                {Object.keys(activity.metadata ?? {}).length > 0 ? (
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
                    {JSON.stringify(activity.metadata, null, 2)}
                  </pre>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
