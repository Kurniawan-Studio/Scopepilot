import { cache } from "react";
import { redirect } from "next/navigation";
import type { Profile, SessionContext, Workspace } from "@/lib/types";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

async function loadContext(): Promise<SessionContext | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  let { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace:workspaces(*)")
    .eq("user_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();

  if (!membership) {
    await supabase.rpc("ensure_user_workspace");
    const retry = await supabase
      .from("workspace_members")
      .select("workspace:workspaces(*)")
      .eq("user_id", user.id)
      .order("created_at")
      .limit(1)
      .maybeSingle();
    membership = retry.data;
  }

  if (!profile) {
    const retry = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    profile = retry.data;
  }

  const workspace = (membership as unknown as { workspace: Workspace } | null)
    ?.workspace;

  if (!workspace) return null;

  const fallbackProfile: Profile = {
    id: user.id,
    full_name:
      (user.user_metadata?.full_name as string | undefined) ??
      user.email?.split("@")[0] ??
      null,
    avatar_url: null,
    currency: workspace.currency ?? "IDR",
    locale: "id-ID",
    theme: "system",
    notify_email: true,
    notify_in_app: true,
    notify_revision: true,
    notify_approval: true,
    notify_deadline: true,
    notify_invoice: true,
    privacy_analytics: false,
    created_at: user.created_at,
    updated_at: user.created_at,
  };

  return {
    user,
    profile: (profile as Profile | null) ?? fallbackProfile,
    workspace,
  };
}

export const getSessionContext = cache(loadContext);

export async function requireUser(): Promise<SessionContext> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  return context;
}
