import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const context = await getSessionContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const { data: projects, error } = await supabase
    .from("projects")
    .select(
      "*, client:clients(*), scopes(*), revisions(*), change_requests(*), invoices(*, payments(*))",
    )
    .eq("workspace_id", context.workspace.id)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const payload = {
    exported_at: new Date().toISOString(),
    app: "ScopePilot",
    workspace: context.workspace,
    profile: context.profile,
    projects: projects ?? [],
  };

  const filename = `scopepilot-${context.workspace.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-${new Date().toISOString().slice(0, 10)}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
