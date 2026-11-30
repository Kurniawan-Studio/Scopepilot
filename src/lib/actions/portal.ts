"use server";

import { addDays, format, parseISO } from "date-fns";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { analyzeRequest } from "@/lib/ai";
import { logActivity, notifyWorkspaceOwner } from "@/lib/notify";
import { getPortalContext } from "@/lib/portal";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/server";
import { hashPortalToken } from "@/lib/tokens";
import type { Scope } from "@/lib/types";
import { safeFileName } from "@/lib/utils";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "application/zip",
  "text/plain",
];

function back(token: string, params: Record<string, string>): never {
  const search = new URLSearchParams(params);
  redirect(`/portal/${token}?${search.toString()}`);
}

async function guardPortal(token: string) {
  const allowed = await enforceRateLimit(`portal:${hashPortalToken(token)}`, {
    limit: 12,
    windowMs: 5 * 60 * 1000,
  });
  if (!allowed) {
    back(token, { error: "Terlalu banyak permintaan. Tunggu beberapa menit." });
  }
}

function refresh(token: string, projectId: string) {
  revalidatePath(`/portal/${token}`);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/dashboard");
  revalidatePath("/notifications");
}

function clientName(context: Awaited<ReturnType<typeof getPortalContext>>) {
  return (
    context?.project.client?.name ??
    context?.invite.email ??
    "Klien"
  );
}

export async function submitPortalRevision(token: string, formData: FormData) {
  await guardPortal(token);
  const context = await getPortalContext(token);
  if (!context) redirect("/portal/invalid");

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (title.length < 3) {
    back(token, { error: "Judul permintaan minimal 3 karakter." });
  }

  const admin = createAdminClient();
  const attachments: {
    name: string;
    path: string;
    size: number;
    type: string;
  }[] = [];

  for (const entry of formData.getAll("attachments")) {
    if (!(entry instanceof File) || entry.size === 0) continue;
    if (entry.size > MAX_FILE_SIZE) {
      back(token, { error: "Ukuran file maksimal 5 MB per file." });
    }
    if (!ALLOWED_TYPES.includes(entry.type)) {
      back(token, { error: "Tipe file tidak didukung. Gunakan gambar, PDF, ZIP, atau TXT." });
    }

    const path = `${context.workspace.id}/${context.project.id}/portal/${Date.now()}-${safeFileName(entry.name)}`;
    const { error } = await admin.storage
      .from("project-files")
      .upload(path, entry, { contentType: entry.type, upsert: false });

    if (!error) {
      attachments.push({
        name: entry.name,
        path,
        size: entry.size,
        type: entry.type,
      });
    }
  }

  const scope = context.currentScope as Scope | null;
  const analysis = await analyzeRequest({
    projectName: context.project.name,
    kind: "revision",
    requestTitle: title,
    requestDescription: description,
    scope,
    revisionCount: context.revisionCount,
  });

  const { data: revision, error } = await admin
    .from("revisions")
    .insert({
      project_id: context.project.id,
      scope_id: scope?.id ?? null,
      title,
      description: description || null,
      attachments,
      requested_by: "client",
      client_email:
        context.invite.email ?? context.project.client?.email ?? null,
      status: "pending",
      is_billable: analysis.verdict === "out_of_scope",
      ai_verdict: analysis.verdict,
      ai_risk: analysis.risk,
    })
    .select("id")
    .single();

  if (error || !revision) {
    back(token, { error: "Gagal mengirim permintaan. Coba lagi." });
  }

  await admin.from("ai_analyses").insert({
    project_id: context.project.id,
    subject_type: "revision",
    subject_id: revision.id,
    verdict: analysis.verdict,
    risk: analysis.risk,
    summary: analysis.summary,
    recommendation: analysis.recommendation,
    suggested_price: analysis.suggestedPrice,
    suggested_days: analysis.suggestedDays,
    raw: { source: analysis.source, channel: "portal" },
  });

  await logActivity({
    workspaceId: context.workspace.id,
    projectId: context.project.id,
    actorType: "client",
    action: "revision.created",
    metadata: { title, channel: "portal", verdict: analysis.verdict },
  });

  await notifyWorkspaceOwner(context.workspace.id, {
    type: "revision",
    title: `Permintaan baru dari ${clientName(context)}`,
    body:
      analysis.verdict === "out_of_scope"
        ? `${title} — terindikasi di luar scope, perlu change request.`
        : `${title} — menunggu review.`,
    link: `/projects/${context.project.id}?tab=revisions`,
  });

  refresh(token, context.project.id);
  redirect(`/portal/${token}?submitted=1#revisi`);
}

export async function approvePortalScope(token: string) {
  await guardPortal(token);
  const context = await getPortalContext(token);
  if (!context) redirect("/portal/invalid");

  const scope = context.currentScope;
  if (!scope) back(token, { error: "Scope belum tersedia untuk disetujui." });
  if (scope.approved_at) back(token, { error: "Scope ini sudah disetujui." });

  const admin = createAdminClient();
  const email =
    context.invite.email ?? context.project.client?.email ?? "klien portal";

  const { error } = await admin
    .from("scopes")
    .update({ approved_at: new Date().toISOString(), approved_by_email: email })
    .eq("id", scope.id);

  if (error) back(token, { error: "Gagal menyetujui scope. Coba lagi." });

  await logActivity({
    workspaceId: context.workspace.id,
    projectId: context.project.id,
    actorType: "client",
    action: "scope.approved",
    metadata: { scope_id: scope.id, version: scope.version, email },
  });

  await notifyWorkspaceOwner(context.workspace.id, {
    type: "approval",
    title: `Scope disetujui oleh ${clientName(context)}`,
    body: `${context.project.name} — scope v${scope.version} disetujui.`,
    link: `/projects/${context.project.id}?tab=scope`,
  });

  refresh(token, context.project.id);
  redirect(`/portal/${token}?approved=scope#scope`);
}

export async function respondPortalChangeRequest(
  token: string,
  formData: FormData,
) {
  await guardPortal(token);
  const context = await getPortalContext(token);
  if (!context) redirect("/portal/invalid");

  const changeId = String(formData.get("change_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!changeId || !["approved", "rejected"].includes(decision)) {
    back(token, { error: "Keputusan change request tidak valid." });
  }

  const admin = createAdminClient();
  const { data: change } = await admin
    .from("change_requests")
    .select("*")
    .eq("id", changeId)
    .eq("project_id", context.project.id)
    .maybeSingle();

  if (!change) back(token, { error: "Change request tidak ditemukan." });
  if (change.status !== "pending") {
    back(token, { error: "Change request ini sudah diputuskan." });
  }

  const { error } = await admin
    .from("change_requests")
    .update({ status: decision, resolved_at: new Date().toISOString() })
    .eq("id", changeId)
    .eq("project_id", context.project.id);

  if (error) back(token, { error: "Gagal menyimpan keputusan. Coba lagi." });

  if (decision === "approved" && Number(change.deadline_days) > 0) {
    const base = context.project.deadline
      ? parseISO(context.project.deadline)
      : new Date();
    const nextDeadline = format(
      addDays(base, Number(change.deadline_days)),
      "yyyy-MM-dd",
    );
    await admin
      .from("projects")
      .update({ deadline: nextDeadline })
      .eq("id", context.project.id);
  }

  await logActivity({
    workspaceId: context.workspace.id,
    projectId: context.project.id,
    actorType: "client",
    action: `change_request.${decision}`,
    metadata: {
      change_id: changeId,
      title: change.title,
      additional_cost: change.additional_cost,
    },
  });

  await notifyWorkspaceOwner(context.workspace.id, {
    type: "approval",
    title:
      decision === "approved"
        ? `Change request disetujui oleh ${clientName(context)}`
        : `Change request ditolak oleh ${clientName(context)}`,
    body: change.title,
    link: `/projects/${context.project.id}?tab=changes`,
  });

  refresh(token, context.project.id);
  redirect(
    `/portal/${token}?updated=change${decision === "approved" ? "&approved=change" : ""}#change-requests`,
  );
}

export async function submitPortalChangeRequest(
  token: string,
  formData: FormData,
) {
  await guardPortal(token);
  const context = await getPortalContext(token);
  if (!context) redirect("/portal/invalid");

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (title.length < 3) {
    back(token, { error: "Judul pekerjaan tambahan minimal 3 karakter." });
  }

  const admin = createAdminClient();
  const scope = context.currentScope as Scope | null;
  const analysis = await analyzeRequest({
    projectName: context.project.name,
    kind: "change_request",
    requestTitle: title,
    requestDescription: description,
    scope,
    revisionCount: context.revisionCount,
  });

  const { data: change, error } = await admin
    .from("change_requests")
    .insert({
      project_id: context.project.id,
      title,
      description: description || null,
      additional_cost: analysis.suggestedPrice ?? 0,
      deadline_days: analysis.suggestedDays ?? 0,
      status: "pending",
      requested_by: "client",
    })
    .select("id")
    .single();

  if (error || !change) {
    back(token, { error: "Gagal mengirim permintaan tambahan. Coba lagi." });
  }

  await admin.from("ai_analyses").insert({
    project_id: context.project.id,
    subject_type: "change_request",
    subject_id: change.id,
    verdict: analysis.verdict,
    risk: analysis.risk,
    summary: analysis.summary,
    recommendation: analysis.recommendation,
    suggested_price: analysis.suggestedPrice,
    suggested_days: analysis.suggestedDays,
    raw: { source: analysis.source, channel: "portal-client-request" },
  });

  await logActivity({
    workspaceId: context.workspace.id,
    projectId: context.project.id,
    actorType: "client",
    action: "change_request.created",
    metadata: { title, verdict: analysis.verdict },
  });

  await notifyWorkspaceOwner(context.workspace.id, {
    type: "approval",
    title: `Pekerjaan tambahan diusulkan oleh ${clientName(context)}`,
    body: `${title} — perlu estimasi dan persetujuan freelancer.`,
    link: `/projects/${context.project.id}?tab=changes`,
  });

  refresh(token, context.project.id);
  redirect(`/portal/${token}?submitted=change#change-requests`);
}
