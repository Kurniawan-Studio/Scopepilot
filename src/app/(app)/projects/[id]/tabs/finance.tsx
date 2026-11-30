import Link from "next/link";
import { CheckCircle2, CircleDollarSign, FileText, Plus, Printer } from "lucide-react";
import type { ProjectDetail } from "@/lib/types";
import { createInvoice, markInvoicePaid } from "@/lib/actions/projects";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import { InvoiceStatusBadge } from "@/components/status-badge";

export function FinanceTab({
  detail,
  currency,
}: {
  detail: ProjectDetail;
  currency: string;
}) {
  const { project, invoices, financials } = detail;
  const original = Number(financials?.original_price ?? project.budget);
  const additional = Number(financials?.additional_charges ?? 0);
  const total = Number(financials?.total_value ?? original);
  const paid = Number(financials?.paid_amount ?? 0);
  const outstanding = Number(financials?.outstanding ?? total - paid);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Nilai scope", value: original, tone: "" },
          { label: "Tambahan", value: additional, tone: "text-emerald-600" },
          { label: "Total proyek", value: total, tone: "" },
          { label: "Dibayar", value: paid, tone: "text-emerald-600" },
          { label: "Sisa", value: outstanding, tone: "text-amber-600" },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="pt-6">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className={`mt-1 text-lg font-semibold ${item.tone}`}>
                {formatCurrency(item.value, currency)}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Invoice</CardTitle>
            <BadgeCount count={invoices.length} />
          </CardHeader>
          <CardContent>
            {invoices.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
                <FileText className="mx-auto size-5 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium">Belum ada invoice</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Buat invoice pertama dari form di samping.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {invoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    className="rounded-xl border border-border p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold">{invoice.number}</p>
                          <InvoiceStatusBadge status={invoice.status} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Terbit {formatDate(invoice.issued_at, "d MMM yyyy")} · Jatuh
                          tempo {formatDate(invoice.due_date, "d MMM yyyy")}
                        </p>
                        {invoice.notes ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {invoice.notes}
                          </p>
                        ) : null}
                      </div>
                      <p className="text-sm font-semibold">
                        {formatCurrency(invoice.amount, currency)}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/invoices/${invoice.id}/print`} target="_blank">
                          <Printer />
                          Cetak
                        </Link>
                      </Button>
                      {invoice.status !== "paid" && invoice.status !== "void" ? (
                        <form action={markInvoicePaid}>
                          <input type="hidden" name="project_id" value={project.id} />
                          <input type="hidden" name="invoice_id" value={invoice.id} />
                          <SubmitButton variant="outline" pendingLabel="Memproses…">
                            <CheckCircle2 />
                            Tandai lunas
                          </SubmitButton>
                        </form>
                      ) : invoice.status === "paid" ? (
                        <p className="flex items-center gap-1.5 text-xs text-emerald-700">
                          <CheckCircle2 className="size-3.5" />
                          Lunas {formatDate(invoice.paid_at, "d MMM yyyy")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="size-4 text-pine-600" />
              Invoice baru
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createInvoice} className="grid gap-4">
              <input type="hidden" name="project_id" value={project.id} />
              <div className="space-y-2">
                <Label htmlFor="amount">Nominal</Label>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  min="1"
                  step="1000"
                  defaultValue={outstanding > 0 ? outstanding : total}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="due_date">Jatuh tempo</Label>
                <Input id="due_date" name="due_date" type="date" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Catatan</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  placeholder="DP 50%, pelunasan, atau keterangan lain."
                />
              </div>
              <SubmitButton pendingLabel="Membuat invoice…">
                <CircleDollarSign />
                Buat invoice
              </SubmitButton>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function BadgeCount({ count }: { count: number }) {
  return (
    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
      {count} invoice
    </span>
  );
}
