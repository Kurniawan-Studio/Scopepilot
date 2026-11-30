"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { clientKey, enforceRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";

export type AssistantState = {
  answer?: string;
  source?: "gemini" | "ringkasan";
  error?: string;
};

const questionSchema = z
  .string()
  .trim()
  .min(3, "Pertanyaan terlalu pendek.")
  .max(600, "Pertanyaan maksimal 600 karakter.");

type Context = {
  workspaceName: string;
  currency: string;
  projects: {
    id: string;
    name: string;
    client: string;
    status: string;
    deadline: string | null;
    progress: number;
    budget: number;
    scopeTitle: string | null;
    revisionLimit: number;
    revisionCount: number;
    pendingChanges: number;
    approvedChanges: number;
    outstanding: number;
  }[];
  totals: {
    projects: number;
    active: number;
    pendingRevisions: number;
    pendingChanges: number;
    outstanding: number;
    revenue: number;
  };
};

function summarize(context: Context, question: string): string {
  const q = question.toLowerCase();
  const { totals, projects } = context;
  const currency = context.currency;

  const lines: string[] = [];

  if (/deadline|tenggat|urgent|terdekat|jatuh tempo/.test(q)) {
    const dated = projects
      .filter((project) => project.deadline && project.status !== "archived")
      .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""));
    lines.push("**Tenggat terdekat**");
    if (dated.length === 0) {
      lines.push("Belum ada proyek dengan tanggal tenggat.");
    } else {
      for (const project of dated.slice(0, 6)) {
        lines.push(
          `• ${project.name} — ${formatDate(project.deadline, "d MMM yyyy")} (${project.status}, progres ${project.progress}%).`,
        );
      }
    }
  } else if (/revisi|revision|kuota|billable/.test(q)) {
    const top = [...projects].sort((a, b) => b.revisionCount - a.revisionCount);
    lines.push("**Ringkasan revisi**");
    lines.push(
      `${totals.pendingRevisions} revisi masih menunggu penyelesaian dari total ${projects.reduce((sum, p) => sum + p.revisionCount, 0)} revisi tercatat.`,
    );
    for (const project of top.slice(0, 5)) {
      lines.push(
        `• ${project.name}: ${project.revisionCount} revisi, kuota ${project.revisionLimit}.`,
      );
    }
    lines.push(
      "Revisi di luar kuota sebaiknya ditandai billable dan diubah menjadi change request.",
    );
  } else if (/bayar|pembayaran|invoice|tagihan|pendapatan|revenue|outstanding|piutang/.test(q)) {
    lines.push("**Ringkasan keuangan**");
    lines.push(
      `Total nilai proyek ${formatCurrency(totals.revenue, currency)}, sudah dibayar ${formatCurrency(totals.revenue - totals.outstanding, currency)}, outstanding ${formatCurrency(totals.outstanding, currency)}.`,
    );
    const debt = projects
      .filter((project) => project.outstanding > 0)
      .sort((a, b) => b.outstanding - a.outstanding);
    for (const project of debt.slice(0, 5)) {
      lines.push(`• ${project.name}: ${formatCurrency(project.outstanding, currency)} belum dibayar.`);
    }
  } else if (/scope|kesepakatan|persetujuan|approve/.test(q)) {
    lines.push("**Status scope**");
    for (const project of projects.slice(0, 6)) {
      lines.push(
        `• ${project.name}: ${project.scopeTitle ?? "belum punya scope"}, kuota revisi ${project.revisionLimit}, ${project.pendingChanges} change request pending.`,
      );
    }
    lines.push(
      "Pastikan scope disetujui klien lewat portal sebelum pekerjaan dimulai.",
    );
  } else {
    lines.push("**Ringkasan workspace**");
    lines.push(
      `${totals.projects} proyek (${totals.active} aktif), ${totals.pendingRevisions} revisi pending, ${totals.pendingChanges} change request pending.`,
    );
    lines.push(
      `Total nilai proyek ${formatCurrency(totals.revenue, currency)} dengan outstanding ${formatCurrency(totals.outstanding, currency)}.`,
    );
    lines.push(
      "Tanya saya tentang deadline, revisi, scope, atau pembayaran untuk analisis yang lebih spesifik.",
    );
  }

  lines.push("");
  lines.push("_Dijawab dari data workspace. Hubungkan Gemini API untuk analisis yang lebih mendalam._");
  return lines.join("\n");
}

async function geminiAnswer(context: Context, question: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const snapshot = {
    workspace: context.workspaceName,
    currency: context.currency,
    totals: context.totals,
    projects: context.projects,
  };

  const prompt = `Kamu adalah asisten manajemen proyek ScopePilot. Jawab pertanyaan freelancer berikut berdasarkan data workspace mereka. Gunakan bahasa Indonesia, ringkas, konkret, dan gunakan Markdown (bullet points) bila perlu. Jangan mengarang data yang tidak ada. Jika data tidak cukup, katakan dengan jelas.\n\nDATA WORKSPACE (JSON):\n${JSON.stringify(snapshot)}\n\nPERTANYAAN: ${question}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 700 },
        }),
      },
    );

    if (!response.ok) return null;

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    return text?.trim() ? text.trim() : null;
  } catch {
    return null;
  }
}

export async function askAssistant(question: string): Promise<AssistantState> {
  const parsed = questionSchema.safeParse(question);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Pertanyaan tidak valid." };
  }

  const { workspace } = await requireUser();

  const headerList = await headers();
  const allowed = await enforceRateLimit(
    await clientKey(headerList, `assistant:${workspace.id}`),
    { limit: 12, windowMs: 60_000 },
  );
  if (!allowed) {
    return { error: "Terlalu banyak pertanyaan. Tunggu sebentar sebelum mencoba lagi." };
  }

  const supabase = await createClient();
  const [{ data: projects }, { data: revisions }, { data: changes }, { data: financials }] =
    await Promise.all([
      supabase
        .from("projects")
        .select("id, name, status, deadline, progress, budget, client:clients(name)")
        .eq("workspace_id", workspace.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("revisions")
        .select("project_id, status, is_billable, ai_verdict, projects!inner(workspace_id)")
        .eq("projects.workspace_id", workspace.id),
      supabase
        .from("change_requests")
        .select("project_id, status, additional_cost, projects!inner(workspace_id)")
        .eq("projects.workspace_id", workspace.id),
      supabase
        .from("project_financials")
        .select("project_id, total_value, outstanding")
        .eq("workspace_id", workspace.id),
    ]);

  const revisionRows = revisions ?? [];
  const changeRows = changes ?? [];

  const scopeByProject = new Map<string, { title: string; revision_limit: number }>();
  const { data: scopes } = await supabase
    .from("scopes")
    .select("project_id, title, revision_limit")
    .eq("is_current", true);
  for (const scope of scopes ?? []) {
    scopeByProject.set(scope.project_id, {
      title: scope.title,
      revision_limit: Number(scope.revision_limit),
    });
  }

  const financeByProject = new Map(
    (financials ?? []).map((row) => [
      row.project_id,
      { total: Number(row.total_value), outstanding: Number(row.outstanding) },
    ]),
  );

  const projectRows = (projects ?? []).map((project) => {
    const client = Array.isArray(project.client)
      ? project.client[0]
      : (project.client as { name?: string } | null);
    return {
      id: project.id,
      name: project.name,
      client: client?.name ?? "-",
      status: project.status,
      deadline: project.deadline,
      progress: Number(project.progress),
      budget: Number(project.budget),
      scopeTitle: scopeByProject.get(project.id)?.title ?? null,
      revisionLimit: scopeByProject.get(project.id)?.revision_limit ?? 0,
      revisionCount: revisionRows.filter((row) => row.project_id === project.id).length,
      pendingChanges: changeRows.filter(
        (row) => row.project_id === project.id && row.status === "pending",
      ).length,
      approvedChanges: changeRows.filter(
        (row) => row.project_id === project.id && row.status === "approved",
      ).length,
      outstanding: financeByProject.get(project.id)?.outstanding ?? 0,
    };
  });

  const context: Context = {
    workspaceName: workspace.name,
    currency: workspace.currency,
    projects: projectRows,
    totals: {
      projects: projectRows.length,
      active: projectRows.filter((project) => project.status === "active").length,
      pendingRevisions: revisionRows.filter((row) => row.status === "pending").length,
      pendingChanges: changeRows.filter((row) => row.status === "pending").length,
      outstanding: projectRows.reduce((sum, project) => sum + project.outstanding, 0),
      revenue: (financials ?? []).reduce(
        (sum, row) => sum + Number(row.total_value),
        0,
      ),
    },
  };

  const gemini = await geminiAnswer(context, parsed.data);
  const answer = gemini ?? summarize(context, parsed.data);

  return {
    answer,
    source: gemini ? "gemini" : "ringkasan",
  };
}
