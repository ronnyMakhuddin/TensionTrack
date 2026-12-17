"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import ReactMarkdown from "react-markdown";
import { Bed, FlaskConical, Footprints, HeartPulse, Minus, Pill, Plus, Smile, Sparkles, Utensils } from "lucide-react";
import { addActivityAction, addBpAction, addFoodAction, addLabAction, addMedAction, addMoodAction, addSleepAction } from "@/actions/logs";
import { dietFeedbackAction } from "@/actions/ai";
import { ChipGroup, Field, SubmitButton, useNoResetSubmit, nowLocalWIB, useActionFeedback } from "@/components/form-bits";
import { History } from "@/components/catat/history";
import { BpBadge } from "@/components/bp-gauge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { classifyBp } from "@/lib/bp";
import { cn } from "@/lib/utils";
import { STRESS_CITATION, STRESS_DISCLAIMER, STRESS_DOMAINS, STRESS_ITEMS, STRESS_LEVELS, STRESS_REFERENCES, domainSummary, stressLevel, stressLevelFromCount } from "@/lib/stress";
import { LAB_ADVICE, LAB_GROUPS, LAB_TESTS, classifyLab, fmtLabValue, labTest, type LabGroup } from "@/lib/lab";
import type { ActivityLog, BpReading, FoodLog, LabResult, MedLog, MoodLog, SleepLog } from "@/lib/types";

const TABS = [
  { key: "tensi", label: "Tensi", icon: HeartPulse },
  { key: "lab", label: "Hasil lab", icon: FlaskConical },
  { key: "makan", label: "Makan", icon: Utensils },
  { key: "aktivitas", label: "Aktivitas", icon: Footprints },
  { key: "tidur", label: "Tidur", icon: Bed },
  { key: "stres", label: "Stres", icon: Smile },
  { key: "obat", label: "Obat", icon: Pill },
] as const;
type TabKey = (typeof TABS)[number]["key"];

type Data = { bp: BpReading[]; food: FoodLog[]; activity: ActivityLog[]; sleep: SleepLog[]; mood: MoodLog[]; med: MedLog[]; lab: LabResult[] };

export function LogCenter({ initialTab, data, medNames, userMeds, gender }: {
  initialTab?: string; data: Data; medNames: { id: string; title: string }[]; userMeds: string; gender?: string | null;
}) {
  const [tab, setTab] = useState<TabKey>(TABS.some((t) => t.key === initialTab) ? (initialTab as TabKey) : "tensi");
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
            <button key={t.key} type="button" onClick={() => setTab(t.key)} data-active={tab === t.key}
              className="chip h-11 px-4 text-[15px]">
              <t.icon className="size-[18px]" /> {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" key={tab}>
        {tab === "tensi" && <BpTab rows={data.bp} />}
        {tab === "makan" && <FoodTab rows={data.food} />}
        {tab === "aktivitas" && <ActivityTab rows={data.activity} />}
        {tab === "tidur" && <SleepTab rows={data.sleep} />}
        {tab === "stres" && <MoodTab rows={data.mood} />}
        {tab === "obat" && <MedTab rows={data.med} medNames={medNames} userMeds={userMeds} />}
        {tab === "lab" && <LabTab rows={data.lab} gender={gender} />}
      </div>
    </div>
  );
}

function FormCard({ title, desc, icon: Icon, tile, children }: { title: string; desc: string; icon: React.ElementType; tile: string; children: React.ReactNode }) {
  return (
    <section className="card-soft h-fit p-5 animate-fade-up">
      <div className="mb-5 flex items-center gap-3">
        <span className={cn("icon-tile", tile)}><Icon className="size-5" /></span>
        <div>
          <div className="font-semibold">{title}</div>
          <div className="text-xs text-muted-foreground">{desc}</div>
        </div>
      </div>
      {children}
    </section>
  );
}

function WhenField() {
  return (
    <Field label="Waktu" htmlFor="when" hint="Ubah bila mencatat untuk waktu lain.">
      <Input id="when" name="when" type="datetime-local" defaultValue={nowLocalWIB()} suppressHydrationWarning />
    </Field>
  );
}

/* ---------------- Tensi ---------------- */
function Stepper({ name, label, value, setValue, min, max, unit }: { name: string; label: string; value: number | ""; setValue: (v: number | "") => void; min: number; max: number; unit: string }) {
  const bump = (d: number) => setValue(Math.min(max, Math.max(min, (value === "" ? (name === "systolic" ? 120 : name === "diastolic" ? 80 : 75) : value) + d)));
  return (
    <div className="rounded-2xl bg-secondary/60 px-2 py-3 text-center">
      <label htmlFor={name} className="section-label">{label}</label>
      <input id={name} name={name} inputMode="numeric" value={value} placeholder="—"
        onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 3); setValue(v === "" ? "" : Number(v)); }}
        className="mt-1 w-full bg-transparent text-center text-3xl font-extrabold tabular-nums outline-none placeholder:text-muted-foreground/40 md:text-4xl" />
      <div className="text-[11px] text-muted-foreground">{unit}</div>
      <div className="mt-2 flex justify-center gap-2">
        <button type="button" onClick={() => bump(-1)} className="flex size-9 items-center justify-center rounded-full bg-card shadow-sm active:scale-95" aria-label={`Kurangi ${label}`}><Minus className="size-4" /></button>
        <button type="button" onClick={() => bump(1)} className="flex size-9 items-center justify-center rounded-full bg-card shadow-sm active:scale-95" aria-label={`Tambah ${label}`}><Plus className="size-4" /></button>
      </div>
    </div>
  );
}

function BpTab({ rows }: { rows: BpReading[] }) {
  const [state, actionDispatch, actionPending] = useActionState(addBpAction, null);
  const action = useNoResetSubmit(actionDispatch);
  const [s, setS] = useState<number | "">("");
  const [d, setD] = useState<number | "">("");
  const [p, setP] = useState<number | "">("");
  const [arm, setArm] = useState("kiri");
  const [pos, setPos] = useState("duduk");
  const ref = useActionFeedback(state, () => { setS(""); setD(""); setP(""); });
  const preview = s !== "" && d !== "" && s > d && s >= 60 && d >= 30 ? classifyBp(s, d) : null;

  return (
    <>
      <FormCard title="Catat tekanan darah" desc="Ukur setelah duduk tenang 5 menit." icon={HeartPulse} tile="bg-heart-soft text-heart">
        <form ref={ref} onSubmit={action} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <Stepper name="systolic" label="Sistolik" value={s} setValue={setS} min={60} max={260} unit="mmHg" />
            <Stepper name="diastolic" label="Diastolik" value={d} setValue={setD} min={30} max={160} unit="mmHg" />
            <Stepper name="pulse" label="Nadi" value={p} setValue={setP} min={30} max={220} unit="bpm" />
          </div>
          {(state?.errors?.systolic || state?.errors?.diastolic || state?.errors?.pulse) && (
            <p className="text-xs font-medium text-destructive">{state.errors.systolic || state.errors.diastolic || state.errors.pulse}</p>
          )}
          {preview && (
            <div className={cn("rounded-2xl p-3 text-sm", preview.soft)}>
              <BpBadge category={preview} />
              <p className="mt-2 text-xs leading-relaxed text-foreground/80">{preview.advice}</p>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Lengan"><ChipGroup name="arm" value={arm} onChange={setArm} options={[{ value: "kiri", label: "Kiri" }, { value: "kanan", label: "Kanan" }]} /></Field>
            <Field label="Posisi"><ChipGroup name="position" value={pos} onChange={setPos} options={[{ value: "duduk", label: "Duduk" }, { value: "berbaring", label: "Berbaring" }, { value: "berdiri", label: "Berdiri" }]} /></Field>
          </div>
          <WhenField />
          <Field label="Catatan (opsional)" htmlFor="note"><Input id="note" name="note" placeholder="mis. setelah minum kopi, pusing ringan" maxLength={300} /></Field>
          <SubmitButton pending={actionPending} size="lg" className="bg-heart hover:bg-heart/90">Simpan tensi</SubmitButton>
        </form>
      </FormCard>
      <History kind="bp" empty="Belum ada catatan tensi."
        rows={rows.map((r) => {
          const c = classifyBp(r.systolic, r.diastolic);
          return {
            id: r.id, at: r.measured_at,
            title: <><span className="tabular-nums">{r.systolic}/{r.diastolic}</span> <span className={cn("ml-1 text-xs font-bold", c.text)}>{c.short}</span></>,
            sub: [r.pulse ? `nadi ${r.pulse}` : null, r.arm && `lengan ${r.arm}`, r.note].filter(Boolean).join(" · "),
            icon: <HeartPulse className="size-[18px]" />, tile: c.soft + " " + c.text,
          };
        })} />
    </>
  );
}

/* ---------------- Makan ---------------- */
const SALT_HINT: Record<string, string> = {
  rendah: "Sayur/buah segar, rebus/kukus, tanpa tambahan garam.",
  sedang: "Masakan rumah dengan garam secukupnya.",
  tinggi: "Mi instan, ikan asin, kerupuk, sosis, fast food, kecap/saus banyak.",
};

function FoodTab({ rows }: { rows: FoodLog[] }) {
  const [state, actionDispatch, actionPending] = useActionState(addFoodAction, null);
  const action = useNoResetSubmit(actionDispatch);
  const [meal, setMeal] = useState(defaultMeal());
  const [salt, setSalt] = useState("sedang");
  const ref = useActionFeedback(state);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <>
      <div className="space-y-4">
        <FormCard title="Catat makanan" desc="Pantau asupan garam (natrium) harian Anda." icon={Utensils} tile="bg-amber-100 text-amber-600 dark:bg-amber-500/15">
          <form ref={ref} onSubmit={action} className="space-y-4">
            <Field label="Waktu makan">
              <ChipGroup name="meal" value={meal} onChange={setMeal} options={["sarapan", "makan siang", "makan malam", "camilan"].map((m) => ({ value: m, label: m[0].toUpperCase() + m.slice(1) }))} />
            </Field>
            <Field label="Apa yang dimakan?" htmlFor="description" error={state?.errors?.description}>
              <Textarea id="description" name="description" rows={3} placeholder="mis. nasi merah, sayur bening bayam, tempe bacem, pisang" maxLength={500} />
            </Field>
            <Field label="Perkiraan kadar garam" hint={SALT_HINT[salt]}>
              <ChipGroup name="salt_level" value={salt} onChange={setSalt} options={[{ value: "rendah", label: "🟢 Rendah" }, { value: "sedang", label: "🟡 Sedang" }, { value: "tinggi", label: "🔴 Tinggi" }]} />
            </Field>
            <WhenField />
            <SubmitButton pending={actionPending} size="lg">Simpan makanan</SubmitButton>
          </form>
        </FormCard>
        <section className="card-soft p-5">
          <div className="flex items-center gap-3">
            <span className="icon-tile bg-ai-soft text-ai"><Sparkles className="size-5" /></span>
            <div className="flex-1">
              <div className="font-semibold">Analisis gizi AI</div>
              <div className="text-xs text-muted-foreground">Umpan balik diet DASH dari catatan makan Anda</div>
            </div>
          </div>
          {feedback && <div className="prose-chat mt-4 text-sm leading-relaxed"><ReactMarkdown>{feedback}</ReactMarkdown></div>}
          {err && <p className="mt-3 rounded-2xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{err}</p>}
          <Button className="mt-4 w-full bg-ai hover:bg-ai/90" disabled={pending}
            onClick={() => start(async () => { setErr(null); const r = await dietFeedbackAction(); if (r.ok) setFeedback(r.text); else setErr(r.error); })}>
            <Sparkles className={pending ? "animate-pulse" : ""} /> {pending ? "Menganalisis…" : feedback ? "Analisis ulang" : "Analisis makanan saya"}
          </Button>
        </section>
      </div>
      <History kind="food" empty="Belum ada catatan makan."
        rows={rows.map((r) => ({
          id: r.id, at: r.logged_at, title: r.description,
          sub: <>{r.meal} · garam <b className={r.salt_level === "tinggi" ? "text-red-500" : r.salt_level === "rendah" ? "text-emerald-600" : "text-amber-600"}>{r.salt_level}</b></>,
          icon: <Utensils className="size-[18px]" />, tile: "bg-amber-100 text-amber-600 dark:bg-amber-500/15",
        }))} />
    </>
  );
}

function defaultMeal() {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", hour: "numeric", hour12: false }).format(new Date()));
  if (h < 10) return "sarapan";
  if (h < 15) return "makan siang";
  if (h < 17) return "camilan";
  return "makan malam";
}

/* ---------------- Aktivitas ---------------- */
const KINDS = ["Jalan kaki", "Jalan cepat", "Lari pelan", "Bersepeda", "Senam", "Yoga", "Berenang", "Naik tangga", "Berkebun", "Pekerjaan rumah", "Lainnya"];

function ActivityTab({ rows }: { rows: ActivityLog[] }) {
  const [state, actionDispatch, actionPending] = useActionState(addActivityAction, null);
  const action = useNoResetSubmit(actionDispatch);
  const [kind, setKind] = useState("Jalan kaki");
  const [other, setOther] = useState("");
  const [intensity, setIntensity] = useState("sedang");
  const ref = useActionFeedback(state, () => setOther(""));
  const isOther = kind === "Lainnya";
  return (
    <>
      <FormCard title="Catat aktivitas fisik" desc="Target WHO: 150 menit intensitas sedang per minggu." icon={Footprints} tile="bg-accent text-primary">
        <form ref={ref} onSubmit={action} className="space-y-4">
          <Field label="Jenis aktivitas" error={state?.errors?.kind}>
            <ChipGroup name="kind_choice" value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, label: k }))} />
            <input type="hidden" name="kind" value={isOther ? other.trim() : kind} />
          </Field>
          {isOther && (
            <Field label="Sebutkan aktivitasnya" htmlFor="other_kind" hint="mis. badminton, tenis meja, menari, mencangkul, jogging di treadmill">
              <Input id="other_kind" value={other} onChange={(e) => setOther(e.target.value)} placeholder="Nama aktivitas" maxLength={60} autoFocus />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Durasi (menit)" htmlFor="minutes" error={state?.errors?.minutes}><Input id="minutes" name="minutes" inputMode="numeric" placeholder="30" /></Field>
            <Field label="Langkah (opsional)" htmlFor="steps" error={state?.errors?.steps}><Input id="steps" name="steps" inputMode="numeric" placeholder="3000" /></Field>
          </div>
          <Field label="Intensitas" hint={intensity === "ringan" ? "Masih bisa bernyanyi." : intensity === "sedang" ? "Masih bisa bicara, tapi tidak bernyanyi." : "Sulit bicara lebih dari beberapa kata."}>
            <ChipGroup name="intensity" value={intensity} onChange={setIntensity} options={[{ value: "ringan", label: "Ringan" }, { value: "sedang", label: "Sedang" }, { value: "berat", label: "Berat" }]} />
          </Field>
          <WhenField />
          <SubmitButton pending={actionPending} size="lg">Simpan aktivitas</SubmitButton>
        </form>
      </FormCard>
      <History kind="activity" empty="Belum ada catatan aktivitas."
        rows={rows.map((r) => ({
          id: r.id, at: r.logged_at, title: `${r.kind}${r.minutes ? ` · ${r.minutes} menit` : ""}`,
          sub: [r.steps ? `${r.steps.toLocaleString("id-ID")} langkah` : null, `intensitas ${r.intensity}`].filter(Boolean).join(" · "),
          icon: <Footprints className="size-[18px]" />, tile: "bg-accent text-primary",
        }))} />
    </>
  );
}

/* ---------------- Tidur ---------------- */
function SleepTab({ rows }: { rows: SleepLog[] }) {
  const [state, actionDispatch, actionPending] = useActionState(addSleepAction, null);
  const action = useNoResetSubmit(actionDispatch);
  const [hours, setHours] = useState(7);
  const [quality, setQuality] = useState("3");
  const ref = useActionFeedback(state);
  return (
    <>
      <FormCard title="Catat tidur semalam" desc="Tidur 7–9 jam membantu menurunkan tekanan darah." icon={Bed} tile="bg-ai-soft text-ai">
        <form ref={ref} onSubmit={action} className="space-y-5">
          <div className="rounded-2xl bg-secondary/60 p-4 text-center">
            <div className="text-4xl font-extrabold tabular-nums">{hours.toFixed(1).replace(".", ",")} <span className="text-base font-semibold text-muted-foreground">jam</span></div>
            <input type="range" name="hours" min={1} max={14} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value))}
              className="mt-3 w-full accent-[hsl(var(--ai))]" aria-label="Durasi tidur" />
            <p className={cn("mt-1 text-xs font-medium", hours >= 7 && hours <= 9 ? "text-emerald-600" : "text-amber-600")}>
              {hours < 6 ? "Kurang tidur, coba tidur lebih awal." : hours < 7 ? "Hampir cukup." : hours <= 9 ? "Durasi ideal 👍" : "Agak berlebih."}
            </p>
          </div>
          <Field label="Kualitas tidur" error={state?.errors?.quality}>
            <ChipGroup name="quality" value={quality} onChange={setQuality}
              options={[["1", "😫 Buruk"], ["2", "😕 Kurang"], ["3", "😐 Cukup"], ["4", "🙂 Baik"], ["5", "😴 Nyenyak"]].map(([v, l]) => ({ value: v, label: l }))} />
          </Field>
          <WhenField />
          <SubmitButton pending={actionPending} size="lg" className="bg-ai hover:bg-ai/90">Simpan tidur</SubmitButton>
        </form>
      </FormCard>
      <History kind="sleep" empty="Belum ada catatan tidur."
        rows={rows.map((r) => ({
          id: r.id, at: r.logged_at, title: `${r.hours} jam`, sub: `kualitas ${"★".repeat(r.quality)}${"☆".repeat(5 - r.quality)}`,
          icon: <Bed className="size-[18px]" />, tile: "bg-ai-soft text-ai",
        }))} />
    </>
  );
}

/* ---------------- Stres ---------------- */
function MoodTab({ rows }: { rows: MoodLog[] }) {
  const [state, actionDispatch, actionPending] = useActionState(addMoodAction, null);
  const action = useNoResetSubmit(actionDispatch);
  const [checked, setChecked] = useState<string[]>([]);
  const ref = useActionFeedback(state, () => setChecked([]));
  const level = stressLevel(stressLevelFromCount(checked.length));
  const toggle = (k: string) => setChecked((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
  return (
    <>
      <FormCard title="Cek gejala stres Anda" desc="Centang yang Anda rasakan hari ini atau beberapa hari terakhir." icon={Smile} tile="bg-heart-soft text-heart">
        <form ref={ref} onSubmit={action} className="space-y-5">
          {checked.map((k) => <input key={k} type="hidden" name="symptoms" value={k} />)}
          {STRESS_DOMAINS.map((d) => (
            <fieldset key={d.key} className="space-y-2">
              <legend className="mb-1.5 text-sm font-semibold">{d.emoji} {d.label} <span className="text-xs font-normal text-muted-foreground">· {d.desc}</span></legend>
              {STRESS_ITEMS.filter((i) => i.domain === d.key).map((i) => {
                const on = checked.includes(i.key);
                return (
                  <button key={i.key} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(i.key)}
                    className={cn("flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left text-sm transition active:scale-[0.99]",
                      on ? "border-primary bg-accent" : "border-transparent bg-secondary/60")}>
                    <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border-2 text-[11px] font-bold",
                      on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40")}>{on ? "✓" : ""}</span>
                    <span className="leading-snug">{i.text}</span>
                  </button>
                );
              })}
            </fieldset>
          ))}
          <div className="flex items-center gap-3 rounded-2xl bg-secondary/60 p-3">
            <span className="text-3xl">{level.e}</span>
            <div className="min-w-0">
              <div className="text-sm font-semibold">Stres {level.l.toLowerCase()} <span className="font-normal text-muted-foreground">({level.v}/5)</span></div>
              <div className="text-xs text-muted-foreground">{checked.length} dari {STRESS_ITEMS.length} gejala dicentang</div>
            </div>
          </div>
          {level.v >= 4 && (
            <p className="rounded-2xl bg-ai-soft p-3 text-xs leading-relaxed text-foreground/80">Coba latihan napas 4-7-8 di menu <a href="/info?tab=relaksasi" className="font-semibold text-ai underline">Relaksasi</a> selama 3 menit, dan ceritakan ke Ners Counselor Anda.</p>
          )}
          <Field label="Apa pemicunya? (opsional)" htmlFor="note"><Input id="note" name="note" placeholder="mis. banyak kerjaan, kurang tidur" maxLength={300} /></Field>
          <WhenField />
          <SubmitButton pending={actionPending} size="lg">Simpan</SubmitButton>
          <details className="rounded-2xl bg-secondary/40 p-3 text-xs leading-relaxed text-muted-foreground">
            <summary className="cursor-pointer font-semibold text-foreground/80">Dasar ceklis & cara menilai</summary>
            <div className="mt-2 space-y-2">
              <p>{STRESS_DISCLAIMER}</p>
              <p>Tingkat stres dihitung dari jumlah gejala: {STRESS_LEVELS.map((l) => `${l.l.toLowerCase()} ${l.range}`).join(", ")}.</p>
              <p>{STRESS_CITATION}</p>
              <ul className="list-disc space-y-1 pl-4">{STRESS_REFERENCES.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
          </details>
        </form>
      </FormCard>
      <History kind="mood" empty="Belum ada catatan stres."
        rows={rows.map((r) => {
          const l = stressLevel(r.stress);
          const dom = domainSummary(r.symptoms);
          const sub = [r.symptoms ? `${r.symptoms.length} gejala${dom ? ` (${dom})` : ""}` : null, r.note].filter(Boolean).join(" · ");
          return {
            id: r.id, at: r.logged_at, title: `${l.e} Stres ${l.l.toLowerCase()} (${r.stress}/5)`, sub: sub || undefined,
            icon: <Smile className="size-[18px]" />, tile: "bg-heart-soft text-heart",
          };
        })} />
    </>
  );
}

/* ---------------- Obat ---------------- */
function MedTab({ rows, medNames, userMeds }: { rows: MedLog[]; medNames: { id: string; title: string }[]; userMeds: string }) {
  const [state, actionDispatch, actionPending] = useActionState(addMedAction, null);
  const action = useNoResetSubmit(actionDispatch);
  const [title, setTitle] = useState(medNames[0]?.title ?? "");
  const [reminderId, setReminderId] = useState(medNames[0]?.id ?? "");
  const ref = useActionFeedback(state);
  const suggestions = [...medNames.map((m) => ({ id: m.id, title: m.title })), ...userMeds.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).map((t) => ({ id: "", title: t }))]
    .filter((m, i, a) => a.findIndex((x) => x.title.toLowerCase() === m.title.toLowerCase()) === i);
  return (
    <>
      <FormCard title="Tandai obat sudah diminum" desc="Kepatuhan minum obat adalah kunci tensi terkendali." icon={Pill} tile="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15">
        <form ref={ref} onSubmit={action} className="space-y-4">
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((m) => (
                <button key={m.title} type="button" data-active={title === m.title} className="chip" onClick={() => { setTitle(m.title); setReminderId(m.id); }}>
                  <Pill className="size-4" /> {m.title}
                </button>
              ))}
            </div>
          )}
          <input type="hidden" name="reminder_id" value={reminderId} />
          <Field label="Nama obat & dosis" htmlFor="title" error={state?.errors?.title}>
            <Input id="title" name="title" value={title} onChange={(e) => { setTitle(e.target.value); setReminderId(""); }} placeholder="mis. Amlodipin 5 mg" />
          </Field>
          <SubmitButton pending={actionPending} size="lg" className="bg-emerald-600 hover:bg-emerald-600/90">Sudah saya minum</SubmitButton>
          <p className="text-xs text-muted-foreground">Atur jadwal obat di menu <a href="/pengingat" className="font-semibold text-primary">Pengingat</a> agar muncul di beranda.</p>
        </form>
      </FormCard>
      <History kind="med" empty="Belum ada catatan minum obat."
        rows={rows.map((r) => ({ id: r.id, at: r.taken_at, title: r.title, icon: <Pill className="size-[18px]" />, tile: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15" }))} />
    </>
  );
}

/* ---------------- Hasil lab ---------------- */
const LAB_TILE = "bg-violet-100 text-violet-600 dark:bg-violet-500/15";

function LabTab({ rows, gender }: { rows: LabResult[]; gender?: string | null }) {
  const [state, actionDispatch, actionPending] = useActionState(addLabAction, null);
  const action = useNoResetSubmit(actionDispatch);
  const [group, setGroup] = useState<LabGroup>("kolesterol");
  const [vals, setVals] = useState<Record<string, string>>({});
  const ref = useActionFeedback(state, () => setVals({}));
  const info = LAB_GROUPS.find((g) => g.key === group)!;
  const filled = LAB_TESTS.filter((t) => vals[t.key]?.trim());
  const flagged = filled
    .map((t) => ({ t, v: Number(vals[t.key].replace(",", ".")) }))
    .filter(({ t, v }) => Number.isFinite(v) && v >= t.min && v <= t.max && classifyLab(t.key, v, gender).level !== "normal");
  const advice = [...new Set(flagged.map(({ t }) => t.group))];

  // hasil terbaru per pemeriksaan
  const latest = rows.filter((r, i) => rows.findIndex((x) => x.test === r.test) === i);

  return (
    <>
      <div className="space-y-4">
        <FormCard title="Catat hasil lab" desc="Kolesterol, gula darah, dan asam urat ikut menentukan risiko hipertensi." icon={FlaskConical} tile={LAB_TILE}>
          <form ref={ref} onSubmit={action} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {LAB_GROUPS.map((g) => {
                const n = LAB_TESTS.filter((t) => t.group === g.key && vals[t.key]?.trim()).length;
                return (
                  <button key={g.key} type="button" data-active={group === g.key} className="chip" onClick={() => setGroup(g.key)}>
                    {g.label}{n > 0 && <span className="ml-1 rounded-full bg-primary/15 px-1.5 text-[11px] font-bold">{n}</span>}
                  </button>
                );
              })}
            </div>
            <p className="rounded-2xl bg-secondary/60 p-3 text-xs leading-relaxed text-foreground/80">{info.desc}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {LAB_TESTS.map((t) => {
                const raw = vals[t.key] ?? "";
                if (t.group !== group) return raw ? <input key={t.key} type="hidden" name={t.key} value={raw} /> : null;
                const v = Number(raw.replace(",", "."));
                const status = raw && Number.isFinite(v) && v >= t.min && v <= t.max ? classifyLab(t.key, v, gender) : null;
                return (
                  <Field key={t.key} label={`${t.label} (${t.unit})`} htmlFor={t.key} hint={t.hint} error={state?.errors?.[t.key]}>
                    <div className="relative">
                      <Input id={t.key} name={t.key} inputMode="decimal" placeholder={t.placeholder} value={raw}
                        onChange={(e) => setVals((p) => ({ ...p, [t.key]: e.target.value.replace(/[^\d.,]/g, "").slice(0, 6) }))}
                        className={status ? "pr-28" : undefined} />
                      {status && (
                        <span className={cn("absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 py-0.5 text-[11px] font-bold", status.soft, status.text)}>{status.label}</span>
                      )}
                    </div>
                  </Field>
                );
              })}
            </div>
            {advice.length > 0 && (
              <div className="space-y-2 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-foreground/80 dark:bg-amber-500/10">
                {advice.map((g) => <p key={g}><b>{LAB_GROUPS.find((x) => x.key === g)?.label}:</b> {LAB_ADVICE[g]}</p>)}
                <p className="text-muted-foreground">Diskusikan hasil ini dengan dokter atau perawat pendamping Anda.</p>
              </div>
            )}
            {state?.errors?._ && <p className="text-xs font-medium text-destructive">{state.errors._}</p>}
            <WhenField />
            <Field label="Catatan (opsional)" htmlFor="lab_note"><Input id="lab_note" name="note" placeholder="mis. cek di puskesmas, puasa 10 jam" maxLength={300} /></Field>
            <SubmitButton pending={actionPending} size="lg" className="bg-violet-600 hover:bg-violet-600/90">
              Simpan hasil lab{filled.length > 1 ? ` (${filled.length})` : ""}
            </SubmitButton>
            <p className="text-xs text-muted-foreground">Nilai rujukan umum untuk dewasa. Bila berbeda, ikuti nilai rujukan dari laboratorium Anda.</p>
          </form>
        </FormCard>
        {latest.length > 0 && (
          <section className="card-soft p-5">
            <div className="mb-3 font-semibold">Hasil terakhir</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {latest.map((r) => {
                const t = labTest(r.test);
                const c = classifyLab(r.test, r.value, gender);
                return (
                  <div key={r.id} className={cn("rounded-2xl p-3", c.soft)}>
                    <div className="text-[11px] font-semibold text-muted-foreground">{t?.short ?? r.test}</div>
                    <div className="text-xl font-extrabold tabular-nums">{fmtLabValue(r.test, r.value)} <span className="text-[11px] font-semibold text-muted-foreground">{t?.unit}</span></div>
                    <div className={cn("text-[11px] font-bold", c.text)}>{c.label}</div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
      <History kind="lab" empty="Belum ada catatan hasil lab."
        rows={rows.map((r) => {
          const t = labTest(r.test);
          const c = classifyLab(r.test, r.value, gender);
          return {
            id: r.id, at: r.measured_at,
            title: <>{t?.label ?? r.test} <span className="tabular-nums">{fmtLabValue(r.test, r.value)}</span> <span className="text-xs font-normal text-muted-foreground">{t?.unit}</span> <span className={cn("ml-1 text-xs font-bold", c.text)}>{c.label}</span></>,
            sub: r.note ?? undefined,
            icon: <FlaskConical className="size-[18px]" />, tile: LAB_TILE,
          };
        })} />
    </>
  );
}
