import Link from "next/link";
import { AlertTriangle, ChevronRight, Search, ShieldCheck, Users, Activity, CalendarX } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/types";
import { listPatients, type PatientRow } from "@/lib/admin";
import { relativeTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { BpBadge } from "@/components/bp-gauge";
import { cn } from "@/lib/utils";

export const metadata = { title: "Panel Perawat" };

const FILTERS = [
  { key: "semua", label: "Semua pasien", admin: false },
  { key: "perhatian", label: "Perlu perhatian", admin: false },
  { key: "jarang", label: "Jarang ukur", admin: false },
  { key: "tanpa-ners", label: "Belum punya ners", admin: true },
  { key: "staf", label: "Admin & Ners", admin: true },
] as const;

const TONE = {
  red: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  orange: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  slate: "bg-secondary text-muted-foreground",
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const viewer = await requireStaff();
  const { q = "", f = "semua" } = await searchParams;
  const everyone = await listPatients(viewer, q);
  const all = everyone.filter((p) => p.role === "pasien");
  const needs = (p: PatientRow) => p.flags.some((x) => ["krisis", "tinggi", "diatas_target"].includes(x.key));
  const rare = (p: PatientRow) => p.flags.some((x) => x.key === "jarang_ukur" || x.key === "belum_ukur");
  const list = f === "perhatian" ? all.filter(needs) : f === "jarang" ? all.filter(rare) : f === "tanpa-ners" ? all.filter((p) => !p.nurse_id) : f === "staf" ? everyone.filter((p) => p.role !== "pasien") : all;
  const activeWeek = all.filter((p) => p.n7 > 0).length;

  return (
    <>
      <PageHeader title="Panel Perawat"
        description={viewer.is_admin ? "Admin: pantau semua pasien, atur peran, dan tugaskan Ners Counselor." : "Pasien dampingan Anda. Yang perlu perhatian tampil paling atas."} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Users} tile="bg-accent text-primary" label={viewer.is_admin ? "Total pasien" : "Pasien dampingan"} value={all.length} />
        <Stat icon={AlertTriangle} tile="bg-red-100 text-red-600 dark:bg-red-500/15" label="Perlu perhatian" value={all.filter(needs).length} />
        <Stat icon={Activity} tile="bg-ai-soft text-ai" label="Aktif ukur 7 hari" value={activeWeek} />
        <Stat icon={CalendarX} tile="bg-amber-100 text-amber-600 dark:bg-amber-500/15" label="Jarang / belum ukur" value={all.filter(rare).length} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <form className="relative min-w-[240px] flex-1" action="/admin">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="Cari nama, email, atau nomor HP…" className="h-12 w-full rounded-2xl border border-input bg-card pl-11 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30" />
          {f !== "semua" && <input type="hidden" name="f" value={f} />}
        </form>
        <div className="flex flex-wrap gap-2">
          {FILTERS.filter((x) => !x.admin || viewer.is_admin).map((x) => (
            <Link key={x.key} href={`/admin?f=${x.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`} data-active={f === x.key} className="chip">{x.label}</Link>
          ))}
        </div>
      </div>

      <section className="card-soft mt-4 overflow-hidden">
        {list.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">{!viewer.is_admin && all.length === 0 && !q ? "Belum ada pasien yang ditugaskan kepada Anda. Pasien dapat memilih Anda di menu Profil, atau admin dapat menugaskan." : "Tidak ada data yang cocok."}</p>
        ) : (
          <ul className="divide-y divide-border/70">
            {list.map((p) => {
              const age = p.birth_year ? new Date().getFullYear() - p.birth_year : null;
              return (
                <li key={p.id}>
                  <Link href={`/admin/pasien/${p.id}`} className="flex items-center gap-4 p-4 transition hover:bg-secondary/50 md:px-5">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                      {p.name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-semibold">{p.name}</span>
                        {p.role !== "pasien" && <span className="inline-flex items-center gap-1 rounded-full bg-ai-soft px-2 py-0.5 text-[10px] font-bold text-ai"><ShieldCheck className="size-3" />{ROLE_LABEL[p.role]}</span>}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">{[age && `${age} th`, p.gender, p.email].filter(Boolean).join(" · ")}</div>
                      {viewer.is_admin && p.role === "pasien" && (
                        <div className="truncate text-xs text-muted-foreground">Ners: {p.nurse_name ? <b className="text-foreground">{p.nurse_name}</b> : <span className="text-amber-600">belum ditugaskan</span>}</div>
                      )}
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {p.flags.map((fl) => <span key={fl.key} className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", TONE[fl.tone])}>{fl.label}</span>)}
                      </div>
                    </div>
                    <div className="hidden text-right sm:block">
                      {p.last_s != null ? (
                        <>
                          <div className="text-lg font-extrabold tabular-nums">{p.last_s}/{p.last_d}</div>
                          {p.category && <BpBadge category={p.category} className="mt-0.5" />}
                          <div className="mt-1 text-[11px] text-muted-foreground">{relativeTime(p.last_at!)}</div>
                        </>
                      ) : <div className="text-sm text-muted-foreground">—</div>}
                    </div>
                    <div className="text-right sm:hidden">
                      {p.last_s != null ? <div className={cn("font-extrabold tabular-nums", p.category?.text)}>{p.last_s}/{p.last_d}</div> : <div className="text-muted-foreground">—</div>}
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

function Stat({ icon: Icon, tile, label, value }: { icon: React.ElementType; tile: string; label: string; value: number }) {
  return (
    <div className="card-soft p-4 md:p-5">
      <span className={`icon-tile ${tile}`}><Icon className="size-5" /></span>
      <div className="mt-3 text-xs font-medium text-muted-foreground">{label}</div>
      <div className="text-2xl font-extrabold tabular-nums">{value}</div>
    </div>
  );
}
