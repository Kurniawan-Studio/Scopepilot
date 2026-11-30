import {
  ArrowRight,
  CalendarPlus,
  CircleDollarSign,
  GitPullRequest,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import type { ProjectDetail } from "@/lib/types";
import {
  createChangeRequest,
  resolveChangeRequest,
} from "@/lib/actions/projects";
import { formatCurrency, formatDate, fromNow } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import { ChangeRequestStatusBadge } from "@/components/status-badge";

export function ChangesTab({
  detail,
  currency,
}: {
  detail: ProjectDetail;
  currency: string;
}) {
  const { project, changeRequests, analyses } = detail;
  const approved = changeRequests.filter((change) => change.status === "approved");
  const pending = changeRequests.filter((change) => change.status === "pending");

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">Menunggu persetujuan</p>
            <p className="mt-1 text-2xl font-semibold text-amber-600">{pending.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">Disetujui</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-600">{approved.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">Nilai tambahan disetujui</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatCurrency(
                approved.reduce(
                  (sum, change) => sum + Number(change.additional_cost),
                  0,
                ),
                currency,
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitPullRequest className="size-4 text-pine-600" />
            Buat change request
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createChangeRequest} className="grid gap-4">
            <input type="hidden" name="project_id" value={project.id} />
            <div className="space-y-2">
              <Label htmlFor="change_title">Judul</Label>
              <Input
                id="change_title"
                name="title"
                placeholder="Tambah halaman pricing + payment gateway"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="change_description">Deskripsi pekerjaan</Label>
              <Textarea
                id="change_description"
                name="description"
                rows={3}
                placeholder="Apa yang akan dikerjakan, berapa halaman, integrasi apa."
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="additional_cost">Biaya tambahan</Label>
                <Input
                  id="additional_cost"
                  name="additional_cost"
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="4500000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deadline_days">Tambahan deadline (hari)</Label>
                <Input
                  id="deadline_days"
                  name="deadline_days"
                  type="number"
                  min="0"
                  max="365"
                  defaultValue="0"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <SubmitButton pendingLabel="Menyimpan…">
                <Sparkles />
                Simpan & analisis AI
              </SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {changeRequests.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
                <GitPullRequest className="mx-auto size-5 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium">Belum ada change request</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Permintaan di luar scope bisa diajukan sebagai change request berbayar.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          changeRequests.map((change) => {
            const analysis = analyses.find((item) => item.subject_id === change.id);
            return (
              <Card key={change.id}>
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-sm">{change.title}</CardTitle>
                      <ChangeRequestStatusBadge status={change.status} />
                      {change.status === "pending" ? (
                        <Badge variant="warning">Menunggu klien</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(change.created_at, "d MMM yyyy HH:mm")} ·{" "}
                      {fromNow(change.created_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">
                      +{formatCurrency(change.additional_cost, currency)}
                    </p>
                    {change.deadline_days > 0 ? (
                      <p className="mt-0.5 flex items-center justify-end gap-1 text-xs text-muted-foreground">
                        <CalendarPlus className="size-3" />
                        +{change.deadline_days} hari
                      </p>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="whitespace-pre-line text-sm text-muted-foreground">
                    {change.description ?? "Tanpa deskripsi."}
                  </p>

                  {analysis ? (
                    <div className="rounded-xl border border-pine-100 bg-pine-50/50 p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-pine-900">
                        <Sparkles className="size-3.5" />
                        Analisis AI
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-pine-900/80">
                        {analysis.summary}
                      </p>
                      <p className="mt-2 text-xs font-medium text-pine-900">
                        Rekomendasi: {analysis.recommendation}
                      </p>
                    </div>
                  ) : null}

                  {change.status === "pending" ? (
                    <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                      <form action={resolveChangeRequest}>
                        <input type="hidden" name="project_id" value={project.id} />
                        <input type="hidden" name="change_id" value={change.id} />
                        <input type="hidden" name="status" value="approved" />
                        <SubmitButton pendingLabel="Menyetujui…">
                          Setujui
                          <ArrowRight />
                        </SubmitButton>
                      </form>
                      <form action={resolveChangeRequest}>
                        <input type="hidden" name="project_id" value={project.id} />
                        <input type="hidden" name="change_id" value={change.id} />
                        <input type="hidden" name="status" value="rejected" />
                        <SubmitButton variant="outline" pendingLabel="Menolak…">
                          Tolak
                        </SubmitButton>
                      </form>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <TriangleAlert className="size-3.5" />
                        Klien juga bisa menyetujui lewat portal.
                      </p>
                    </div>
                  ) : (
                    <p className="flex items-center gap-1.5 border-t border-border pt-4 text-xs text-muted-foreground">
                      <CircleDollarSign className="size-3.5" />
                      {change.status === "approved"
                        ? "Tambahan biaya sudah masuk ke nilai proyek."
                        : "Change request ditolak dan tidak ditagihkan."}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
