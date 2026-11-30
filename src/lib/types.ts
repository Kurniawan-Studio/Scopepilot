import type { User } from "@supabase/supabase-js";

export type ProjectStatus = "draft" | "active" | "on_hold" | "completed" | "archived";
export type RevisionStatus = "pending" | "approved" | "rejected" | "in_progress" | "completed";
export type ChangeRequestStatus = "pending" | "approved" | "rejected";
export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "void";
export type AiVerdict = "in_scope" | "out_of_scope" | "unclear";
export type AiRisk = "low" | "medium" | "high";

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  currency: string;
  locale: string;
  theme: "light" | "dark" | "system";
  notify_email: boolean;
  notify_in_app: boolean;
  notify_revision: boolean;
  notify_approval: boolean;
  notify_deadline: boolean;
  notify_invoice: boolean;
  privacy_analytics: boolean;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  owner_id: string;
  name: string;
  slug: string | null;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  workspace_id: string;
  name: string;
  email: string | null;
  company: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  workspace_id: string;
  client_id: string | null;
  name: string;
  description: string | null;
  status: ProjectStatus;
  budget: number;
  deadline: string | null;
  progress: number;
  created_at: string;
  updated_at: string;
  client?: Client | null;
}

export interface Scope {
  id: string;
  project_id: string;
  version: number;
  title: string;
  requirements: string | null;
  deliverables: string | null;
  original_price: number;
  revision_limit: number;
  deadline: string | null;
  included_services: string[];
  excluded_services: string[];
  is_current: boolean;
  approved_at: string | null;
  approved_by_email: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Attachment {
  name: string;
  path: string;
  size: number;
  type: string;
}

export interface Revision {
  id: string;
  project_id: string;
  scope_id: string | null;
  title: string;
  description: string | null;
  attachments: Attachment[];
  status: RevisionStatus;
  requested_by: "client" | "freelancer";
  client_email: string | null;
  is_billable: boolean;
  ai_verdict: AiVerdict | null;
  ai_risk: AiRisk | null;
  resolved_at: string | null;
  created_at: string;
}

export interface ChangeRequest {
  id: string;
  project_id: string;
  revision_id: string | null;
  title: string;
  description: string | null;
  additional_cost: number;
  deadline_days: number;
  status: ChangeRequestStatus;
  requested_by: "client" | "freelancer";
  resolved_at: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  method: string | null;
  note: string | null;
  paid_at: string;
  created_at: string;
}

export interface Invoice {
  id: string;
  project_id: string;
  number: string;
  amount: number;
  status: InvoiceStatus;
  due_date: string | null;
  issued_at: string;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  payments?: Payment[];
}

export interface ClientInvite {
  id: string;
  project_id: string;
  token_hash: string;
  email: string | null;
  expires_at: string;
  revoked_at: string | null;
  last_used_at: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  workspace_id: string;
  project_id: string | null;
  actor_id: string | null;
  actor_type: "user" | "client" | "system";
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AiAnalysis {
  id: string;
  project_id: string;
  subject_type: "revision" | "change_request" | "request";
  subject_id: string | null;
  verdict: AiVerdict | null;
  risk: AiRisk | null;
  summary: string | null;
  recommendation: string | null;
  raw: Record<string, unknown> | null;
  created_at: string;
}

export interface ProjectFinancials {
  project_id: string;
  workspace_id: string;
  original_price: number;
  additional_charges: number;
  total_value: number;
  paid_amount: number;
  outstanding: number;
}

export interface SessionContext {
  user: User;
  profile: Profile;
  workspace: Workspace;
}

export interface ProjectDetail {
  project: Project;
  currentScope: Scope | null;
  scopes: Scope[];
  revisions: Revision[];
  changeRequests: ChangeRequest[];
  invoices: Invoice[];
  invites: ClientInvite[];
  activities: ActivityLog[];
  analyses: AiAnalysis[];
  financials: ProjectFinancials | null;
}

export interface DashboardData {
  projects: Project[];
  activeCount: number;
  completedCount: number;
  pendingApprovals: number;
  pendingRevisions: number;
  totalValue: number;
  paidAmount: number;
  outstanding: number;
  recentActivity: ActivityLog[];
  upcomingDeadlines: Project[];
  monthlyRevenue: { month: string; revenue: number }[];
  pendingChangeRequests: ChangeRequest[];
}
