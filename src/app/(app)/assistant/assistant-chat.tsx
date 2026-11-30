"use client";

import { useRef, useState, useTransition } from "react";
import { Bot, CornerDownLeft, Loader2, Sparkles, User } from "lucide-react";
import { askAssistant } from "@/lib/actions/assistant";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  source?: "gemini" | "ringkasan";
};

const suggestions = [
  "Proyek mana yang deadline-nya paling dekat?",
  "Ringkas status revisi dan sisa kuota semua proyek.",
  "Berapa outstanding pembayaran dan proyek apa saja yang belum lunas?",
  "Apa saja change request yang masih menunggu persetujuan?",
];

function InlineText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={index} className="font-semibold text-foreground">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("_") && part.endsWith("_")) {
          return (
            <em key={index} className="text-muted-foreground">
              {part.slice(1, -1)}
            </em>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

function Answer({ text }: { text: string }) {
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
      {text.split("\n").map((line, index) => {
        if (!line.trim()) return <div key={index} className="h-2" />;
        if (line.startsWith("•")) {
          return (
            <p key={index} className="flex gap-2 pl-1">
              <span className="text-primary">•</span>
              <span>
                <InlineText text={line.slice(1).trim()} />
              </span>
            </p>
          );
        }
        return (
          <p key={index}>
            <InlineText text={line} />
          </p>
        );
      })}
    </div>
  );
}

export function AssistantChat({ hasGemini }: { hasGemini: boolean }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  function ask(text: string) {
    const value = text.trim();
    if (!value || pending) return;

    setError(null);
    setQuestion("");
    setMessages((current) => [
      ...current,
      { id: nextId.current++, role: "user", text: value },
    ]);

    startTransition(async () => {
      const result = await askAssistant(value);
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          text: result.answer ?? "Tidak ada jawaban.",
          source: result.source,
        },
      ]);
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      });
    });
  }

  return (
    <div className="flex h-[min(72vh,720px)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">Asisten ScopePilot</p>
            <p className="text-xs text-muted-foreground">
              {hasGemini
                ? "Gemini aktif · data workspace real-time"
                : "Mode ringkasan · tambahkan GEMINI_API_KEY untuk analisis penuh"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setMessages([]);
            setError(null);
          }}
          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Hapus riwayat
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-xl py-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-xl border border-border bg-muted">
              <Bot className="size-5 text-primary" />
            </div>
            <h2 className="mt-4 font-display text-xl">Ada yang ingin kamu tanyakan?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Asisten membaca proyek, scope, revisi, change request, dan data
              keuangan workspace kamu.
            </p>
            <div className="mt-6 grid gap-2 text-left sm:grid-cols-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => ask(suggestion)}
                  className="rounded-xl border border-border bg-background px-3.5 py-3 text-left text-xs leading-relaxed text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
          >
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                message.role === "user"
                  ? "bg-muted text-muted-foreground"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              {message.role === "user" ? (
                <User className="size-4" />
              ) : (
                <Bot className="size-4" />
              )}
            </span>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-background"
              }`}
            >
              {message.role === "user" ? (
                <p className="text-sm leading-relaxed">{message.text}</p>
              ) : (
                <>
                  <Answer text={message.text} />
                  <p className="mt-3 text-[10px] uppercase tracking-wider text-muted-foreground/70">
                    {message.source === "gemini" ? "Dianalisis Gemini" : "Ringkasan data"}
                  </p>
                </>
              )}
            </div>
          </div>
        ))}

        {pending ? (
          <div className="flex gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Bot className="size-4" />
            </span>
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Membaca data workspace…
            </div>
          </div>
        ) : null}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border bg-background p-3">
        {error ? (
          <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(question);
          }}
          className="flex items-end gap-2"
        >
          <Textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                ask(question);
              }
            }}
            placeholder="Tanya tentang proyek, revisi, deadline, atau pembayaran…"
            rows={1}
            className="max-h-32 min-h-10 flex-1 resize-none"
            disabled={pending}
          />
          <Button type="submit" size="icon" disabled={pending || !question.trim()}>
            {pending ? <Loader2 className="animate-spin" /> : <CornerDownLeft />}
            <span className="sr-only">Kirim pertanyaan</span>
          </Button>
        </form>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          Jawaban membantu, bukan pengganti penilaianmu. Selalu cek data asli sebelum
          menyetujui pekerjaan tambahan.
        </p>
      </div>
    </div>
  );
}
