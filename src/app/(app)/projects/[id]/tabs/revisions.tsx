import {
  Bot,
  Paperclip,
  MessageSquareText,
  Plus,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import type { ProjectDetail } from "@/lib/types";
import {
  analyzeRevision,
  createRevision,
  updateRevisionStatus,
} from "@/lib/actions/projects";
import { formatDate, fromNow } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import { AiVerdictBadge, RevisionStatusBadge } from "@/components/status-badge";

export function RevisionsTab({
  detail,
  signedUrls,
}: {
  detail: ProjectDetail;
  signedUrls: Record<string, string>;
}) {
  const { project, currentScope, revisions, analyses } = detail;
  const limit = currentScope?.revision_limit ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">Total revisi</p>
            <p className="mt-1 text-2xl font-semibold">{revisions.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">Batas termasuk</p>
            <p className="mt-1 text-2xl font-semibold">{limit}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">Sisa kuota</p>
            <p
              className={
                limit - revisions.length <= 0
                  ? "mt-1 text-2xl font-semibold text-red-600"
                  : "mt-1 text-2xl font-semibold text-emerald-600"
              }
            >
              {Math.max(limit - revisions.length, 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="size-4 text-pine-600" />
            Tambah revisi manual
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createRevision} className="grid gap-4">
            <input type="hidden" name="project_id" value={project.id} />
            <div className="space-y-2">
              <Label htmlFor="revision_title">Judul revisi</Label>
              <Input
                id="revision_title"
                name="title"
                placeholder="Ganti copy hero section"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="revision_description">Deskripsi</Label>
              <Textarea
                id="revision_description"
                name="description"
                rows={3}
                placeholder="Detail perubahan yang diminta."
              />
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
        {revisions.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
                <MessageSquareText className="mx-auto size-5 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium">Belum ada revisi</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Kirim link portal ke klien agar mereka bisa mengajukan revisi sendiri.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          revisions.map((revision) => {
            const analysis = analyses.find(
              (item) => item.subject_id === revision.id,
            );
            return (
              <Card key={revision.id}>
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-sm">{revision.title}</CardTitle>
                      <RevisionStatusBadge status={revision.status} />
                      <AiVerdictBadge verdict={revision.ai_verdict} />
                      {revision.ai_risk === "high" ? (
                        <Badge variant="danger">
                          <TriangleAlert className="size-3" />
                          Risiko tinggi
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {revision.requested_by === "client" ? "Dari klien" : "Ditambahkan manual"}{" "}
                      · {formatDate(revision.created_at, "d MMM yyyy HH:mm")} ·{" "}
                      {fromNow(revision.created_at)}
                    </p>
                  </div>
                  <form action={analyzeRevision}>
                    <input type="hidden" name="project_id" value={project.id} />
                    <input type="hidden" name="revision_id" value={revision.id} />
                    <SubmitButton variant="outline" pendingLabel="Menganalisis…">
                      <Bot />
                      Analisis AI
                    </SubmitButton>
                  </form>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="whitespace-pre-line text-sm text-muted-foreground">
                    {revision.description ?? "Tanpa deskripsi."}
                  </p>

                  {revision.attachments.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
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

                  <form
                    action={updateRevisionStatus}
                    className="flex flex-wrap items-end gap-2 border-t border-border pt-4"
                  >
                    <input type="hidden" name="project_id" value={project.id} />
                    <input type="hidden" name="revision_id" value={revision.id} />
                    <div className="w-44 space-y-1.5">
                      <Label htmlFor={`status-${revision.id}`} className="text-xs">
                        Ubah status
                      </Label>
                      <Select
                        id={`status-${revision.id}`}
                        name="status"
                        defaultValue={revision.status}
                        className="h-9 text-xs"
                      >
                        <option value="pending">Menunggu</option>
                        <option value="in_progress">Dikerjakan</option>
                        <option value="approved">Disetujui</option>
                        <option value="rejected">Ditolak</option>
                        <option value="completed">Selesai</option>
                      </Select>
                    </div>
                    <Button type="submit" size="sm" variant="outline">
                      Simpan status
                    </Button>
                  </form>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
