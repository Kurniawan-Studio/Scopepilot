"use client";

import { useActionState, useState } from "react";
import { Loader2, Save, ShieldCheck, Trash2 } from "lucide-react";
import type { Profile, Workspace } from "@/lib/types";
import {
  deleteAccount,
  sendPasswordResetEmail,
  updatePreferences,
  updateProfile,
  updateWorkspace,
  type SettingsState,
} from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const currencies = ["IDR", "USD", "EUR", "SGD", "MYR", "AUD"];
const locales = [
  { value: "id-ID", label: "Bahasa Indonesia" },
  { value: "en-US", label: "English (US)" },
];

function Message({ state }: { state: SettingsState }) {
  if (state?.error) {
    return (
      <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        {state.error}
      </p>
    );
  }
  if (state?.success) {
    return (
      <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        {state.success}
      </p>
    );
  }
  return null;
}

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    updateProfile,
    null,
  );

  return (
    <form action={action} className="grid gap-4">
      <div className="space-y-2">
        <Label htmlFor="full_name">Nama lengkap</Label>
        <Input
          id="full_name"
          name="full_name"
          defaultValue={profile.full_name ?? ""}
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="profile_currency">Mata uang default</Label>
          <Select
            id="profile_currency"
            name="currency"
            defaultValue={profile.currency}
          >
            {currencies.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="locale">Bahasa</Label>
          <Select id="locale" name="locale" defaultValue={profile.locale}>
            {locales.map((locale) => (
              <option key={locale.value} value={locale.value}>
                {locale.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <Message state={state} />
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          Simpan profil
        </Button>
      </div>
    </form>
  );
}

export function WorkspaceForm({ workspace }: { workspace: Workspace }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    updateWorkspace,
    null,
  );

  return (
    <form action={action} className="grid gap-4">
      <div className="space-y-2">
        <Label htmlFor="workspace_name">Nama workspace</Label>
        <Input
          id="workspace_name"
          name="name"
          defaultValue={workspace.name}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="workspace_currency">Mata uang workspace</Label>
        <Select
          id="workspace_currency"
          name="currency"
          defaultValue={workspace.currency}
        >
          {currencies.map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </Select>
        <p className="text-xs text-muted-foreground">
          Dipakai untuk semua nilai proyek, invoice, dan laporan.
        </p>
      </div>
      <Message state={state} />
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          Simpan workspace
        </Button>
      </div>
    </form>
  );
}

function PreferenceCheckbox({
  name,
  label,
  description,
  defaultChecked,
}: {
  name: string;
  label: string;
  description: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card px-3.5 py-3">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 accent-[var(--color-primary)]"
      />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {description}
        </span>
      </span>
    </label>
  );
}

export function PreferencesForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    updatePreferences,
    null,
  );
  const [theme, setTheme] = useState(profile.theme ?? "system");

  function changeTheme(value: string) {
    const next = value as Profile["theme"];
    setTheme(next);
    try {
      localStorage.setItem("scopepilot-theme", next);
      document.documentElement.dataset.theme =
        next === "system"
          ? window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
          : next;
    } catch {
      // Storage may be disabled; the server value still persists.
    }
  }

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="theme">Tampilan</Label>
        <Select
          id="theme"
          name="theme"
          value={theme}
          onChange={(event) => changeTheme(event.target.value)}
        >
          <option value="system">Ikuti sistem</option>
          <option value="light">Terang</option>
          <option value="dark">Gelap</option>
        </Select>
      </div>

      <div className="grid gap-2">
        <PreferenceCheckbox
          name="notify_in_app"
          label="Notifikasi di aplikasi"
          description="Tampilkan notifikasi di halaman Notifikasi dan badge sidebar."
          defaultChecked={profile.notify_in_app !== false}
        />
        <PreferenceCheckbox
          name="notify_email"
          label="Email notifikasi"
          description="Kirim email transaksional melalui Resend (jika dikonfigurasi)."
          defaultChecked={profile.notify_email !== false}
        />
        <PreferenceCheckbox
          name="notify_revision"
          label="Revisi baru"
          description="Notifikasi saat klien mengirim revisi atau permintaan baru."
          defaultChecked={profile.notify_revision !== false}
        />
        <PreferenceCheckbox
          name="notify_approval"
          label="Persetujuan & change request"
          description="Notifikasi saat scope atau change request diputuskan."
          defaultChecked={profile.notify_approval !== false}
        />
        <PreferenceCheckbox
          name="notify_deadline"
          label="Pengingat deadline"
          description="Pengingat proyek yang mendekati tenggat."
          defaultChecked={profile.notify_deadline !== false}
        />
        <PreferenceCheckbox
          name="notify_invoice"
          label="Invoice & pembayaran"
          description="Notifikasi saat invoice dibuat atau dibayar."
          defaultChecked={profile.notify_invoice !== false}
        />
        <PreferenceCheckbox
          name="privacy_analytics"
          label="Izinkan analitik penggunaan"
          description="Aktifkan pengumpulan metrik anonim untuk perbaikan produk."
          defaultChecked={profile.privacy_analytics === true}
        />
      </div>

      <Message state={state} />
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          Simpan preferensi
        </Button>
      </div>
    </form>
  );
}

export function DangerZone() {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    deleteAccount,
    null,
  );

  return (
    <form action={action} className="space-y-3">
      <p className="text-xs leading-relaxed text-muted-foreground">
        Menghapus akun akan menghapus workspace, proyek, scope, revisi, invoice,
        dan file terkait secara permanen. Tindakan ini tidak bisa dibatalkan.
      </p>
      <Input
        name="confirmation"
        placeholder="Ketik HAPUS untuk mengonfirmasi"
        required
        autoComplete="off"
      />
      <Message state={state} />
      <Button type="submit" variant="destructive" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Trash2 />}
        Hapus akun permanen
      </Button>
    </form>
  );
}

export function SecurityPanel() {
  const [state, action, pending] = useActionState<SettingsState, FormData>(
    async () => sendPasswordResetEmail(),
    null,
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-sm">
        <p className="flex items-center gap-2 font-medium">
          <ShieldCheck className="size-4 text-emerald-600" />
          Row Level Security aktif
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Semua query dibatasi ke workspace yang menjadi keanggotaanmu. Kunci
          service role hanya dipakai di server untuk portal klien.
        </p>
      </div>

      <form action={action}>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          Kirim link reset password
        </Button>
      </form>
      <Message state={state} />
    </div>
  );
}
