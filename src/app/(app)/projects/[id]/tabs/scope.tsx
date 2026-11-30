import {
  CheckCircle2,
  Clock3,
  FileText,
  History,
  ShieldCheck,
} from "lucide-react";
import type { ProjectDetail } from "@/lib/types";
import { saveScopeVersion } from "@/lib/actions/projects";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";

export function ScopeTab({
  detail,
  currency,
}: {
  detail: ProjectDetail;
  currency: string;
}) {
  const { project, currentScope, scopes } = detail;

  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Scope agreement</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Menyimpan perubahan akan membuat versi baru. Versi lama tetap tersimpan
              sebagai riwayat.
            </p>
          </div>
          {currentScope?.approved_at ? (
            <Badge variant="success">
              <ShieldCheck className="size-3" />
              Disetujui klien
            </Badge>
          ) : (
            <Badge variant="warning">Belum disetujui</Badge>
          )}
        </CardHeader>
        <CardContent>
          <form action={saveScopeVersion} className="grid gap-4">
            <input type="hidden" name="project_id" value={project.id} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="title">Judul scope</Label>
                <Input
                  id="title"
                  name="title"
                  defaultValue={currentScope?.title ?? "Scope v1"}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="original_price">Nilai scope</Label>
                <Input
                  id="original_price"
                  name="original_price"
                  type="number"
                  min="0"
                  step="1000"
                  defaultValue={currentScope?.original_price ?? project.budget}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="requirements">Requirements</Label>
              <Textarea
                id="requirements"
                name="requirements"
                rows={3}
                defaultValue={currentScope?.requirements ?? ""}
                placeholder="Apa yang harus dicapai?"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="deliverables">Deliverables</Label>
              <Textarea
                id="deliverables"
                name="deliverables"
                rows={3}
                defaultValue={currentScope?.deliverables ?? ""}
                placeholder="Apa saja output yang diberikan?"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="included_services">Termasuk (satu per baris)</Label>
                <Textarea
                  id="included_services"
                  name="included_services"
                  rows={6}
                  defaultValue={(currentScope?.included_services ?? []).join("\n")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="excluded_services">Tidak termasuk (satu per baris)</Label>
                <Textarea
                  id="excluded_services"
                  name="excluded_services"
                  rows={6}
                  defaultValue={(currentScope?.excluded_services ?? []).join("\n")}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="revision_limit">Batas revisi</Label>
                <Input
                  id="revision_limit"
                  name="revision_limit"
                  type="number"
                  min="0"
                  max="100"
                  defaultValue={currentScope?.revision_limit ?? 2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deadline">Deadline scope</Label>
                <Input
                  id="deadline"
                  name="deadline"
                  type="date"
                  defaultValue={currentScope?.deadline ?? project.deadline ?? ""}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                Versi saat ini: v{currentScope?.version ?? 0}
              </p>
              <SubmitButton pendingLabel="Menyimpan versi…">
                Simpan sebagai versi baru
              </SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4 text-muted-foreground" />
              Riwayat versi
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scopes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada scope.</p>
            ) : (
              <ol className="space-y-3">
                {scopes.map((scope) => (
                  <li
                    key={scope.id}
                    className="rounded-xl border border-border p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">
                          {scope.title}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            v{scope.version}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDate(scope.created_at, "d MMM yyyy HH:mm")}
                        </p>
                      </div>
                      {scope.is_current ? (
                        <Badge variant="default">Aktif</Badge>
                      ) : (
                        <Badge variant="secondary">Lama</Badge>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{formatCurrency(scope.original_price, currency)}</span>
                      <span>·</span>
                      <span>{scope.revision_limit} revisi</span>
                    </div>
                    {scope.approved_at ? (
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700">
                        <CheckCircle2 className="size-3.5" />
                        Disetujui {formatDate(scope.approved_at, "d MMM yyyy")}
                      </p>
                    ) : (
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700">
                        <Clock3 className="size-3.5" />
                        Menunggu persetujuan klien
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-4 text-muted-foreground" />
              Tips scope yang kuat
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>• Tulis deliverables yang bisa dihitung, bukan “desain keren”.</p>
            <p>• Cantumkan jumlah revisi dan apa yang dihitung sebagai satu revisi.</p>
            <p>• Daftarkan hal yang tidak termasuk, terutama copywriting dan maintenance.</p>
            <p>• Setiap tambahan pekerjaan harus punya change request tertulis.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
