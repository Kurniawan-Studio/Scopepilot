import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { AssistantChat } from "./assistant-chat";

export const metadata: Metadata = { title: "Asisten AI" };

export default function AssistantPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl tracking-tight sm:text-3xl">Asisten AI</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Tanyakan apa saja tentang workspace kamu. Asisten mengambil konteks dari
          seluruh proyek, scope, revisi, dan pembayaran sebelum menjawab.
        </p>
      </div>

      <AssistantChat hasGemini={Boolean(process.env.GEMINI_API_KEY)} />

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        Data dikirim ke model hanya untuk menjawab pertanyaan ini. Tidak ada data
        yang disimpan permanen oleh asisten. Batasi pertanyaan sensitif bila perlu.
      </p>
    </div>
  );
}
