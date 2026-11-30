/**
 * Thin Resend client using fetch so the app has no extra runtime dependency.
 * Missing credentials are a no-op: in-app notifications still work.
 */

type EmailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  tags?: Record<string, string>;
};

export async function sendEmail(input: EmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, reason: "not_configured" as const };

  const from = process.env.RESEND_FROM ?? "ScopePilot <onboarding@resend.dev>";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html,
        tags: input.tags,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return { sent: false, reason: await response.text() };
    }

    return { sent: true as const };
  } catch {
    return { sent: false, reason: "network_error" as const };
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function notificationEmail(input: {
  title: string;
  body?: string | null;
  link?: string | null;
  appUrl: string;
}) {
  const href = input.link
    ? new URL(input.link, input.appUrl).toString()
    : input.appUrl;

  return {
    subject: `[ScopePilot] ${input.title}`,
    text: `${input.title}\n\n${input.body ?? ""}\n\nBuka: ${href}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;padding:24px;color:#171b19">
      <p style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#69736d">ScopePilot</p>
      <h1 style="font-size:20px;margin:8px 0 16px">${escapeHtml(input.title)}</h1>
      <p style="font-size:14px;line-height:1.6;color:#4b554f">${escapeHtml(input.body ?? "")}</p>
      <p style="margin-top:24px"><a href="${escapeHtml(href)}" style="background:#135c47;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-size:14px">Buka proyek</a></p>
      <p style="font-size:11px;color:#8b948e;margin-top:24px">Notifikasi ini dikirim karena kamu mengaktifkan email notifikasi di pengaturan.</p>
    </div>`,
  };
}
