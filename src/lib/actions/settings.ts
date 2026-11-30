"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  deletionSchema,
  preferencesSchema,
  profileFormSchema,
  workspaceFormSchema,
} from "@/lib/validation";

export type SettingsState = { error?: string; success?: string } | null;

function values(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

export async function updateProfile(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const { user } = await requireUser();
  const parsed = profileFormSchema.safeParse(values(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data profil tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      currency: parsed.data.currency.toUpperCase(),
      locale: parsed.data.locale,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
  return { success: "Profil berhasil diperbarui." };
}

export async function updateWorkspace(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const { workspace } = await requireUser();
  const parsed = workspaceFormSchema.safeParse(values(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data workspace tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("workspaces")
    .update({
      name: parsed.data.name,
      currency: parsed.data.currency.toUpperCase(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", workspace.id);

  if (error) {
    return {
      error:
        error.code === "42501"
          ? "Hanya owner workspace yang bisa mengubah pengaturan ini."
          : error.message,
    };
  }

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { success: "Workspace berhasil diperbarui." };
}

export async function sendPasswordResetEmail(): Promise<SettingsState> {
  const { user } = await requireUser();
  if (!user.email) return { error: "Akun ini tidak memiliki email." };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
    redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
  });

  if (error) return { error: error.message };
  return { success: `Link reset password dikirim ke ${user.email}.` };
}

export async function updatePreferences(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const { user } = await requireUser();
  const parsed = preferencesSchema.safeParse(values(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Preferensi tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { success: "Preferensi berhasil disimpan." };
}

export async function deleteAccount(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const { user } = await requireUser();
  const parsed = deletionSchema.safeParse(values(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Konfirmasi tidak valid." };
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return { error: error.message };
  } catch {
    return {
      error:
        "Penghapusan akun membutuhkan SUPABASE_SERVICE_ROLE_KEY. Hubungi administrator.",
    };
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/?account=deleted");
}
