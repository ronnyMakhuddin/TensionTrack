"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Pause, Play, Sparkles, Square, Volume2 } from "lucide-react";
import { relaxationScriptAction } from "@/actions/ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SOUNDS } from "@/lib/content";
import { playAmbient, type AmbientKind } from "@/lib/ambient";
import { cn } from "@/lib/utils";

const PATTERNS = {
  "4-7-8": { name: "4-7-8 (menenangkan)", steps: [["Tarik napas", 4], ["Tahan", 7], ["Hembuskan", 8]] as [string, number][] },
  kotak: { name: "Kotak 4-4-4-4", steps: [["Tarik napas", 4], ["Tahan", 4], ["Hembuskan", 4], ["Tahan", 4]] as [string, number][] },
  lambat: { name: "Lambat 5-5", steps: [["Tarik napas", 5], ["Hembuskan", 5]] as [string, number][] },
};
type P = keyof typeof PATTERNS;

export function Relaxation() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Breathing />
      <div className="space-y-4">
        <Sounds />
        <AiScript />
      </div>
    </div>
  );
}

function Breathing() {
  const [pattern, setPattern] = useState<P>("4-7-8");
  const [running, setRunning] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [count, setCount] = useState(0);
  const [cycles, setCycles] = useState(0);
  const steps = PATTERNS[pattern].steps;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setCount((c) => {
        const [, dur] = steps[stepIdx];
        if (c + 1 >= dur) {
          const next = (stepIdx + 1) % steps.length;
          if (next === 0) setCycles((x) => x + 1);
          setStepIdx(next);
          return 0;
        }
        return c + 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, stepIdx, steps]);

  const [label, dur] = steps[stepIdx];
  const prev = steps[(stepIdx - 1 + steps.length) % steps.length][0];
  const scale = !running ? 0.7 : label === "Tarik napas" ? 1 : label === "Hembuskan" ? 0.6 : prev === "Tarik napas" ? 1 : 0.6;

  return (
    <section className="card-soft flex flex-col items-center p-6 text-center">
      <div className="self-start text-left">
        <div className="font-semibold">Latihan napas terpandu</div>
        <div className="text-xs text-muted-foreground">Lakukan 4–6 siklus, 2 kali sehari</div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {(Object.keys(PATTERNS) as P[]).map((k) => (
          <button key={k} type="button" data-active={pattern === k} className="chip text-xs"
            onClick={() => { setPattern(k); setRunning(false); setStepIdx(0); setCount(0); setCycles(0); }}>{PATTERNS[k].name}</button>
        ))}
      </div>
      <div className="relative my-8 flex size-64 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-primary/10" />
        <div
          className="absolute inset-4 rounded-full bg-gradient-to-br from-primary to-ai shadow-2xl shadow-teal-500/30"
          style={{ transform: `scale(${scale})`, transition: `transform ${running ? dur : 0.6}s ease-in-out` }}
        />
        <div className="relative text-white">
          <div className="text-lg font-semibold">{running ? label : "Siap?"}</div>
          <div className="text-5xl font-extrabold tabular-nums">{running ? dur - count : "—"}</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Button size="lg" onClick={() => setRunning((r) => !r)}>{running ? <><Pause /> Jeda</> : <><Play /> Mulai</>}</Button>
        {(running || cycles > 0) && <Button size="lg" variant="secondary" onClick={() => { setRunning(false); setStepIdx(0); setCount(0); setCycles(0); }}><Square /> Ulang</Button>}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Siklus selesai: <b className="text-foreground">{cycles}</b></p>
    </section>
  );
}

function Sounds() {
  const [playing, setPlaying] = useState<AmbientKind | null>(null);
  const [volume, setVolume] = useState(0.6);
  const handle = useRef<ReturnType<typeof playAmbient> | null>(null);
  useEffect(() => () => handle.current?.stop(), []);
  const toggle = (kind: AmbientKind) => {
    handle.current?.stop();
    handle.current = null;
    if (playing === kind) { setPlaying(null); return; }
    handle.current = playAmbient(kind, volume);
    setPlaying(kind);
  };
  return (
    <section className="card-soft p-5">
      <div className="font-semibold">Suara alam</div>
      <div className="text-xs text-muted-foreground">Putar sambil berlatih napas atau menjelang tidur</div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {SOUNDS.map((s) => (
          <button key={s.kind} type="button" onClick={() => toggle(s.kind)}
            className={cn("flex items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[.99]",
              playing === s.kind ? "border-primary bg-accent" : "border-border/70 bg-secondary/40")}>
            <span className="text-2xl">{s.emoji}</span>
            <span className="flex-1 text-sm font-semibold leading-tight">{s.title}</span>
            <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", playing === s.kind ? "bg-primary text-primary-foreground" : "bg-card")}>
              {playing === s.kind ? <Pause className="size-4" /> : <Play className="size-4" />}
            </span>
          </button>
        ))}
      </div>
      {playing && (
        <label className="mt-4 flex items-center gap-3 text-xs text-muted-foreground">
          <Volume2 className="size-4" />
          <input type="range" min={0.1} max={1} step={0.05} value={volume} className="flex-1 accent-[hsl(var(--primary))]"
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              handle.current?.setVolume(v);
            }} />
        </label>
      )}
    </section>
  );
}

function AiScript() {
  const [theme, setTheme] = useState("");
  const [script, setScript] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => () => { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); }, []);

  const speak = () => {
    if (!script || !("speechSynthesis" in window)) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance(script);
    u.lang = "id-ID";
    u.rate = 0.85;
    u.pitch = 0.95;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("id"));
    if (voice) u.voice = voice;
    u.onend = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
    setSpeaking(true);
  };

  return (
    <section className="card-soft p-5">
      <div className="flex items-center gap-3">
        <span className="icon-tile bg-ai-soft text-ai"><Sparkles className="size-5" /></span>
        <div>
          <div className="font-semibold">Skrip relaksasi AI</div>
          <div className="text-xs text-muted-foreground">Visualisasi terpandu sesuai tema pilihan Anda</div>
        </div>
      </div>
      <form className="mt-4 flex gap-2" onSubmit={(e) => {
        e.preventDefault();
        start(async () => { setErr(null); window.speechSynthesis?.cancel(); setSpeaking(false); const r = await relaxationScriptAction(theme); if (r.ok) setScript(r.text); else setErr(r.error); });
      }}>
        <Input value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="mis. sawah di pagi hari" maxLength={80} />
        <Button type="submit" disabled={pending} className="h-12 shrink-0 bg-ai hover:bg-ai/90">{pending ? "Menulis…" : "Buat"}</Button>
      </form>
      <div className="mt-2 flex flex-wrap gap-2">
        {["pantai tenang", "hutan pinus", "kebun teh", "hujan di sore hari"].map((t) => (
          <button key={t} type="button" className="chip h-8 text-xs" onClick={() => setTheme(t)}>{t}</button>
        ))}
      </div>
      {err && <p className="mt-3 rounded-2xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{err}</p>}
      {script && (
        <div className="mt-4 rounded-2xl bg-secondary/50 p-4">
          <p className="whitespace-pre-line text-[15px] leading-relaxed">{script}</p>
          <Button variant="outline" className="mt-4" onClick={speak}><Volume2 /> {speaking ? "Hentikan suara" : "Bacakan untuk saya"}</Button>
        </div>
      )}
    </section>
  );
}
