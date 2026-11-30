"use client";

import { Trash2 } from "lucide-react";
import { deleteProject } from "@/lib/actions/projects";
import { SubmitButton } from "@/components/submit-button";

export function DeleteProjectButton({ projectId }: { projectId: string }) {
  return (
    <form
      action={deleteProject}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          "Hapus proyek ini beserta scope, revisi, invoice, dan riwayatnya? Tindakan ini tidak bisa dibatalkan.",
        );
        if (!confirmed) event.preventDefault();
      }}
    >
      <input type="hidden" name="project_id" value={projectId} />
      <SubmitButton variant="outline" pendingLabel="Menghapus…">
        <Trash2 />
        Hapus
      </SubmitButton>
    </form>
  );
}
