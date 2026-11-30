"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset, type AuthState } from "@/lib/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";

export function ForgotForm() {
  const [state, action] = useActionState<AuthState, FormData>(
    requestPasswordReset,
    null,
  );

  return (
    <div className="space-y-5">
      <form action={action} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email terdaftar</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="kamu@studio.com"
            required
          />
        </div>

        {state?.error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        ) : null}

        {state?.message ? (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {state.message}
          </p>
        ) : null}

        <SubmitButton className="w-full" pendingLabel="Mengirim…">
          Kirim link reset
        </SubmitButton>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Ingat password?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}
