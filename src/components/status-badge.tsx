import { Badge } from "@/components/ui/badge";
import type {
  AiVerdict,
  ChangeRequestStatus,
  InvoiceStatus,
  ProjectStatus,
  RevisionStatus,
} from "@/lib/types";

const projectLabels: Record<ProjectStatus, { label: string; variant: "default" | "secondary" | "success" | "warning" | "danger" | "info" }> = {
  draft: { label: "Draft", variant: "secondary" },
  active: { label: "Aktif", variant: "default" },
  on_hold: { label: "Ditahan", variant: "warning" },
  completed: { label: "Selesai", variant: "success" },
  archived: { label: "Arsip", variant: "secondary" },
};

const revisionLabels: Record<RevisionStatus, { label: string; variant: "default" | "secondary" | "success" | "warning" | "danger" | "info" }> = {
  pending: { label: "Menunggu", variant: "warning" },
  in_progress: { label: "Dikerjakan", variant: "info" },
  approved: { label: "Disetujui", variant: "success" },
  rejected: { label: "Ditolak", variant: "danger" },
  completed: { label: "Selesai", variant: "success" },
};

const changeLabels: Record<ChangeRequestStatus, { label: string; variant: "default" | "secondary" | "success" | "warning" | "danger" | "info" }> = {
  pending: { label: "Menunggu klien", variant: "warning" },
  approved: { label: "Disetujui", variant: "success" },
  rejected: { label: "Ditolak", variant: "danger" },
};

const invoiceLabels: Record<InvoiceStatus, { label: string; variant: "default" | "secondary" | "success" | "warning" | "danger" | "info" }> = {
  draft: { label: "Draft", variant: "secondary" },
  sent: { label: "Terkirim", variant: "info" },
  paid: { label: "Lunas", variant: "success" },
  overdue: { label: "Jatuh tempo", variant: "danger" },
  void: { label: "Void", variant: "secondary" },
};

const verdictLabels: Record<AiVerdict, { label: string; variant: "default" | "secondary" | "success" | "warning" | "danger" | "info" }> = {
  in_scope: { label: "Masuk scope", variant: "success" },
  out_of_scope: { label: "Di luar scope", variant: "danger" },
  unclear: { label: "Perlu review", variant: "warning" },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const item = projectLabels[status] ?? projectLabels.draft;
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function RevisionStatusBadge({ status }: { status: RevisionStatus }) {
  const item = revisionLabels[status] ?? revisionLabels.pending;
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function ChangeRequestStatusBadge({ status }: { status: ChangeRequestStatus }) {
  const item = changeLabels[status] ?? changeLabels.pending;
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const item = invoiceLabels[status] ?? invoiceLabels.draft;
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function AiVerdictBadge({ verdict }: { verdict: AiVerdict | null }) {
  if (!verdict) return <Badge variant="secondary">Belum dianalisis</Badge>;
  const item = verdictLabels[verdict];
  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export const statusLabels = {
  project: projectLabels,
  revision: revisionLabels,
  change: changeLabels,
  invoice: invoiceLabels,
};
