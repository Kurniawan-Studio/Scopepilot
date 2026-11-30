import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Link2,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import type { ProjectDetail } from "@/lib/types";
import { createInvite, revokeInvite } from "@/lib/actions/projects";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import { CopyButton } from "@/components/copy-button";

export function PortalTab({
  detail,
  inviteToken,
}: {
  detail: ProjectDetail;
  inviteToken?: string;
}) {
  const { project, invites } = detail;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const inviteUrl = inviteToken ? `${baseUrl}/portal/${inviteToken}` : null;

  return (
    <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        {inviteUrl ? (
          <Card className="border-emerald-200 bg-emerald-50/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-emerald-900">
                <CheckCircle2 className="size-4" />
                Link portal berhasil dibuat
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-emerald-900/80">
                Link ini hanya ditampilkan sekali. Salin dan kirim ke klien sekarang.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input readOnly value={inviteUrl} className="bg-white" />
                <CopyButton value={inviteUrl} />
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href={`/portal/${inviteToken}`} target="_blank">
                  <ExternalLink />
                  Buka portal
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="size-4 text-pine-600" />
              Buat link akses klien
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createInvite} className="grid gap-4 sm:grid-cols-[1fr_140px_auto] sm:items-end">
              <input type="hidden" name="project_id" value={project.id} />
              <div className="space-y-2">
                <Label htmlFor="invite_email">Email klien (opsional)</Label>
                <Input
                  id="invite_email"
                  name="email"
                  type="email"
                  defaultValue={project.client?.email ?? ""}
                  placeholder="hello@narastudio.id"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expires_days">Berlaku (hari)</Label>
                <Input
                  id="expires_days"
                  name="expires_days"
                  type="number"
                  min="1"
                  max="90"
                  defaultValue="14"
                />
              </div>
              <SubmitButton pendingLabel="Membuat…">
                <Link2 />
                Buat link
              </SubmitButton>
            </form>
            <p className="mt-3 text-xs text-muted-foreground">
              Token disimpan dalam bentuk hash. Link bisa dicabut kapan saja dan
              otomatis kedaluwarsa.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Riwayat link</CardTitle>
          </CardHeader>
          <CardContent>
            {invites.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
                <Link2 className="mx-auto size-5 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium">Belum ada link portal</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Buat link pertama untuk memberi klien akses ke proyek ini.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {invites.map((invite) => {
                  const expired = new Date(invite.expires_at).getTime() < Date.now();
                  const revoked = Boolean(invite.revoked_at);
                  const active = !expired && !revoked;
                  return (
                    <div
                      key={invite.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3.5"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {invite.email ?? "Link tanpa email"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Dibuat {formatDate(invite.created_at, "d MMM yyyy")} ·{" "}
                          {revoked
                            ? "Dicabut"
                            : expired
                              ? `Kedaluwarsa ${formatDate(invite.expires_at, "d MMM")}`
                              : `Berlaku sampai ${formatDate(invite.expires_at, "d MMM")}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={active ? "success" : "secondary"}>
                          {active ? (
                            <CheckCircle2 className="size-3" />
                          ) : revoked ? (
                            <Ban className="size-3" />
                          ) : (
                            <Clock3 className="size-3" />
                          )}
                          {active ? "Aktif" : revoked ? "Dicabut" : "Kedaluwarsa"}
                        </Badge>
                        {active ? (
                          <form action={revokeInvite}>
                            <input type="hidden" name="project_id" value={project.id} />
                            <input type="hidden" name="invite_id" value={invite.id} />
                            <SubmitButton variant="outline" pendingLabel="Mencabut…">
                              Cabut
                            </SubmitButton>
                          </form>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-emerald-600" />
              Yang bisa dilakukan klien
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>• Melihat scope, deliverables, dan progress proyek.</p>
            <p>• Menyetujui atau menolak scope agreement.</p>
            <p>• Mengirim revisi beserta lampiran.</p>
            <p>• Mengajukan permintaan tambahan.</p>
            <p>• Menyetujui atau menolak change request.</p>
            <p className="rounded-lg bg-muted/70 p-3 text-xs">
              Klien tidak perlu membuat akun. Semua akses divalidasi di server
              menggunakan token yang di-hash.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Link aktif</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total link</span>
              <span className="font-medium">{invites.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Aktif</span>
              <span className="font-medium text-emerald-600">
                {
                  invites.filter(
                    (invite) =>
                      !invite.revoked_at &&
                      new Date(invite.expires_at).getTime() > Date.now(),
                  ).length
                }
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Terakhir dipakai</span>
              <span className="font-medium">
                {invites.find((invite) => invite.last_used_at)
                  ? formatDate(
                      invites.find((invite) => invite.last_used_at)?.last_used_at,
                      "d MMM HH:mm",
                    )
                  : "Belum"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
