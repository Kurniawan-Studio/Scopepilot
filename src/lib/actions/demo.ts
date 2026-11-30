"use server";

import { addDays, format } from "date-fns";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function date(days: number) {
  return format(addDays(new Date(), days), "yyyy-MM-dd");
}

export async function seedDemoData() {
  const { user, workspace } = await requireUser();
  const supabase = await createClient();

  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspace.id);

  if ((count ?? 0) > 0) {
    redirect("/settings?demo=exists");
  }

  const { data: clients, error: clientsError } = await supabase
    .from("clients")
    .insert([
      {
        workspace_id: workspace.id,
        name: "Nara Studio",
        email: "hello@narastudio.id",
        company: "Nara Studio",
      },
      {
        workspace_id: workspace.id,
        name: "Kopi Senja",
        email: "owner@kopisenja.id",
        company: "Kopi Senja",
      },
      {
        workspace_id: workspace.id,
        name: "Bumi Labs",
        email: "team@bumilabs.id",
        company: "Bumi Labs",
      },
    ])
    .select("id, name");

  if (clientsError || !clients) {
    redirect(`/settings?demo=error`);
  }

  const byName = new Map(clients.map((client) => [client.name, client.id]));

  const { data: projects, error: projectsError } = await supabase
    .from("projects")
    .insert([
      {
        workspace_id: workspace.id,
        client_id: byName.get("Nara Studio"),
        name: "Website Redesign — Nara Studio",
        description:
          "Redesign website company profile 6 halaman dengan CMS sederhana dan optimasi SEO dasar.",
        status: "active",
        budget: 18_500_000,
        deadline: date(14),
        progress: 72,
      },
      {
        workspace_id: workspace.id,
        client_id: byName.get("Kopi Senja"),
        name: "Brand Identity — Kopi Senja",
        description:
          "Logo, guideline, kemasan, dan template social media untuk brand kopi lokal.",
        status: "on_hold",
        budget: 8_000_000,
        deadline: date(30),
        progress: 40,
      },
      {
        workspace_id: workspace.id,
        client_id: byName.get("Bumi Labs"),
        name: "Landing Page — Bumi Labs",
        description:
          "Landing page product launch dengan form waitlist dan analytics.",
        status: "completed",
        budget: 6_500_000,
        deadline: date(-10),
        progress: 100,
      },
      {
        workspace_id: workspace.id,
        client_id: byName.get("Nara Studio"),
        name: "Mobile App Discovery",
        description:
          "Workshop, user flow, dan prototype clickable untuk aplikasi mobile.",
        status: "draft",
        budget: 32_000_000,
        deadline: date(60),
        progress: 10,
      },
    ])
    .select("id, name");

  if (projectsError || !projects) {
    redirect(`/settings?demo=error`);
  }

  const projectId = new Map(projects.map((project) => [project.name, project.id]));
  const website = projectId.get("Website Redesign — Nara Studio") as string;
  const brand = projectId.get("Brand Identity — Kopi Senja") as string;
  const landing = projectId.get("Landing Page — Bumi Labs") as string;
  const discovery = projectId.get("Mobile App Discovery") as string;

  const { data: scopes } = await supabase
    .from("scopes")
    .insert([
      {
        project_id: website,
        version: 1,
        title: "Scope v1 — Website Redesign",
        requirements:
          "Company profile 6 halaman, desain responsif, CMS untuk blog dan portfolio, SEO on-page dasar, dan integrasi Google Analytics.",
        deliverables:
          "Figma design, website Next.js, CMS Supabase, 1 kali training handover, dan dokumentasi singkat.",
        original_price: 18_500_000,
        revision_limit: 3,
        deadline: date(14),
        included_services: [
          "Desain 6 halaman",
          "Implementasi responsif",
          "CMS blog & portfolio",
          "SEO on-page dasar",
          "2 putaran revisi desain",
        ],
        excluded_services: [
          "Copywriting",
          "Foto produk",
          "Payment gateway",
          "Aplikasi mobile",
          "Maintenance bulanan",
        ],
        is_current: true,
        created_by: user.id,
        approved_at: new Date().toISOString(),
        approved_by_email: "hello@narastudio.id",
      },
      {
        project_id: brand,
        version: 1,
        title: "Scope v1 — Brand Identity",
        requirements:
          "Logo utama, logo alternatif, color palette, typography, guideline 20 halaman, dan 6 template social media.",
        deliverables:
          "Master logo, brand guideline PDF, asset pack, dan template Canva.",
        original_price: 8_000_000,
        revision_limit: 2,
        deadline: date(30),
        included_services: ["Logo", "Brand guideline", "Template social media"],
        excluded_services: ["Kemasan fisik", "Cetak", "Foto produk"],
        is_current: true,
        created_by: user.id,
      },
      {
        project_id: landing,
        version: 1,
        title: "Scope v1 — Landing Page",
        requirements:
          "Satu halaman launch, form waitlist, integrasi analytics, dan deploy ke Vercel.",
        deliverables: "Landing page responsif, form waitlist, dan dashboard analytics.",
        original_price: 6_500_000,
        revision_limit: 2,
        deadline: date(-10),
        included_services: ["Desain landing page", "Form waitlist", "Deploy"],
        excluded_services: ["Copywriting", "Iklan berbayar"],
        is_current: true,
        created_by: user.id,
        approved_at: new Date().toISOString(),
        approved_by_email: "team@bumilabs.id",
      },
      {
        project_id: discovery,
        version: 1,
        title: "Scope v1 — Discovery",
        requirements:
          "Workshop 2 sesi, user flow, wireframe, dan prototype clickable 8 layar.",
        deliverables: "Research notes, user flow, wireframe, dan Figma prototype.",
        original_price: 32_000_000,
        revision_limit: 2,
        deadline: date(60),
        included_services: ["Workshop", "User flow", "Prototype"],
        excluded_services: ["Development", "User testing recruitment"],
        is_current: true,
        created_by: user.id,
      },
    ])
    .select("id, project_id");

  const scopeByProject = new Map(
    (scopes ?? []).map((scope) => [scope.project_id, scope.id]),
  );

  await supabase.from("revisions").insert([
    {
      project_id: website,
      scope_id: scopeByProject.get(website),
      title: "Ganti copy hero dan foto tim",
      description:
        "Klien ingin copy hero lebih singkat dan mengganti foto tim dengan foto terbaru.",
      status: "completed",
      requested_by: "client",
      client_email: "hello@narastudio.id",
      ai_verdict: "in_scope",
      ai_risk: "low",
      resolved_at: new Date().toISOString(),
    },
    {
      project_id: website,
      scope_id: scopeByProject.get(website),
      title: "Tambah halaman pricing dan payment gateway",
      description:
        "Klien meminta halaman pricing baru beserta integrasi payment gateway untuk paket layanan.",
      status: "pending",
      requested_by: "client",
      client_email: "hello@narastudio.id",
      ai_verdict: "out_of_scope",
      ai_risk: "high",
    },
    {
      project_id: website,
      scope_id: scopeByProject.get(website),
      title: "Perbaikan spacing di mobile",
      description: "Ada jarak antar section yang terlalu besar di layar kecil.",
      status: "in_progress",
      requested_by: "client",
      client_email: "hello@narastudio.id",
      ai_verdict: "in_scope",
      ai_risk: "low",
    },
    {
      project_id: brand,
      scope_id: scopeByProject.get(brand),
      title: "Revisi warna sekunder",
      description: "Warna sekunder kurang kontras untuk background Instagram.",
      status: "pending",
      requested_by: "client",
      client_email: "owner@kopisenja.id",
      ai_verdict: "in_scope",
      ai_risk: "low",
    },
    {
      project_id: landing,
      scope_id: scopeByProject.get(landing),
      title: "Tambah versi bahasa Inggris",
      description: "Ingin landing page punya toggle bahasa Indonesia dan Inggris.",
      status: "rejected",
      requested_by: "client",
      client_email: "team@bumilabs.id",
      ai_verdict: "out_of_scope",
      ai_risk: "medium",
      resolved_at: new Date().toISOString(),
    },
  ]);

  await supabase.from("change_requests").insert([
    {
      project_id: website,
      title: "Halaman pricing + payment gateway",
      description:
        "Tambahan 2 halaman pricing, integrasi Midtrans, dan testing pembayaran.",
      additional_cost: 4_500_000,
      deadline_days: 5,
      status: "pending",
      requested_by: "freelancer",
    },
    {
      project_id: brand,
      title: "Desain kemasan fisik",
      description: "Mockup kemasan kopi 250g dan 1kg beserta label.",
      additional_cost: 2_200_000,
      deadline_days: 7,
      status: "approved",
      requested_by: "freelancer",
      resolved_at: new Date().toISOString(),
    },
    {
      project_id: landing,
      title: "Versi bahasa Inggris",
      description: "Terjemahan copy dan implementasi toggle bahasa.",
      additional_cost: 1_500_000,
      deadline_days: 3,
      status: "rejected",
      requested_by: "freelancer",
      resolved_at: new Date().toISOString(),
    },
  ]);

  await supabase.from("invoices").insert([
    {
      project_id: website,
      number: "INV-DEMO-001",
      amount: 9_250_000,
      status: "paid",
      issued_at: date(-20),
      due_date: date(-13),
      paid_at: new Date().toISOString(),
      notes: "DP 50% website redesign",
    },
    {
      project_id: landing,
      number: "INV-DEMO-002",
      amount: 6_500_000,
      status: "paid",
      issued_at: date(-30),
      due_date: date(-23),
      paid_at: new Date().toISOString(),
      notes: "Pelunasan landing page",
    },
    {
      project_id: brand,
      number: "INV-DEMO-003",
      amount: 4_000_000,
      status: "paid",
      issued_at: date(-18),
      due_date: date(-11),
      paid_at: new Date().toISOString(),
      notes: "DP brand identity",
    },
    {
      project_id: website,
      number: "INV-DEMO-004",
      amount: 9_250_000,
      status: "sent",
      issued_at: date(-2),
      due_date: date(12),
      notes: "Pelunasan website redesign",
    },
  ]);

  await supabase.from("notifications").insert([
    {
      user_id: user.id,
      type: "revision",
      title: "Revisi baru dari Nara Studio",
      body: "Tambah halaman pricing dan payment gateway terdeteksi di luar scope.",
      link: `/projects/${website}?tab=revisions`,
    },
    {
      user_id: user.id,
      type: "approval",
      title: "Change request disetujui",
      body: "Kopi Senja menyetujui desain kemasan fisik (+Rp 2.200.000).",
      link: `/projects/${brand}?tab=changes`,
    },
    {
      user_id: user.id,
      type: "deadline",
      title: "Deadline mendekat",
      body: "Website Redesign — Nara Studio jatuh tempo dalam 14 hari.",
      link: `/projects/${website}`,
    },
  ]);

  await supabase.from("activity_logs").insert([
    {
      workspace_id: workspace.id,
      project_id: website,
      actor_id: user.id,
      actor_type: "user",
      action: "project.created",
      metadata: { name: "Website Redesign — Nara Studio" },
    },
    {
      workspace_id: workspace.id,
      project_id: website,
      actor_id: user.id,
      actor_type: "user",
      action: "scope.version_created",
      metadata: { version: 1 },
    },
    {
      workspace_id: workspace.id,
      project_id: website,
      actor_type: "client",
      action: "revision.created",
      metadata: { title: "Tambah halaman pricing dan payment gateway" },
    },
    {
      workspace_id: workspace.id,
      project_id: brand,
      actor_id: user.id,
      actor_type: "user",
      action: "change_request.approved",
      metadata: { title: "Desain kemasan fisik" },
    },
    {
      workspace_id: workspace.id,
      project_id: landing,
      actor_id: user.id,
      actor_type: "user",
      action: "invoice.paid",
      metadata: { amount: 6_500_000 },
    },
  ]);

  revalidatePath("/dashboard");
  revalidatePath("/projects");
  revalidatePath("/clients");
  revalidatePath("/analytics");
  redirect("/dashboard?demo=1");
}
