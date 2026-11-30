import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getInvoiceDetail } from "@/lib/data";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { InvoiceStatusBadge } from "@/components/status-badge";
import { PrintButton } from "@/components/print-button";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Invoice" };

export default async function InvoicePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { workspace } = await requireUser();
  const detail = await getInvoiceDetail(id, workspace.id);

  if (!detail) notFound();

  const { invoice, project } = detail;
  const client = project.client;
  const payments = invoice.payments ?? [];
  const paid = invoice.status === "paid";
  const balance = paid ? 0 : Number(invoice.amount);

  return (
    <div className="min-h-screen bg-muted/40 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between gap-3 px-4 print:hidden">
        <Button asChild variant="outline" size="sm">
          <Link href={`/projects/${project.id}?tab=finance`}>
            <ArrowLeft />
            Kembali ke proyek
          </Link>
        </Button>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-3xl bg-white p-8 shadow-sm print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b border-border pb-6">
          <div>
            <Logo href="/dashboard" />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted-foreground">
              {detail.workspace.name} · Invoice untuk pekerjaan freelance.
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Invoice
            </p>
            <p className="mt-1 text-lg font-semibold">{invoice.number}</p>
            <div className="mt-2 flex justify-end">
              <InvoiceStatusBadge status={invoice.status} />
            </div>
          </div>
        </header>

        <section className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Ditagihkan oleh
            </p>
            <p className="mt-2 text-sm font-semibold">{detail.workspace.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Melalui ScopePilot
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Ditagihkan kepada
            </p>
            <p className="mt-2 text-sm font-semibold">
              {client?.name ?? "Klien"}
            </p>
            {client?.company ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{client.company}</p>
            ) : null}
            {client?.email ? (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                <Mail className="size-3" />
                {client.email}
              </p>
            ) : null}
          </div>
        </section>

        <section className="grid gap-3 rounded-xl bg-muted/60 p-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Tanggal terbit</p>
            <p className="mt-0.5 font-medium">
              {formatDate(invoice.issued_at, "d MMMM yyyy")}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Jatuh tempo</p>
            <p className="mt-0.5 font-medium">
              {formatDate(invoice.due_date, "d MMMM yyyy")}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Proyek</p>
            <p className="mt-0.5 font-medium">{project.name}</p>
          </div>
        </section>

        <section className="mt-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 font-semibold">Deskripsi</th>
                <th className="py-2 text-right font-semibold">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border/70">
                <td className="py-4">
                  <p className="font-medium">{project.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {invoice.notes ?? "Pembayaran jasa sesuai kesepakatan proyek."}
                  </p>
                </td>
                <td className="py-4 text-right font-medium">
                  {formatCurrency(invoice.amount, detail.workspace.currency)}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td className="pt-4 text-right text-sm font-medium">Total</td>
                <td className="pt-4 text-right text-base font-semibold">
                  {formatCurrency(invoice.amount, detail.workspace.currency)}
                </td>
              </tr>
              {paid ? (
                <tr>
                  <td className="pt-1 text-right text-xs text-emerald-700">
                    Sudah dibayar
                  </td>
                  <td className="pt-1 text-right text-xs text-emerald-700">
                    -{formatCurrency(invoice.amount, detail.workspace.currency)}
                  </td>
                </tr>
              ) : null}
              <tr>
                <td className="pt-2 text-right text-sm font-semibold">Sisa tagihan</td>
                <td className="pt-2 text-right text-base font-bold">
                  {formatCurrency(balance, detail.workspace.currency)}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>

        {payments.length > 0 ? (
          <section className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Riwayat pembayaran
            </p>
            <div className="mt-2 space-y-1.5">
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-emerald-600" />
                    {formatDate(payment.paid_at, "d MMM yyyy")} ·{" "}
                    {payment.method ?? "Transfer"}
                  </span>
                  <span className="font-medium">
                    {formatCurrency(payment.amount, detail.workspace.currency)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {paid ? (
          <p className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="size-4" />
            Invoice ini sudah lunas
            {invoice.paid_at ? ` pada ${formatDate(invoice.paid_at, "d MMMM yyyy")}` : ""}.
          </p>
        ) : (
          <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Mohon lakukan pembayaran sebelum{" "}
            {formatDate(invoice.due_date, "d MMMM yyyy")}. Cantumkan nomor invoice{" "}
            {invoice.number} pada keterangan transfer.
          </p>
        )}

        <footer className="mt-10 border-t border-border pt-4 text-xs text-muted-foreground">
          <p>Terima kasih atas kepercayaan dan kerja samanya.</p>
          <p className="mt-1">
            Invoice dibuat dengan ScopePilot · {detail.workspace.name}
          </p>
        </footer>
      </article>
    </div>
  );
}
