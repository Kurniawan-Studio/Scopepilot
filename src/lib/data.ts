import { format, parseISO, subMonths } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { createClient } from "@/lib/supabase/server";
import type {
  ActivityLog,
  AiAnalysis,
  AppNotification,
  ChangeRequest,
  Client,
  ClientInvite,
  DashboardData,
  Invoice,
  Project,
  ProjectDetail,
  ProjectFinancials,
  Revision,
  Scope,
  Workspace,
} from "@/lib/types";

type ProjectFilter = {
  q?: string;
  status?: string;
};

export async function getProjects(workspaceId: string, filters?: ProjectFilter) {
  const supabase = await createClient();
  let query = supabase
    .from("projects")
    .select("*, client:clients(*)")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters?.q) {
    const term = filters.q.replace(/[,%()]/g, " ").trim();
    if (term) {
      query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%`);
    }
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as Project[];
}

export async function getProject(
  projectId: string,
  workspaceId: string,
): Promise<Project | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*, client:clients(*)")
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Project | null;
}

export async function getProjectDetail(
  projectId: string,
  workspaceId: string,
): Promise<ProjectDetail | null> {
  const supabase = await createClient();

  const { data: project, error } = await supabase
    .from("projects")
    .select("*, client:clients(*)")
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (error) throw error;
  if (!project) return null;

  const [
    scopesResult,
    revisionsResult,
    changeRequestsResult,
    invoicesResult,
    invitesResult,
    activitiesResult,
    financialsResult,
    analysesResult,
  ] = await Promise.all([
    supabase
      .from("scopes")
      .select("*")
      .eq("project_id", projectId)
      .order("version", { ascending: false }),
    supabase
      .from("revisions")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("change_requests")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("invoices")
      .select("*, payments(*)")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("client_invites")
      .select("id, project_id, email, expires_at, revoked_at, last_used_at, created_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("activity_logs")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("project_financials")
      .select("*")
      .eq("project_id", projectId)
      .maybeSingle(),
    supabase
      .from("ai_analyses")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const scopes = (scopesResult.data ?? []) as unknown as Scope[];
  const currentScope = scopes.find((scope) => scope.is_current) ?? scopes[0] ?? null;

  return {
    project: project as unknown as Project,
    currentScope,
    scopes,
    revisions: (revisionsResult.data ?? []) as unknown as Revision[],
    changeRequests: (changeRequestsResult.data ?? []) as unknown as ChangeRequest[],
    invoices: (invoicesResult.data ?? []) as unknown as Invoice[],
    invites: (invitesResult.data ?? []) as unknown as ClientInvite[],
    activities: (activitiesResult.data ?? []) as unknown as ActivityLog[],
    analyses: (analysesResult.data ?? []) as unknown as AiAnalysis[],
    financials: (financialsResult.data as unknown as ProjectFinancials | null) ?? null,
  };
}

export async function getDashboardData(workspaceId: string): Promise<DashboardData> {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const since = subMonths(new Date(), 5);
  since.setDate(1);

  const [
    projectsResult,
    pendingRevisionsResult,
    pendingChangesResult,
    financialsResult,
    activityResult,
    upcomingResult,
    paidInvoicesResult,
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("*, client:clients(*)")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false }),
    supabase
      .from("revisions")
      .select("*, projects!inner(workspace_id)")
      .eq("projects.workspace_id", workspaceId)
      .in("status", ["pending", "in_progress"])
      .order("created_at", { ascending: false }),
    supabase
      .from("change_requests")
      .select("*, projects!inner(workspace_id, name)")
      .eq("projects.workspace_id", workspaceId)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    supabase.from("project_financials").select("*").eq("workspace_id", workspaceId),
    supabase
      .from("activity_logs")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("projects")
      .select("*, client:clients(*)")
      .eq("workspace_id", workspaceId)
      .in("status", ["active", "on_hold"])
      .not("deadline", "is", null)
      .gte("deadline", today)
      .order("deadline", { ascending: true })
      .limit(5),
    supabase
      .from("invoices")
      .select("amount, paid_at, projects!inner(workspace_id)")
      .eq("projects.workspace_id", workspaceId)
      .eq("status", "paid")
      .gte("paid_at", since.toISOString()),
  ]);

  const projects = (projectsResult.data ?? []) as unknown as Project[];
  const pendingRevisions =
    (pendingRevisionsResult.data ?? []) as unknown as Revision[];
  const pendingChangeRequests =
    (pendingChangesResult.data ?? []) as unknown as ChangeRequest[];
  const financials = (financialsResult.data ?? []) as unknown as ProjectFinancials[];

  const totalValue = financials.reduce((sum, row) => sum + Number(row.total_value), 0);
  const paidAmount = financials.reduce((sum, row) => sum + Number(row.paid_amount), 0);

  const buckets = new Map<string, number>();
  for (let index = 5; index >= 0; index -= 1) {
    const date = subMonths(new Date(), index);
    buckets.set(format(date, "MMM", { locale: idLocale }), 0);
  }

  for (const invoice of paidInvoicesResult.data ?? []) {
    if (!invoice.paid_at) continue;
    const label = format(parseISO(invoice.paid_at), "MMM", { locale: idLocale });
    if (buckets.has(label)) {
      buckets.set(label, (buckets.get(label) ?? 0) + Number(invoice.amount));
    }
  }

  return {
    projects,
    activeCount: projects.filter((project) => project.status === "active").length,
    completedCount: projects.filter((project) => project.status === "completed").length,
    pendingApprovals: pendingChangeRequests.length,
    pendingRevisions: pendingRevisions.length,
    totalValue,
    paidAmount,
    outstanding: totalValue - paidAmount,
    recentActivity: (activityResult.data ?? []) as unknown as ActivityLog[],
    upcomingDeadlines: (upcomingResult.data ?? []) as unknown as Project[],
    pendingChangeRequests,
    monthlyRevenue: Array.from(buckets, ([month, revenue]) => ({ month, revenue })),
  };
}

export async function getAnalyticsData(workspaceId: string) {
  const supabase = await createClient();
  const since = subMonths(new Date(), 5);
  since.setDate(1);

  const [projectsResult, revisionsResult, financialsResult, paidResult] =
    await Promise.all([
      supabase.from("projects").select("*").eq("workspace_id", workspaceId),
      supabase
        .from("revisions")
        .select("status, created_at, projects!inner(workspace_id)")
        .eq("projects.workspace_id", workspaceId),
      supabase.from("project_financials").select("*").eq("workspace_id", workspaceId),
      supabase
        .from("invoices")
        .select("amount, paid_at, projects!inner(workspace_id)")
        .eq("projects.workspace_id", workspaceId)
        .eq("status", "paid")
        .gte("paid_at", since.toISOString()),
    ]);

  const projects = (projectsResult.data ?? []) as unknown as Project[];
  const revisions = (revisionsResult.data ?? []) as unknown as Revision[];
  const financials = (financialsResult.data ?? []) as unknown as ProjectFinancials[];

  const buckets = new Map<string, number>();
  for (let index = 5; index >= 0; index -= 1) {
    const date = subMonths(new Date(), index);
    buckets.set(format(date, "MMM", { locale: idLocale }), 0);
  }
  for (const invoice of paidResult.data ?? []) {
    if (!invoice.paid_at) continue;
    const label = format(parseISO(invoice.paid_at), "MMM", { locale: idLocale });
    if (buckets.has(label)) {
      buckets.set(label, (buckets.get(label) ?? 0) + Number(invoice.amount));
    }
  }

  const completed = projects.filter((project) => project.status === "completed").length;
  const totalValue = financials.reduce((sum, row) => sum + Number(row.total_value), 0);
  const paidAmount = financials.reduce((sum, row) => sum + Number(row.paid_amount), 0);

  return {
    projects,
    financials,
    totalProjects: projects.length,
    completed,
    completionRate: projects.length ? Math.round((completed / projects.length) * 100) : 0,
    totalRevisions: revisions.length,
    averageRevisions: projects.length
      ? Math.round((revisions.length / projects.length) * 10) / 10
      : 0,
    pendingRevisions: revisions.filter((revision) => revision.status === "pending").length,
    totalValue,
    paidAmount,
    outstanding: totalValue - paidAmount,
    monthlyRevenue: Array.from(buckets, ([month, revenue]) => ({ month, revenue })),
    revisionsByStatus: ["pending", "in_progress", "approved", "rejected", "completed"].map(
      (status) => ({
        status,
        count: revisions.filter((revision) => revision.status === status).length,
      }),
    ),
  };
}

export interface InvoiceDetail {
  invoice: Invoice;
  project: Project;
  workspace: Workspace;
}

export async function getInvoiceDetail(
  invoiceId: string,
  workspaceId: string,
): Promise<InvoiceDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invoices")
    .select("*, payments(*), project:projects!inner(*, client:clients(*))")
    .eq("id", invoiceId)
    .eq("projects.workspace_id", workspaceId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("*")
    .eq("id", workspaceId)
    .maybeSingle();

  if (!workspace) return null;

  return {
    invoice: data as unknown as Invoice,
    project: (data as unknown as { project: Project }).project,
    workspace: workspace as unknown as Workspace,
  };
}

export async function getClients(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clients")
    .select("*, projects(id, name, status)")
    .eq("workspace_id", workspaceId)
    .order("name");
  if (error) throw error;
  return data as unknown as (Client & {
    projects: { id: string; name: string; status: string }[];
  })[];
}

export async function getNotifications(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as unknown as AppNotification[];
}

export async function getUnreadNotificationCount(userId: string) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}
