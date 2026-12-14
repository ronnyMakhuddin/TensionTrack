"use client";

import { useEffect, useState } from "react";
import { BookOpen, ChefHat, Dumbbell, Wind, AlertTriangle, ExternalLink, Clock, Check, X } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ARTICLES, DANGER_SIGNS, EXERCISES, QUIZ, RECIPES } from "@/lib/content";
import { BP_CATEGORIES } from "@/lib/bp";
import { Relaxation } from "@/components/info/relaxation";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "edukasi", label: "Edukasi", icon: BookOpen },
  { key: "resep", label: "Resep", icon: ChefHat },
  { key: "latihan", label: "Latihan", icon: Dumbbell },
  { key: "relaksasi", label: "Relaksasi", icon: Wind },
] as const;
type Key = (typeof TABS)[number]["key"];

export function InfoHub({ initialTab }: { initialTab?: string }) {
  const [tab, setTab] = useState<Key>(TABS.some((t) => t.key === initialTab) ? (initialTab as Key) : "edukasi");
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState(null, "", url);
  }, [tab]);
  return (
    <div>
      <div className="-mx-4 mb-5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <div className="flex w-max gap-2">
          {TABS.map((t) => (
            <button key={t.key} type="button" data-active={tab === t.key} onClick={() => setTab(t.key)} className="chip h-11 px-4 text-[15px]">
              <t.icon className="size-[18px]" /> {t.label}
            </button>
          ))}
        </div>
      </div>
      <div key={tab} className="animate-fade-up">
        {tab === "edukasi" && <Education />}
        {tab === "resep" && <Recipes />}
        {tab === "latihan" && <Exercises />}
        {tab === "relaksasi" && <Relaxation />}
      </div>
    </div>
  );
}

function Education() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <section className="card-soft p-5">
          <div className="font-semibold">Kategori tekanan darah</div>
          <div className="mb-3 text-xs text-muted-foreground">Mengacu pedoman ACC/AHA 2017 (mmHg)</div>
          <div className="overflow-hidden rounded-2xl border border-border/70">
            {[
              ["normal", "< 120", "dan < 80"],
              ["meningkat", "120–129", "dan < 80"],
              ["tahap1", "130–139", "atau 80–89"],
              ["tahap2", "≥ 140", "atau ≥ 90"],
              ["krisis", "> 180", "dan/atau > 120"],
            ].map(([k, s, d]) => {
              const c = BP_CATEGORIES[k as keyof typeof BP_CATEGORIES];
              return (
                <div key={k} className="flex items-center gap-3 border-b border-border/70 px-4 py-3 text-sm last:border-0">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.hex }} />
                  <span className={cn("flex-1 font-semibold", c.text)}>{c.label}</span>
                  <span className="w-20 text-right tabular-nums">{s}</span>
                  <span className="w-28 text-right text-muted-foreground tabular-nums">{d}</span>
                </div>
              );
            })}
          </div>
        </section>
        <section className="card-soft p-2 md:p-3">
          <Accordion type="single" collapsible defaultValue="0">
            {ARTICLES.map((a, i) => (
              <AccordionItem key={a.q} value={String(i)} className="border-border/70 px-3 last:border-0">
                <AccordionTrigger className="text-left text-[15px] font-semibold hover:no-underline">{a.q}</AccordionTrigger>
                <AccordionContent className="text-[15px] leading-relaxed text-muted-foreground">{a.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </div>
      <div className="space-y-4">
        <section className="rounded-3xl border border-red-200 bg-red-50 p-5 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100">
          <div className="flex items-center gap-2 font-bold"><AlertTriangle className="size-5" /> Tanda bahaya — segera ke IGD / 119</div>
          <ul className="mt-3 space-y-2 text-sm">
            {DANGER_SIGNS.map((d) => <li key={d} className="flex gap-2"><span>•</span>{d}</li>)}
          </ul>
        </section>
        <Quiz />
      </div>
    </div>
  );
}

function Quiz() {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const done = Object.keys(answers).length === QUIZ.length;
  const score = QUIZ.filter((q, i) => answers[i] === q.answer).length;
  return (
    <section className="card-soft p-5">
      <div className="flex items-center justify-between">
        <div className="font-semibold">Kuis singkat</div>
        <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">{done ? `Skor ${score}/${QUIZ.length}` : `${Object.keys(answers).length}/${QUIZ.length}`}</span>
      </div>
      <ol className="mt-4 space-y-5">
        {QUIZ.map((q, i) => {
          const picked = answers[i];
          return (
            <li key={q.q}>
              <div className="text-sm font-semibold">{i + 1}. {q.q}</div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {q.options.map((o, j) => {
                  const show = picked != null;
                  const right = j === q.answer;
                  return (
                    <button key={o} type="button" disabled={show} onClick={() => setAnswers((a) => ({ ...a, [i]: j }))}
                      className={cn("flex items-center justify-between gap-1 rounded-2xl border px-3 py-2.5 text-left text-sm transition",
                        !show && "border-border/70 bg-secondary/50 hover:border-primary",
                        show && right && "border-emerald-500 bg-emerald-50 font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
                        show && !right && picked === j && "border-red-400 bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
                        show && !right && picked !== j && "border-border/50 opacity-50")}>
                      {o}
                      {show && right && <Check className="size-4 shrink-0" />}
                      {show && !right && picked === j && <X className="size-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              {picked != null && <p className="mt-2 text-xs text-muted-foreground">{q.why}</p>}
            </li>
          );
        })}
      </ol>
      {done && <button type="button" onClick={() => setAnswers({})} className="chip mt-5">Ulangi kuis</button>}
    </section>
  );
}

function Recipes() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {RECIPES.map((r) => {
        const isOpen = open === r.title;
        return (
          <article key={r.title} className="card-soft flex flex-col overflow-hidden">
            <div className="flex h-28 items-center justify-center bg-gradient-to-br from-accent to-amber-50 text-6xl dark:to-amber-500/10">{r.emoji}</div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Clock className="size-3.5" /> {r.time} · <span className="text-emerald-600">rendah garam</span></div>
              <h3 className="mt-1 text-lg font-bold">{r.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{r.desc}</p>
              {isOpen && (
                <div className="mt-4 space-y-4 text-sm">
                  <div>
                    <div className="section-label mb-2">Bahan</div>
                    <ul className="list-disc space-y-1 pl-5">{r.ingredients.map((x) => <li key={x}>{x}</li>)}</ul>
                  </div>
                  <div>
                    <div className="section-label mb-2">Cara membuat</div>
                    <ol className="list-decimal space-y-1 pl-5">{r.steps.map((x) => <li key={x}>{x}</li>)}</ol>
                  </div>
                </div>
              )}
              <button type="button" onClick={() => setOpen(isOpen ? null : r.title)} className="chip mt-4 w-fit">{isOpen ? "Tutup resep" : "Lihat resep"}</button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function Exercises() {
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
        Jangan berolahraga bila tensi sedang ≥ 180/110 mmHg, dan hentikan bila muncul nyeri dada, pusing berat, atau sesak. Konsultasikan dulu jika Anda punya penyakit jantung.
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {EXERCISES.map((e) => (
          <article key={e.title} className="card-soft p-5">
            <div className="flex items-start gap-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-3xl">{e.emoji}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold">{e.title}</h3>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">{e.level}</span>
                </div>
                <div className="text-xs font-semibold text-primary">{e.dur}</div>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{e.desc}</p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {e.tips.map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-500" />{t}</li>)}
            </ul>
            <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(e.q)}`} target="_blank" rel="noreferrer" className="chip mt-4 w-fit">
              <ExternalLink className="size-4" /> Cari video panduan
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
