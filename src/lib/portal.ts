import { createAdminClient } from "@/lib/supabase/server";
import { hashPortalToken } from "@/lib/tokens";
import type {
  ChangeRequest,
  Client,
  ClientInvite,
  Project,
  Revision,
  Scope,
  Workspace,
} from "@/lib/types";

export interface PortalContext {
  invite: ClientInvite;
  project: Project & { client: Client | null };
  workspace: Workspace;
  currentScope: Scope | null;
  revisions: Revision[];
  changeRequests: ChangeRequest[];
  revisionCount: number;
}

export async function getPortalContext(
  token: string,
): Promise<PortalContext | null> {
  if (!token) return null;

  const admin = createAdminClient();
  const tokenHash = hashPortalToken(token);

  const { data: invite, error } = await admin
    .from("client_invites")
    .select(
      "*, project:projects(*, client:clients(*), workspace:workspaces(*))",
    )
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error || !invite) return null;
  if (invite.revoked_at) return null;
  if (new Date(invite.expires_at).getTime() < Date.now()) return null;

  const project = invite.project as unknown as Project & {
    client: Client | null;
    workspace: Workspace;
  };
  if (!project) return null;

  const [scopeResult, revisionsResult, changesResult] = await Promise.all([
    admin
      .from("scopes")
      .select("*")
      .eq("project_id", project.id)
      .eq("is_current", true)
      .maybeSingle(),
    admin
      .from("revisions")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false }),
    admin
      .from("change_requests")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false }),
  ]);

  void admin
    .from("client_invites")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", invite.id)
    .then(() => undefined);

  return {
    invite: invite as unknown as ClientInvite,
    project,
    workspace: project.workspace,
    currentScope: (scopeResult.data as unknown as Scope | null) ?? null,
    revisions: (revisionsResult.data ?? []) as unknown as Revision[],
    changeRequests: (changesResult.data ?? []) as unknown as ChangeRequest[],
    revisionCount: revisionsResult.data?.length ?? 0,
  };
}

export async function getSignedUrls(paths: string[]) {
  if (paths.length === 0) return {} as Record<string, string>;
  try {
    const admin = createAdminClient();
    const { data } = await admin.storage
      .from("project-files")
      .createSignedUrls(paths, 60 * 60);
    return Object.fromEntries(
      (data ?? [])
        .filter((item) => item.signedUrl)
        .map((item) => [item.path, item.signedUrl as string]),
    );
  } catch {
    return {} as Record<string, string>;
  }
}
