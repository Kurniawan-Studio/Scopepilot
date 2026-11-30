"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null));

const clientSchema = z.object({
  name: z.string().trim().min(2, "Nama klien minimal 2 karakter."),
  email: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : null))
    .refine((value) => !value || z.string().email().safeParse(value).success, {
      message: "Format email tidak valid.",
    }),
  company: optionalText,
  notes: optionalText,
});

export type ClientActionState = { error?: string; success?: boolean } | null;

function parse(formData: FormData) {
  return clientSchema.safeParse(Object.fromEntries(formData.entries()));
}

export async function createClientRecord(
  _previous: ClientActionState,
  formData: FormData,
): Promise<ClientActionState> {
  const { workspace } = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data klien tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("clients").insert({
    workspace_id: workspace.id,
    name: parsed.data.name,
    email: parsed.data.email,
    company: parsed.data.company,
    notes: parsed.data.notes,
  });

  if (error) return { error: error.message };

  revalidatePath("/clients");
  revalidatePath("/dashboard");
  revalidatePath("/projects");
  return { success: true };
}

export async function updateClientRecord(
  _previous: ClientActionState,
  formData: FormData,
): Promise<ClientActionState> {
  const { workspace } = await requireUser();
  const clientId = String(formData.get("client_id") ?? "");
  if (!clientId) return { error: "Klien tidak ditemukan." };

  const parsed = parse(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data klien tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("clients")
    .update({
      name: parsed.data.name,
      email: parsed.data.email,
      company: parsed.data.company,
      notes: parsed.data.notes,
    })
    .eq("id", clientId)
    .eq("workspace_id", workspace.id);

  if (error) return { error: error.message };

  revalidatePath("/clients");
  revalidatePath("/dashboard");
  revalidatePath("/projects");
  return { success: true };
}

export async function deleteClientRecord(formData: FormData) {
  const { workspace } = await requireUser();
  const clientId = String(formData.get("client_id") ?? "");
  if (!clientId) return;

  const supabase = await createClient();
  await supabase
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("workspace_id", workspace.id);

  revalidatePath("/clients");
  revalidatePath("/dashboard");
  revalidatePath("/projects");
}
