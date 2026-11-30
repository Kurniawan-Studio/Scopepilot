import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getProject } from "@/lib/data";
import { updateProject } from "@/lib/actions/projects";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Edit proyek" };

export default async function EditProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const { workspace } = await requireUser();
  const project = await getProject(id, workspace.id);

  if (!project) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3">
          <Link href={`/projects/${project.id}`}>
            <ArrowLeft />
            Kembali ke proyek
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Edit proyek</h1>
        <p className="mt-1 text-sm text-muted-foreground">{project.name}</p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <form action={updateProject} className="space-y-6">
        <input type="hidden" name="project_id" value={project.id} />

        <Card>
          <CardHeader>
            <CardTitle>Detail proyek</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Nama proyek</Label>
              <Input id="name" name="name" defaultValue={project.name} required />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="description">Deskripsi</Label>
              <Textarea
                id="description"
                name="description"
                defaultValue={project.description ?? ""}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select id="status" name="status" defaultValue={project.status}>
                <option value="draft">Draft</option>
                <option value="active">Aktif</option>
                <option value="on_hold">Ditahan</option>
                <option value="completed">Selesai</option>
                <option value="archived">Arsip</option>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="progress">Progress (%)</Label>
              <Input
                id="progress"
                name="progress"
                type="number"
                min="0"
                max="100"
                defaultValue={project.progress}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="budget">Nilai proyek</Label>
              <Input
                id="budget"
                name="budget"
                type="number"
                min="0"
                step="1000"
                defaultValue={project.budget}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deadline">Deadline</Label>
              <Input
                id="deadline"
                name="deadline"
                type="date"
                defaultValue={project.deadline ?? ""}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="outline">
            <Link href={`/projects/${project.id}`}>Batal</Link>
          </Button>
          <SubmitButton pendingLabel="Menyimpan…">Simpan perubahan</SubmitButton>
        </div>
      </form>
    </div>
  );
}
