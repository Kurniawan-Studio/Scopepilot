import { notificationEmail, sendEmail } from "@/lib/email";
import { createAdminClient, createClient } from "@/lib/supabase/server";

interface ActivityInput {
  workspaceId: string;
  projectId?: string | null;
  actorId?: string | null;
  actorType?: "user" | "client" | "system";
  action: string;
  metadata?: Record<string, unknown>;
}

export async function logActivity(input: ActivityInput) {
  const row = {
    workspace_id: input.workspaceId,
    project_id: input.projectId ?? null,
    actor_id: input.actorId ?? null,
    actor_type: input.actorType ?? "user",
    action: input.action,
    metadata: input.metadata ?? {},
  };

  try {
    const admin = createAdminClient();
    await admin.from("activity_logs").insert(row);
    return;
  } catch {
    // Fall back to the RLS-scoped client when the service role key is absent.
  }

  try {
    const supabase = await createClient();
    await supabase.from("activity_logs").insert(row);
  } catch {
    // Activity logging must never break the main mutation.
  }
}

interface NotificationInput {
  title: string;
  body?: string;
  link?: string;
  type?: string;
}

const TYPE_PREFERENCE: Record<string, "notify_revision" | "notify_approval" | "notify_deadline" | "notify_invoice"> = {
  revision: "notify_revision",
  change_request: "notify_approval",
  approval: "notify_approval",
  rejection: "notify_approval",
  deadline: "notify_deadline",
  invoice: "notify_invoice",
  payment: "notify_invoice",
};

export async function notifyWorkspaceOwner(
  workspaceId: string,
  notification: NotificationInput,
) {
  try {
    const admin = createAdminClient();
    const { data: workspace } = await admin
      .from("workspaces")
      .select("owner_id")
      .eq("id", workspaceId)
      .maybeSingle();

    const ownerId = workspace?.owner_id;
    if (!ownerId) return;

    const { data: profile } = await admin
      .from("profiles")
      .select(
        "notify_email, notify_in_app, notify_revision, notify_approval, notify_deadline, notify_invoice",
      )
      .eq("id", ownerId)
      .maybeSingle();

    const preferenceKey = TYPE_PREFERENCE[notification.type ?? "info"];
    const categoryAllowed = preferenceKey
      ? profile?.[preferenceKey] !== false
      : true;

    if (!categoryAllowed) return;

    if (profile?.notify_in_app !== false) {
      await admin.from("notifications").insert({
        user_id: ownerId,
        type: notification.type ?? "info",
        title: notification.title,
        body: notification.body ?? null,
        link: notification.link ?? null,
      });
    }

    if (profile?.notify_email === false) return;

    const { data: userData } = await admin.auth.admin.getUserById(ownerId);
    const email = userData.user?.email;
    if (!email) return;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const content = notificationEmail({
      title: notification.title,
      body: notification.body,
      link: notification.link,
      appUrl,
    });

    await sendEmail({
      to: email,
      subject: content.subject,
      text: content.text,
      html: content.html,
      tags: { category: notification.type ?? "info" },
    });
  } catch {
    // Notifications are best-effort and must never block the main mutation.
  }
}
