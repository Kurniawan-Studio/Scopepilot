import type { AiRisk, AiVerdict, Scope } from "@/lib/types";

export interface AnalysisResult {
  verdict: AiVerdict;
  risk: AiRisk;
  summary: string;
  recommendation: string;
  suggestedPrice: number | null;
  suggestedDays: number | null;
  source: "gemini" | "heuristic";
}

export interface AnalysisInput {
  projectName: string;
  kind: "revision" | "change_request";
  requestTitle: string;
  requestDescription: string;
  scope: Pick<
    Scope,
    | "original_price"
    | "requirements"
    | "deliverables"
    | "included_services"
    | "excluded_services"
    | "revision_limit"
  > | null;
  revisionCount?: number;
}

const OUT_OF_SCOPE_SIGNALS = [
  "fitur baru",
  "halaman baru",
  "new page",
  "new feature",
  "redesign",
  "ganti konsep",
  "ganti arah",
  "integrasi",
  "integration",
  "api",
  "payment gateway",
  "login",
  "dashboard baru",
  "mobile app",
  "aplikasi mobile",
  "copywriting",
  "logo baru",
  "branding",
  "maintenance",
  "seo",
  "training",
  "tambahan",
  "additional",
  "di luar",
  "out of scope",
  "bahasa inggris",
  "multibahasa",
];

const IN_SCOPE_SIGNALS = [
  "typo",
  "salah ketik",
  "ganti teks",
  "ubah teks",
  "warna",
  "color",
  "spacing",
  "jarak",
  "font",
  "gambar",
  "image",
  "layout",
  "revisi",
  "perbaikan",
  "bug",
  "fix",
  "responsive",
  "copy",
];

const HEAVY_SIGNALS = ["integrasi", "payment", "api", "login", "dashboard", "mobile"];

function includesAny(text: string, signals: string[]) {
  return signals.some((signal) => text.includes(signal));
}

function estimate(input: AnalysisInput, verdict: AiVerdict) {
  const base = Number(input.scope?.original_price ?? 0);
  const haystack = `${input.requestTitle} ${input.requestDescription}`.toLowerCase();
  const heavy = includesAny(haystack, HEAVY_SIGNALS);

  if (verdict === "out_of_scope") {
    const ratio = heavy ? 0.22 : 0.12;
    return {
      suggestedPrice: Math.max(500_000, Math.round((base * ratio) / 50_000) * 50_000),
      suggestedDays: heavy ? 7 : 3,
    };
  }

  if (verdict === "in_scope" && input.revisionCount !== undefined) {
    const limit = input.scope?.revision_limit ?? 0;
    if (limit > 0 && input.revisionCount >= limit) {
      return {
        suggestedPrice: Math.max(250_000, Math.round((base * 0.05) / 50_000) * 50_000),
        suggestedDays: 2,
      };
    }
  }

  return { suggestedPrice: null, suggestedDays: null };
}

function result(
  input: AnalysisInput,
  verdict: AiVerdict,
  risk: AiRisk,
  summary: string,
  recommendation: string,
): AnalysisResult {
  return {
    verdict,
    risk,
    summary,
    recommendation,
    ...estimate(input, verdict),
    source: "heuristic",
  };
}

function heuristic(input: AnalysisInput): AnalysisResult {
  const haystack = `${input.requestTitle} ${input.requestDescription}`.toLowerCase();
  const scopeText = [
    input.scope?.requirements,
    input.scope?.deliverables,
    input.scope?.included_services?.join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const excludedText = input.scope?.excluded_services?.join(" ").toLowerCase() ?? "";

  const limit = input.scope?.revision_limit ?? 0;
  const used = input.revisionCount ?? 0;
  const limitReached = limit > 0 && used >= limit;

  if (
    includesAny(haystack, OUT_OF_SCOPE_SIGNALS) ||
    (excludedText && includesAny(haystack, [excludedText]))
  ) {
    return result(
      input,
      "out_of_scope",
      "high",
      "Permintaan ini mengandung pekerjaan yang biasanya berada di luar kesepakatan awal, seperti fitur atau deliverable baru.",
      "Ajukan sebagai change request dengan estimasi biaya dan penyesuaian deadline sebelum dikerjakan.",
    );
  }

  if (scopeText && includesAny(scopeText, [haystack]) && haystack.length > 8) {
    return result(
      input,
      limitReached ? "out_of_scope" : "in_scope",
      limitReached ? "high" : "low",
      limitReached
        ? `Permintaan cocok dengan scope, tetapi batas revisi (${limit}) sudah terpakai.`
        : "Permintaan ini cocok dengan deliverable atau layanan yang sudah tercantum di scope.",
      limitReached
        ? "Tawarkan sebagai revisi berbayar karena kuota revisi sudah habis."
        : "Kerjakan sebagai bagian dari revisi yang sudah termasuk dalam paket.",
    );
  }

  if (includesAny(haystack, IN_SCOPE_SIGNALS)) {
    return result(
      input,
      limitReached ? "out_of_scope" : "in_scope",
      limitReached ? "high" : "low",
      limitReached
        ? `Permintaan terlihat seperti revisi minor, tetapi batas revisi (${limit}) sudah terpakai.`
        : "Permintaan terlihat seperti revisi minor yang masih relevan dengan pekerjaan awal.",
      limitReached
        ? "Tawarkan sebagai revisi berbayar atau change request karena limit revisi sudah habis."
        : `Masukkan sebagai revisi included. Sisa kuota revisi: ${Math.max(limit - used, 0)}.`,
    );
  }

  return result(
    input,
    "unclear",
    limitReached ? "high" : "medium",
    "Permintaan belum bisa dipetakan dengan yakin ke scope yang disepakati. Perlu klarifikasi detail pekerjaan.",
    "Minta klarifikasi ke klien, lalu putuskan apakah masuk revisi included atau change request berbayar.",
  );
}

function clampVerdict(value: unknown): AiVerdict {
  return value === "in_scope" || value === "out_of_scope" || value === "unclear"
    ? value
    : "unclear";
}

function clampRisk(value: unknown): AiRisk {
  return value === "low" || value === "medium" || value === "high" ? value : "medium";
}

function clampNumber(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : null;
}

export async function analyzeRequest(input: AnalysisInput): Promise<AnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return heuristic(input);

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const scope = input.scope;
  const fallback = heuristic(input);

  const prompt = `Kamu adalah asisten manajemen scope untuk freelancer. Analisis permintaan klien berikut terhadap kesepakatan proyek. Beri estimasi harga tambahan dalam Rupiah dan estimasi hari kerja bila pekerjaan di luar scope atau melebihi batas revisi.

PROYEK: ${input.projectName}
JENIS PERMINTAAN: ${input.kind === "revision" ? "revisi" : "change request"}
JUDUL: ${input.requestTitle}
DESKRIPSI: ${input.requestDescription || "(kosong)"}

SCOPE SAAT INI:
- Harga awal: ${scope?.original_price ?? 0}
- Requirements: ${scope?.requirements || "(belum diisi)"}
- Deliverables: ${scope?.deliverables || "(belum diisi)"}
- Termasuk: ${scope?.included_services?.join(", ") || "(belum diisi)"}
- Tidak termasuk: ${scope?.excluded_services?.join(", ") || "(belum diisi)"}
- Limit revisi: ${scope?.revision_limit ?? 0}
- Revisi terpakai: ${input.revisionCount ?? 0}

Tentukan:
1. verdict: "in_scope", "out_of_scope", atau "unclear"
2. risk: "low", "medium", atau "high"
3. summary: ringkasan 1-2 kalimat dalam bahasa Indonesia
4. recommendation: saran tindakan konkret dalam bahasa Indonesia
5. suggested_price: angka Rupiah untuk pekerjaan tambahan, atau 0 bila tidak perlu biaya tambahan
6. suggested_days: jumlah hari kerja tambahan, atau 0 bila tidak ada

Balas hanya JSON valid dengan field verdict, risk, summary, recommendation, suggested_price, suggested_days.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model,
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
            responseSchema: {
              type: "object",
              properties: {
                verdict: {
                  type: "string",
                  enum: ["in_scope", "out_of_scope", "unclear"],
                },
                risk: { type: "string", enum: ["low", "medium", "high"] },
                summary: { type: "string" },
                recommendation: { type: "string" },
                suggested_price: { type: "number" },
                suggested_days: { type: "number" },
              },
              required: [
                "verdict",
                "risk",
                "summary",
                "recommendation",
                "suggested_price",
                "suggested_days",
              ],
            },
          },
        }),
      },
    );

    if (!response.ok) return fallback;

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return fallback;

    const parsed = JSON.parse(text) as Record<string, unknown>;
    const price = clampNumber(parsed.suggested_price) ?? fallback.suggestedPrice;
    const days = clampNumber(parsed.suggested_days) ?? fallback.suggestedDays;

    return {
      verdict: clampVerdict(parsed.verdict),
      risk: clampRisk(parsed.risk),
      summary: String(parsed.summary ?? "").slice(0, 600) || fallback.summary,
      recommendation:
        String(parsed.recommendation ?? "").slice(0, 600) || fallback.recommendation,
      suggestedPrice: price === 0 ? null : price,
      suggestedDays: days === 0 ? null : days,
      source: "gemini",
    };
  } catch {
    return fallback;
  }
}
