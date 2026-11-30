import { NextResponse, type NextRequest } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";

type DocumentKind = "agreement" | "revisions" | "changes" | "activity" | "finance";

const KINDS: DocumentKind[] = [
  "agreement",
  "revisions",
  "changes",
  "activity",
  "finance",
];

function escapeCsv(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function csv(rows: unknown[][], filename: string) {
  const body = rows
    .map((row) => row.map(escapeCsv).join(","))
    .join("\r\n");

  return new NextResponse(`\uFEFF${body}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

function htmlAgreement(input: {
  projectName: string;
  clientName: string;
  workspaceName: string;
  currency: string;
  scope: {
    title: string;
    version: number;
    requirements: string | null;
    deliverables: string | null;
    original_price: number;
    revision_limit: number;
    deadline: string | null;
    included_services: string[];
    excluded_services: string[];
    approved_at: string | null;
    approved_by_email: string | null;
  } | null;
  project: { budget: number; deadline: string | null };
}) {
  const scope = input.scope;
  const list = (items: string[]) =>
    items.length
      ? `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
      : "<p class=\"muted\">Belum diisi.</p>";

  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Agreement — ${escapeHtml(input.projectName)}</title>
<style>
  @page { size: A4; margin: 18mm; }
  * { box-sizing: border-box; }
  body { font-family: ui-sans-serif, system-ui, sans-serif; color: #171b19; background: #fff; margin: 0; padding: 40px 20px; }
  .page { max-width: 780px; margin: auto; }
  .top { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #135c47; padding-bottom: 14px; }
  .brand { font-size: 13px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #135c47; }
  .meta { font-size: 12px; color: #69736d; }
  h1 { font-family: Georgia, serif; font-size: 30px; margin: 28px 0 6px; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: .08em; margin: 28px 0 8px; color: #135c47; }
  p, li { font-size: 14px; line-height: 1.65; }
  ul { margin: 0; padding-left: 20px; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 22px; }
  .cell { border: 1px solid #dedfd9; border-radius: 8px; padding: 12px; }
  .cell span { display: block; font-size: 11px; color: #69736d; text-transform: uppercase; letter-spacing: .05em; }
  .cell strong { display: block; margin-top: 4px; font-size: 15px; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .box { border: 1px solid #dedfd9; border-radius: 8px; padding: 14px; }
  .box p { margin: 0 0 6px; }
  .muted { color: #69736d; }
  .sign { margin-top: 44px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
  .sign div { border-top: 1px solid #171b19; padding-top: 8px; font-size: 12px; color: #69736d; }
  .status { margin-top: 24px; padding: 12px 14px; border-left: 3px solid #135c47; background: #edf4ef; font-size: 13px; }
  button { position: fixed; right: 20px; bottom: 20px; background: #135c47; color: #fff; border: 0; border-radius: 8px; padding: 10px 16px; font-size: 13px; cursor: pointer; }
  @media print { button { display: none; } body { padding: 0; } }
</style></head>
<body><div class="page">
  <div class="top"><span class="brand">ScopePilot · Agreement</span><span class="meta">${escapeHtml(input.workspaceName)}</span></div>
  <h1>${escapeHtml(input.projectName)}</h1>
  <p class="muted">Kesepakatan kerja antara ${escapeHtml(input.workspaceName)} dan ${escapeHtml(input.clientName)}.</p>

  <div class="grid">
    <div class="cell"><span>Harga awal</span><strong>${formatCurrency(scope?.original_price ?? input.project.budget, input.currency)}</strong></div>
    <div class="cell"><span>Batas revisi</span><strong>${scope?.revision_limit ?? 0} putaran</strong></div>
    <div class="cell"><span>Deadline</span><strong>${formatDate(scope?.deadline ?? input.project.deadline, "d MMM yyyy")}</strong></div>
  </div>

  <h2>Versi scope</h2>
  <p>${scope ? `Dokumen ini merujuk pada ${escapeHtml(scope.title)}, versi ${scope.version}.` : "Scope belum tersedia."}</p>

  <h2>Requirements</h2>
  <p>${escapeHtml(scope?.requirements ?? "Belum diisi.")}</p>

  <h2>Deliverables</h2>
  <p>${escapeHtml(scope?.deliverables ?? "Belum diisi.")}</p>

  <h2>Layanan termasuk / tidak termasuk</h2>
  <div class="cols">
    <div class="box"><p><strong>Termasuk</strong></p>${list(scope?.included_services ?? [])}</div>
    <div class="box"><p><strong>Tidak termasuk</strong></p>${list(scope?.excluded_services ?? [])}</div>
  </div>

  <div class="status">
    ${
      scope?.approved_at
        ? `Disetujui pada ${formatDate(scope.approved_at, "d MMM yyyy HH:mm")} oleh ${escapeHtml(scope.approved_by_email ?? "klien")}.`
        : "Menunggu persetujuan klien melalui portal ScopePilot."
    }
  </div>

  <p class="muted" style="margin-top:24px;font-size:12px">
    Pekerjaan di luar daftar di atas memerlukan change request tertulis dan persetujuan biaya serta deadline sebelum dikerjakan.
  </p>

  <div class="sign">
    <div>Freelancer / ${escapeHtml(input.workspaceName)}</div>
    <div>Klien / ${escapeHtml(input.clientName)}</div>
  </div>
</div><button onclick="window.print()">Cetak / Simpan PDF</button></body></html>`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ kind: string }> },
) {
  const { kind } = await params;
  if (!KINDS.includes(kind as DocumentKind)) {
    return NextResponse.json({ error: "Jenis dokumen tidak dikenal." }, { status: 400 });
  }

  const session = await getSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const workspaceId = session.workspace.id;
  const currency = session.workspace.currency;
  const projectId = request.nextUrl.searchParams.get("project");

  if ((kind !== "activity" && kind !== "finance") && !projectId) {
    return NextResponse.json({ error: "Parameter project wajib diisi." }, { status: 400 });
  }

  if (projectId) {
    const { data: owned } = await supabase
      .from("projects")
      .select("id")
      .eq("id", projectId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    if (!owned) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const safeProjectId = projectId ?? "";
  const date = new Date().toISOString().slice(0, 10);

  if (kind === "agreement") {
    const [{ data: project }, { data: scope }] = await Promise.all([
      supabase
        .from("projects")
        .select("name, budget, deadline, client:clients(name)")
        .eq("id", safeProjectId)
        .eq("workspace_id", workspaceId)
        .maybeSingle(),
      supabase
        .from("scopes")
        .select("*")
        .eq("project_id", safeProjectId)
        .eq("is_current", true)
        .maybeSingle(),
    ]);

    if (!project) {
      return NextResponse.json({ error: "Proyek tidak ditemukan." }, { status: 404 });
    }

    const client = Array.isArray(project.client)
      ? project.client[0]
      : (project.client as { name?: string } | null);

    const page = htmlAgreement({
      projectName: project.name,
      clientName: client?.name ?? "Klien",
      workspaceName: session.workspace.name,
      currency,
      project: { budget: Number(project.budget), deadline: project.deadline },
      scope: scope
        ? {
            title: scope.title,
            version: Number(scope.version),
            requirements: scope.requirements,
            deliverables: scope.deliverables,
            original_price: Number(scope.original_price),
            revision_limit: Number(scope.revision_limit),
            deadline: scope.deadline,
            included_services: scope.included_services ?? [],
            excluded_services: scope.excluded_services ?? [],
            approved_at: scope.approved_at,
            approved_by_email: scope.approved_by_email,
          }
        : null,
    });

    return new NextResponse(page, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (kind === "revisions") {
    const { data } = await supabase
      .from("revisions")
      .select("title, description, status, requested_by, client_email, ai_verdict, ai_risk, is_billable, created_at, resolved_at")
      .eq("project_id", safeProjectId)
      .order("created_at", { ascending: false });

    return csv(
      [
        ["Judul", "Deskripsi", "Status", "Sumber", "Email klien", "Verdict AI", "Risiko", "Billable", "Dibuat", "Selesai"],
        ...(data ?? []).map((row) => [
          row.title,
          row.description,
          row.status,
          row.requested_by,
          row.client_email,
          row.ai_verdict,
          row.ai_risk,
          row.is_billable ? "Ya" : "Tidak",
          row.created_at,
          row.resolved_at,
        ]),
      ],
      `revisi-${safeProjectId.slice(0, 8)}-${date}.csv`,
    );
  }

  if (kind === "changes") {
    const { data } = await supabase
      .from("change_requests")
      .select("title, description, additional_cost, deadline_days, status, requested_by, created_at, resolved_at")
      .eq("project_id", safeProjectId)
      .order("created_at", { ascending: false });

    return csv(
      [
        ["Judul", "Deskripsi", "Biaya tambahan", "Tambah hari", "Status", "Sumber", "Dibuat", "Selesai"],
        ...(data ?? []).map((row) => [
          row.title,
          row.description,
          row.additional_cost,
          row.deadline_days,
          row.status,
          row.requested_by,
          row.created_at,
          row.resolved_at,
        ]),
      ],
      `change-request-${safeProjectId.slice(0, 8)}-${date}.csv`,
    );
  }

  if (kind === "activity") {
    const { data } = await supabase
      .from("activity_logs")
      .select("action, actor_type, project_id, metadata, created_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(1000);

    return csv(
      [
        ["Waktu", "Aksi", "Aktorn", "Project ID", "Metadata"],
        ...(data ?? []).map((row) => [
          row.created_at,
          row.action,
          row.actor_type,
          row.project_id,
          JSON.stringify(row.metadata ?? {}),
        ]),
      ],
      `audit-log-${date}.csv`,
    );
  }

  const [{ data: financials }, { data: projects }] = await Promise.all([
    supabase
      .from("project_financials")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("project_id"),
    supabase.from("projects").select("id, name").eq("workspace_id", workspaceId),
  ]);

  const names = new Map((projects ?? []).map((project) => [project.id, project.name]));

  return csv(
    [
      ["Proyek", "Harga awal", "Tambahan", "Total nilai", "Dibayar", "Outstanding"],
      ...(financials ?? []).map((row) => [
        names.get(row.project_id) ?? row.project_id,
        row.original_price,
        row.additional_charges,
        row.total_value,
        row.paid_amount,
        row.outstanding,
      ]),
    ],
    `laporan-keuangan-${date}.csv`,
  );
}
