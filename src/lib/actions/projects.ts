"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  changeRequestFormSchema,
  inviteFormSchema,
  invoiceFormSchema,
  projectFormSchema,
  revisionFormSchema,
  scopeFormSchema,
} from "@/lib/validation";
import { analyzeRequest } from "@/lib/ai";
import { logActivity } from "@/lib/notify";
import { createPortalToken, hashPortalToken } from "@/lib/tokens";
import { splitLines } from "@/lib/utils";
import type { ProjectStatus, Scope } from "@/lib/types";

function values(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

function fail(path: string, message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(message)}`);
}

async function assertProject(projectId: string, workspaceId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id, name")
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!data) throw new Error("Proyek tidak ditemukan.");
  return data as { id: string; name: string };
}

function refreshProject(projectId: string) {
  revalidatePath("/dashboard");
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/analytics");
}

export async function createProject(formData: FormData) {
  const { user, workspace } = await requireUser();
  const parsed = projectFormSchema.safeParse(values(formData));
  if (!parsed.success) {
    fail("/projects/new", parsed.error.issues[0]?.message ?? "Data proyek tidak valid.");
  }

  const scopeParsed = scopeFormSchema.safeParse({
    ...values(formData),
    title: "Scope v1",
    original_price: parsed.data.budget,
  });
  if (!scopeParsed.success) {
    fail("/projects/new", scopeParsed.error.issues[0]?.message ?? "Data scope tidak valid.");
  }

  const supabase = await createClient();
  let clientId: string | null = null;

  if (parsed.data.client_name) {
    if (parsed.data.client_email) {
      const { data: existing } = await supabase
        .from("clients")
        .select("id")
        .eq("workspace_id", workspace.id)
        .eq("email", parsed.data.client_email)
        .maybeSingle();
      clientId = existing?.id ?? null;
    }

    if (!clientId) {
      const { data: client, error: clientError } = await supabase
        .from("clients")
        .insert({
          workspace_id: workspace.id,
          name: parsed.data.client_name,
          email: parsed.data.client_email,
          company: parsed.data.client_company,
        })
        .select("id")
        .single();

      if (clientError) fail("/projects/new", clientError.message);
      clientId = client.id;
    }
  }

  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      workspace_id: workspace.id,
      client_id: clientId,
      name: parsed.data.name,
      description: parsed.data.description,
      status: parsed.data.status,
      budget: parsed.data.budget,
      deadline: parsed.data.deadline,
      progress: parsed.data.progress,
    })
    .select("id")
    .single();

  if (error || !project) fail("/projects/new", error?.message ?? "Gagal membuat proyek.");

  const { error: scopeError } = await supabase.from("scopes").insert({
    project_id: project.id,
    version: 1,
    title: scopeParsed.data.title,
    requirements: scopeParsed.data.requirements,
    deliverables: scopeParsed.data.deliverables,
    original_price: scopeParsed.data.original_price,
    revision_limit: scopeParsed.data.revision_limit,
    deadline: scopeParsed.data.deadline,
    included_services: splitLines(formData.get("included_services")),
    excluded_services: splitLines(formData.get("excluded_services")),
    is_current: true,
    created_by: user.id,
  });

  if (scopeError) fail("/projects/new", scopeError.message);

  await logActivity({
    workspaceId: workspace.id,
    projectId: project.id,
    actorId: user.id,
    action: "project.created",
    metadata: { name: parsed.data.name },
  });

  refreshProject(project.id);
  redirect(`/projects/${project.id}?tab=scope&created=1`);
}

export async function updateProject(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  const parsed = projectFormSchema.safeParse(values(formData));
  if (!parsed.success) {
    fail(`/projects/${projectId}/edit`, parsed.error.issues[0]?.message ?? "Data tidak valid.");
  }

  await assertProject(projectId, workspace.id);
  const supabase = await createClient();

  const { error } = await supabase
    .from("projects")
    .update({
      name: parsed.data.name,
      description: parsed.data.description,
      status: parsed.data.status,
      budget: parsed.data.budget,
      deadline: parsed.data.deadline,
      progress: parsed.data.progress,
    })
    .eq("id", projectId)
    .eq("workspace_id", workspace.id);

  if (error) fail(`/projects/${projectId}/edit`, error.message);

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "project.updated",
    metadata: { name: parsed.data.name },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?updated=1`);
}

export async function setProjectStatus(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  const status = String(formData.get("status") ?? "") as ProjectStatus;
  if (!["draft", "active", "on_hold", "completed", "archived"].includes(status)) {
    fail(`/projects/${projectId}`, "Status tidak valid.");
  }

  await assertProject(projectId, workspace.id);
  const supabase = await createClient();
  await supabase
    .from("projects")
    .update({ status })
    .eq("id", projectId)
    .eq("workspace_id", workspace.id);

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "project.status_changed",
    metadata: { status },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?updated=1`);
}

export async function deleteProject(formData: FormData) {
  const { workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  await assertProject(projectId, workspace.id);

  const supabase = await createClient();
  await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("workspace_id", workspace.id);

  revalidatePath("/dashboard");
  revalidatePath("/projects");
  redirect("/projects?deleted=1");
}

export async function saveScopeVersion(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  const project = await assertProject(projectId, workspace.id);

  const parsed = scopeFormSchema.safeParse(values(formData));
  if (!parsed.success) {
    fail(`/projects/${projectId}?tab=scope`, parsed.error.issues[0]?.message ?? "Data scope tidak valid.");
  }

  const supabase = await createClient();
  const { data: latest } = await supabase
    .from("scopes")
    .select("version")
    .eq("project_id", projectId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextVersion = (latest?.version ?? 0) + 1;

  await supabase
    .from("scopes")
    .update({ is_current: false })
    .eq("project_id", projectId)
    .eq("is_current", true);

  const { error } = await supabase.from("scopes").insert({
    project_id: projectId,
    version: nextVersion,
    title: parsed.data.title,
    requirements: parsed.data.requirements,
    deliverables: parsed.data.deliverables,
    original_price: parsed.data.original_price,
    revision_limit: parsed.data.revision_limit,
    deadline: parsed.data.deadline,
    included_services: splitLines(formData.get("included_services")),
    excluded_services: splitLines(formData.get("excluded_services")),
    is_current: true,
    created_by: user.id,
  });

  if (error) fail(`/projects/${projectId}?tab=scope`, error.message);

  await supabase
    .from("projects")
    .update({ budget: parsed.data.original_price, deadline: parsed.data.deadline })
    .eq("id", projectId)
    .eq("workspace_id", workspace.id);

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "scope.version_created",
    metadata: { version: nextVersion, project: project.name },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=scope&saved=1`);
}

export async function createRevision(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  await assertProject(projectId, workspace.id);

  const parsed = revisionFormSchema.safeParse(values(formData));
  if (!parsed.success) {
    fail(`/projects/${projectId}?tab=revisions`, parsed.error.issues[0]?.message ?? "Data revisi tidak valid.");
  }

  const supabase = await createClient();
  const [{ data: project }, { data: scope }, { count }] = await Promise.all([
    supabase.from("projects").select("name").eq("id", projectId).maybeSingle(),
    supabase
      .from("scopes")
      .select("*")
      .eq("project_id", projectId)
      .eq("is_current", true)
      .maybeSingle(),
    supabase
      .from("revisions")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId),
  ]);

  const analysis = await analyzeRequest({
    projectName: project?.name ?? "Proyek",
    kind: "revision",
    requestTitle: parsed.data.title,
    requestDescription: parsed.data.description ?? "",
    scope: (scope as Scope | null) ?? null,
    revisionCount: count ?? 0,
  });

  const { data: revision, error } = await supabase
    .from("revisions")
    .insert({
      project_id: projectId,
      scope_id: scope?.id ?? null,
      title: parsed.data.title,
      description: parsed.data.description,
      requested_by: "freelancer",
      status: "pending",
      ai_verdict: analysis.verdict,
      ai_risk: analysis.risk,
    })
    .select("id")
    .single();

  if (error || !revision) fail(`/projects/${projectId}?tab=revisions`, error?.message ?? "Gagal membuat revisi.");

  await supabase.from("ai_analyses").insert({
    project_id: projectId,
    subject_type: "revision",
    subject_id: revision.id,
    verdict: analysis.verdict,
    risk: analysis.risk,
    summary: analysis.summary,
    recommendation: analysis.recommendation,
    suggested_price: analysis.suggestedPrice,
    suggested_days: analysis.suggestedDays,
    raw: { source: analysis.source },
  });

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "revision.created",
    metadata: { title: parsed.data.title, verdict: analysis.verdict },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=revisions&saved=1`);
}

export async function updateRevisionStatus(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  const revisionId = String(formData.get("revision_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["pending", "approved", "rejected", "in_progress", "completed"].includes(status)) {
    fail(`/projects/${projectId}?tab=revisions`, "Status revisi tidak valid.");
  }

  await assertProject(projectId, workspace.id);
  const supabase = await createClient();
  const { error } = await supabase
    .from("revisions")
    .update({
      status,
      resolved_at: ["approved", "rejected", "completed"].includes(status)
        ? new Date().toISOString()
        : null,
    })
    .eq("id", revisionId)
    .eq("project_id", projectId);

  if (error) fail(`/projects/${projectId}?tab=revisions`, error.message);

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "revision.status_changed",
    metadata: { revision_id: revisionId, status },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=revisions&updated=1`);
}

export async function analyzeRevision(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  const revisionId = String(formData.get("revision_id") ?? "");
  await assertProject(projectId, workspace.id);

  const supabase = await createClient();
  const [{ data: revision }, { data: project }, { data: scope }, { count }] =
    await Promise.all([
      supabase.from("revisions").select("*").eq("id", revisionId).maybeSingle(),
      supabase.from("projects").select("name").eq("id", projectId).maybeSingle(),
      supabase
        .from("scopes")
        .select("*")
        .eq("project_id", projectId)
        .eq("is_current", true)
        .maybeSingle(),
      supabase
        .from("revisions")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId),
    ]);

  if (!revision) fail(`/projects/${projectId}?tab=revisions`, "Revisi tidak ditemukan.");

  const analysis = await analyzeRequest({
    projectName: project?.name ?? "Proyek",
    kind: "revision",
    requestTitle: revision.title,
    requestDescription: revision.description ?? "",
    scope: (scope as Scope | null) ?? null,
    revisionCount: count ?? 0,
  });

  await supabase
    .from("revisions")
    .update({ ai_verdict: analysis.verdict, ai_risk: analysis.risk })
    .eq("id", revisionId);

  await supabase.from("ai_analyses").insert({
    project_id: projectId,
    subject_type: "revision",
    subject_id: revisionId,
    verdict: analysis.verdict,
    risk: analysis.risk,
    summary: analysis.summary,
    recommendation: analysis.recommendation,
    suggested_price: analysis.suggestedPrice,
    suggested_days: analysis.suggestedDays,
    raw: { source: analysis.source },
  });

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "revision.analyzed",
    metadata: { revision_id: revisionId, verdict: analysis.verdict },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=revisions&analyzed=1`);
}

export async function createChangeRequest(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  await assertProject(projectId, workspace.id);

  const parsed = changeRequestFormSchema.safeParse(values(formData));
  if (!parsed.success) {
    fail(`/projects/${projectId}?tab=changes`, parsed.error.issues[0]?.message ?? "Data change request tidak valid.");
  }

  const supabase = await createClient();
  const [{ data: project }, { data: scope }, { count }] = await Promise.all([
    supabase.from("projects").select("name").eq("id", projectId).maybeSingle(),
    supabase
      .from("scopes")
      .select("*")
      .eq("project_id", projectId)
      .eq("is_current", true)
      .maybeSingle(),
    supabase
      .from("revisions")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId),
  ]);

  const analysis = await analyzeRequest({
    projectName: project?.name ?? "Proyek",
    kind: "change_request",
    requestTitle: parsed.data.title,
    requestDescription: parsed.data.description ?? "",
    scope: (scope as Scope | null) ?? null,
    revisionCount: count ?? 0,
  });

  const { data: change, error } = await supabase
    .from("change_requests")
    .insert({
      project_id: projectId,
      title: parsed.data.title,
      description: parsed.data.description,
      additional_cost: parsed.data.additional_cost,
      deadline_days: parsed.data.deadline_days,
      status: "pending",
      requested_by: "freelancer",
    })
    .select("id")
    .single();

  if (error || !change) fail(`/projects/${projectId}?tab=changes`, error?.message ?? "Gagal membuat change request.");

  await supabase.from("ai_analyses").insert({
    project_id: projectId,
    subject_type: "change_request",
    subject_id: change.id,
    verdict: analysis.verdict,
    risk: analysis.risk,
    summary: analysis.summary,
    recommendation: analysis.recommendation,
    suggested_price: analysis.suggestedPrice,
    suggested_days: analysis.suggestedDays,
    raw: { source: analysis.source },
  });

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "change_request.created",
    metadata: {
      title: parsed.data.title,
      additional_cost: parsed.data.additional_cost,
    },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=changes&saved=1`);
}

export async function resolveChangeRequest(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  const changeId = String(formData.get("change_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["approved", "rejected"].includes(status)) {
    fail(`/projects/${projectId}?tab=changes`, "Status tidak valid.");
  }

  await assertProject(projectId, workspace.id);
  const supabase = await createClient();

  const { data: change } = await supabase
    .from("change_requests")
    .select("*")
    .eq("id", changeId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (!change) fail(`/projects/${projectId}?tab=changes`, "Change request tidak ditemukan.");

  await supabase
    .from("change_requests")
    .update({ status, resolved_at: new Date().toISOString() })
    .eq("id", changeId)
    .eq("project_id", projectId);

  if (status === "approved" && change.deadline_days > 0) {
    const { data: project } = await supabase
      .from("projects")
      .select("deadline")
      .eq("id", projectId)
      .maybeSingle();

    if (project?.deadline) {
      const deadline = new Date(project.deadline);
      deadline.setDate(deadline.getDate() + Number(change.deadline_days));
      await supabase
        .from("projects")
        .update({ deadline: deadline.toISOString().slice(0, 10) })
        .eq("id", projectId);
    }
  }

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: `change_request.${status}`,
    metadata: { change_id: changeId, title: change.title },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=changes&updated=1`);
}

export async function createInvoice(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  await assertProject(projectId, workspace.id);

  const parsed = invoiceFormSchema.safeParse(values(formData));
  if (!parsed.success) {
    fail(`/projects/${projectId}?tab=finance`, parsed.error.issues[0]?.message ?? "Data invoice tidak valid.");
  }

  const supabase = await createClient();
  const number = `INV-${new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const { error } = await supabase.from("invoices").insert({
    project_id: projectId,
    number,
    amount: parsed.data.amount,
    due_date: parsed.data.due_date,
    notes: parsed.data.notes,
    status: "draft",
  });

  if (error) fail(`/projects/${projectId}?tab=finance`, error.message);

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "invoice.created",
    metadata: { number, amount: parsed.data.amount },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=finance&saved=1`);
}

export async function markInvoicePaid(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  const invoiceId = String(formData.get("invoice_id") ?? "");
  await assertProject(projectId, workspace.id);

  const supabase = await createClient();
  const { data: invoice } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (!invoice) fail(`/projects/${projectId}?tab=finance`, "Invoice tidak ditemukan.");

  await supabase
    .from("invoices")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", invoiceId);

  await supabase.from("payments").insert({
    invoice_id: invoiceId,
    amount: invoice.amount,
    method: "transfer",
    note: "Ditandai lunas dari dashboard",
  });

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "invoice.paid",
    metadata: { invoice_id: invoiceId, amount: invoice.amount },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=finance&paid=1`);
}

export async function createInvite(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  await assertProject(projectId, workspace.id);

  const parsed = inviteFormSchema.safeParse(values(formData));
  if (!parsed.success) {
    fail(`/projects/${projectId}?tab=portal`, parsed.error.issues[0]?.message ?? "Data invite tidak valid.");
  }

  const token = createPortalToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + parsed.data.expires_days);

  const supabase = await createClient();
  const { error } = await supabase.from("client_invites").insert({
    project_id: projectId,
    token_hash: hashPortalToken(token),
    email: parsed.data.email,
    expires_at: expiresAt.toISOString(),
  });

  if (error) fail(`/projects/${projectId}?tab=portal`, error.message);

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "portal.invite_created",
    metadata: { email: parsed.data.email, expires_at: expiresAt.toISOString() },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=portal&invite=${token}`);
}

export async function revokeInvite(formData: FormData) {
  const { user, workspace } = await requireUser();
  const projectId = String(formData.get("project_id") ?? "");
  const inviteId = String(formData.get("invite_id") ?? "");
  await assertProject(projectId, workspace.id);

  const supabase = await createClient();
  await supabase
    .from("client_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId)
    .eq("project_id", projectId);

  await logActivity({
    workspaceId: workspace.id,
    projectId,
    actorId: user.id,
    action: "portal.invite_revoked",
    metadata: { invite_id: inviteId },
  });

  refreshProject(projectId);
  redirect(`/projects/${projectId}?tab=portal&revoked=1`);
}
