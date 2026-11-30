"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { Client } from "@/lib/types";
import {
  createClientRecord,
  deleteClientRecord,
  updateClientRecord,
  type ClientActionState,
} from "@/lib/actions/clients";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ClientFormDialog({ client }: { client?: Client }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ClientActionState, FormData>(
    client ? updateClientRecord : createClientRecord,
    null,
  );

  useEffect(() => {
    if (state?.success) setOpen(false);
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {client ? (
          <Button variant="outline" size="sm">
            <Pencil />
            Edit
          </Button>
        ) : (
          <Button>
            <Plus />
            Tambah klien
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{client ? "Edit klien" : "Tambah klien"}</DialogTitle>
          <DialogDescription>
            Informasi ini dipakai untuk portal, invoice, dan notifikasi.
          </DialogDescription>
        </DialogHeader>

        <form action={action} className="space-y-4">
          {client ? (
            <input type="hidden" name="client_id" value={client.id} />
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={`client-name-${client?.id ?? "new"}`}>Nama klien</Label>
            <Input
              id={`client-name-${client?.id ?? "new"}`}
              name="name"
              defaultValue={client?.name}
              placeholder="Nara Studio"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`client-company-${client?.id ?? "new"}`}>Perusahaan</Label>
              <Input
                id={`client-company-${client?.id ?? "new"}`}
                name="company"
                defaultValue={client?.company ?? ""}
                placeholder="PT Nara Kreatif"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`client-email-${client?.id ?? "new"}`}>Email</Label>
              <Input
                id={`client-email-${client?.id ?? "new"}`}
                name="email"
                type="email"
                defaultValue={client?.email ?? ""}
                placeholder="hello@narastudio.id"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`client-notes-${client?.id ?? "new"}`}>Catatan</Label>
            <Textarea
              id={`client-notes-${client?.id ?? "new"}`}
              name="notes"
              defaultValue={client?.notes ?? ""}
              rows={3}
              placeholder="Preferensi komunikasi, alamat penagihan, atau konteks lain."
            />
          </div>

          {state?.error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              {client ? "Simpan perubahan" : "Tambah klien"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteClientButton({ client }: { client: Client }) {
  return (
    <form
      action={deleteClientRecord}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          `Hapus ${client.name}? Proyek yang terhubung akan tetap ada tanpa klien.`,
        );
        if (!confirmed) event.preventDefault();
      }}
    >
      <input type="hidden" name="client_id" value={client.id} />
      <Button type="submit" variant="ghost" size="sm" className="text-red-600">
        <Trash2 />
        Hapus
      </Button>
    </form>
  );
}
