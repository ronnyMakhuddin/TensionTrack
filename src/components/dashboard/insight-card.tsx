"use client";

import { useEffect, useState, useTransition } from "react";
import ReactMarkdown from "react-markdown";
import { RefreshCw, Sparkles } from "lucide-react";
import { dailyInsightAction } from "@/actions/ai";
import { Button } from "@/components/ui/button";

const KEY = "tt-insight";

export function InsightCard({ today }: { today: string }) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved?.day === today) setText(saved.text);
    } catch {}
  }, [today]);

  const generate = () =>
    start(async () => {
      setError(null);
      const res = await dailyInsightAction();
      if (res.ok) {
        setText(res.text);
        try { localStorage.setItem(KEY, JSON.stringify({ day: today, text: res.text })); } catch {}
      } else setError(res.error);
    });

  return (
    <div className="card-soft relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-ai/10 blur-2xl" />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="icon-tile bg-ai-soft text-ai"><Sparkles className="size-5" /></span>
          <div>
            <div className="font-semibold">Insight hari ini</div>
            <div className="text-xs text-muted-foreground">Dibuat Coach AI dari data Anda</div>
          </div>
        </div>
        {text && (
          <Button size="icon" variant="ghost" onClick={generate} disabled={pending} aria-label="Perbarui insight">
            <RefreshCw className={pending ? "animate-spin" : ""} />
          </Button>
        )}
      </div>
      <div className="mt-4 text-sm leading-relaxed">
        {pending && !text ? (
          <div className="space-y-2">
            <div className="h-3 w-11/12 animate-pulse rounded-full bg-secondary" />
            <div className="h-3 w-10/12 animate-pulse rounded-full bg-secondary" />
            <div className="h-3 w-8/12 animate-pulse rounded-full bg-secondary" />
          </div>
        ) : text ? (
          <div className="prose-chat"><ReactMarkdown>{text}</ReactMarkdown></div>
        ) : (
          <div>
            <p className="text-muted-foreground">Dapatkan ringkasan kondisi dan 3 langkah aksi yang disesuaikan dengan catatan Anda.</p>
            <Button onClick={generate} disabled={pending} className="mt-4 bg-ai hover:bg-ai/90">
              <Sparkles /> Buat insight
            </Button>
          </div>
        )}
        {error && <p className="mt-3 rounded-2xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{error}</p>}
      </div>
    </div>
  );
}
