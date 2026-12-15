"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import ReactMarkdown from "react-markdown";
import { ArrowUp, Loader2, Sparkles, Trash2 } from "lucide-react";
import { clearChatAction } from "@/actions/ai";
import { cn } from "@/lib/utils";
import type { AiMessage } from "@/lib/types";

const SUGGESTIONS = [
  "Bagaimana tren tensi saya minggu ini?",
  "Buatkan rencana 7 hari menurunkan tensi",
  "Menu makan malam rendah garam ala Indonesia",
  "Kenapa tensi pagi saya sering tinggi?",
  "Olahraga apa yang aman untuk saya?",
  "Tips agar tidak lupa minum obat",
];

type Msg = Pick<AiMessage, "id" | "role" | "content">;

export function CoachChat({ initial, firstName, configured }: { initial: AiMessage[]; firstName: string; configured: boolean }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [clearing, startClear] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || streaming) return;
    setInput("");
    const id = crypto.randomUUID();
    setMessages((m) => [...m, { id: `u-${id}`, role: "user", content }, { id: `a-${id}`, role: "assistant", content: "" }]);
    setStreaming(true);
    const update = (fn: (prev: string) => string) =>
      setMessages((m) => m.map((x) => (x.id === `a-${id}` ? { ...x, content: fn(x.content) } : x)));
    try {
      const res = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: content }) });
      if (!res.ok || !res.body) {
        const errText = (await res.text().catch(() => "")) || "Gagal menghubungi AI.";
        update(() => `_${errText}_`);
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        update((prev) => prev + chunk);
      }
      update((prev) => prev || "_Tidak ada jawaban dari AI. Coba kirim ulang._");
    } catch {
      update((prev) => prev + "\n\n_Koneksi terputus. Coba lagi._");
    } finally {
      setStreaming(false);
      taRef.current?.focus();
    }
  }

  return (
    <div className="-mt-1 flex min-h-[calc(100dvh-13rem)] flex-col lg:min-h-[calc(100dvh-5rem)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="icon-tile size-11 bg-ai text-white shadow-md shadow-indigo-500/30"><Sparkles className="size-5" /></span>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Coach Tensi</h1>
            <p className="text-xs text-muted-foreground">AI gratis via OpenRouter · membaca catatan Anda</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button type="button" disabled={clearing || streaming}
            onClick={() => { if (confirm("Hapus semua percakapan?")) startClear(async () => { await clearChatAction(); setMessages([]); }); }}
            className="chip h-9 shrink-0 whitespace-nowrap text-xs text-muted-foreground">
            <Trash2 className="size-4" /> Hapus chat
          </button>
        )}
      </div>

      {!configured && (
        <div className="mb-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
          Fitur AI belum aktif. Admin perlu mengisi <code>OPENROUTER_API_KEY</code> di environment server.
        </div>
      )}

      <div className="flex-1 space-y-4">
        {messages.length === 0 ? (
          <div className="card-soft p-6 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-3xl bg-ai-soft text-ai"><Sparkles className="size-7" /></div>
            <h2 className="mt-4 text-lg font-bold">Halo {firstName}, ada yang bisa saya bantu?</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">Saya bisa menjelaskan tren tensi Anda, menyusun menu rendah garam, rencana olahraga, hingga tips mengelola stres.</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="rounded-2xl border border-border/70 bg-secondary/50 p-3 text-left text-sm font-medium transition hover:border-ai hover:bg-ai-soft active:scale-[.98]">{s}</button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              {m.role === "assistant" && <span className="mr-2 mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-ai-soft text-ai"><Sparkles className="size-4" /></span>}
              <div className={cn("max-w-[85%] rounded-3xl px-4 py-3 text-[15px] leading-relaxed",
                m.role === "user" ? "rounded-br-lg bg-primary text-primary-foreground" : "card-soft rounded-tl-lg")}>
                {m.role === "assistant" ? (
                  m.content ? <div className="prose-chat"><ReactMarkdown>{m.content}</ReactMarkdown></div>
                    : <span className="inline-flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Coach sedang berpikir…</span>
                ) : <p className="whitespace-pre-wrap">{m.content}</p>}
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {messages.length > 0 && !streaming && (
        <div className="-mx-4 mt-4 overflow-x-auto px-4 [scrollbar-width:none]">
          <div className="flex w-max gap-2">
            {SUGGESTIONS.slice(0, 4).map((s) => <button key={s} type="button" onClick={() => send(s)} className="chip text-xs">{s}</button>)}
          </div>
        </div>
      )}

      {/* Dock input: latar solid sampai bawah layar agar pesan tidak terlihat di balik input & menu */}
      <div className="sticky bottom-0 z-30 -mx-4 -mb-32 mt-3 bg-background px-4 pb-32 pt-3 md:-mx-6 md:px-6 lg:-mx-8 lg:-mb-12 lg:px-8 lg:pb-6">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 h-6 bg-gradient-to-t from-background to-transparent" />
      <form onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="flex items-end gap-2 rounded-3xl border border-border/70 bg-card p-2 shadow-lg shadow-slate-900/5">
        <textarea ref={taRef} value={input} onChange={(e) => setInput(e.target.value)} rows={1} maxLength={2000}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
          placeholder="Tanya Coach Tensi…" className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground" />
        <button type="submit" disabled={!input.trim() || streaming} aria-label="Kirim"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ai text-white transition disabled:opacity-40 active:scale-95">
          {streaming ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
        </button>
      </form>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">Coach AI bisa keliru dan bukan pengganti dokter. Darurat? Hubungi 119.</p>
      </div>
    </div>
  );
}
