"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function refresh() {
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
}

export async function markNotificationRead(formData: FormData) {
  const { user } = await requireUser();
  const notificationId = String(formData.get("notification_id") ?? "");
  if (!notificationId) return;

  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", user.id)
    .is("read_at", null);

  refresh();
}

export async function markAllNotificationsRead() {
  const { user } = await requireUser();
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);

  refresh();
}

export async function clearReadNotifications() {
  const { user } = await requireUser();
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .delete()
    .eq("user_id", user.id)
    .not("read_at", "is", null);

  refresh();
}
