import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null));

const optionalEmail = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null))
  .refine((value) => !value || z.string().email().safeParse(value).success, {
    message: "Format email tidak valid.",
  });

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null))
  .refine((value) => !value || !Number.isNaN(Date.parse(value)), {
    message: "Tanggal tidak valid.",
  });

const money = z.coerce.number().min(0, "Nilai tidak boleh negatif.").default(0);

export const projectFormSchema = z.object({
  name: z.string().trim().min(2, "Nama proyek minimal 2 karakter."),
  description: optionalText,
  client_name: optionalText,
  client_email: optionalEmail,
  client_company: optionalText,
  status: z
    .enum(["draft", "active", "on_hold", "completed", "archived"])
    .default("active"),
  budget: money,
  deadline: optionalDate,
  progress: z.coerce.number().int().min(0).max(100).default(0),
});

export const scopeFormSchema = z.object({
  title: z.string().trim().min(2, "Judul scope minimal 2 karakter."),
  requirements: optionalText,
  deliverables: optionalText,
  original_price: money,
  revision_limit: z.coerce.number().int().min(0).max(100).default(2),
  deadline: optionalDate,
  included_services: optionalText,
  excluded_services: optionalText,
});

export const revisionFormSchema = z.object({
  title: z.string().trim().min(3, "Judul revisi minimal 3 karakter."),
  description: optionalText,
});

export const changeRequestFormSchema = z.object({
  title: z.string().trim().min(3, "Judul permintaan minimal 3 karakter."),
  description: optionalText,
  additional_cost: money,
  deadline_days: z.coerce.number().int().min(0).max(365).default(0),
});

export const invoiceFormSchema = z.object({
  amount: z.coerce.number().positive("Nominal invoice harus lebih dari 0."),
  due_date: optionalDate,
  notes: optionalText,
});

export const inviteFormSchema = z.object({
  email: optionalEmail,
  expires_days: z.coerce.number().int().min(1).max(90).default(14),
});

export const profileFormSchema = z.object({
  full_name: z.string().trim().min(2, "Nama minimal 2 karakter."),
  currency: z.string().trim().min(3).max(3).default("IDR"),
  locale: z.string().trim().min(2).max(10).default("id-ID"),
});

export const workspaceFormSchema = z.object({
  name: z.string().trim().min(2, "Nama workspace minimal 2 karakter."),
  currency: z.string().trim().min(3).max(3).default("IDR"),
});

const checkbox = (value: unknown) => value === "on" || value === "true" || value === true;

export const preferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).default("system"),
  notify_email: z.preprocess(checkbox, z.boolean()),
  notify_in_app: z.preprocess(checkbox, z.boolean()),
  notify_revision: z.preprocess(checkbox, z.boolean()),
  notify_approval: z.preprocess(checkbox, z.boolean()),
  notify_deadline: z.preprocess(checkbox, z.boolean()),
  notify_invoice: z.preprocess(checkbox, z.boolean()),
  privacy_analytics: z.preprocess(checkbox, z.boolean()),
});

export const deletionSchema = z.object({
  confirmation: z.literal("HAPUS", {
    error: "Ketik HAPUS dengan huruf kapital untuk mengonfirmasi.",
  }),
});

export const authSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(8, "Password minimal 8 karakter."),
});

export const registerSchema = authSchema.extend({
  full_name: z.string().trim().min(2, "Nama minimal 2 karakter."),
});

export const passwordSchema = z
  .object({
    password: z.string().min(8, "Password minimal 8 karakter."),
    confirm_password: z.string().min(8, "Konfirmasi password minimal 8 karakter."),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Password dan konfirmasi tidak sama.",
    path: ["confirm_password"],
  });
