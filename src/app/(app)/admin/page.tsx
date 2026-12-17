import Link from "next/link";
import { AlertTriangle, ChevronRight, UserPlus, Search, ShieldCheck, Users, Activity, CalendarX, Eye, MessageCircle, Stethoscope, X } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/types";
import { listNurses, listPending, listPatients, type PatientRow } from "@/lib/admin";
import { PendingList } from "@/components/admin/pending-list";
import { relativeTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { BpBadge } from "@/components/bp-gauge";
import { cn, waLink } from "@/lib/utils";

export const metadata = { title: "Panel Perawat" };

const FILTERS = [
  { key: "semua", label: "Semua pasien", admin: false },
  { key: "perhatian", label: "Perlu perhatian", admin: false },
  { key: "jarang", label: "Jarang ukur", admin: false },
  { key: "tanpa-ners", label: "Belum punya ners", admin: true },
  { key: "ners", label: "Ners Counselor", admin: true },
  { key: "staf", label: "Admin & Ners", admin: true },
] as const;

const TONE = {
  red: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  orange: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  slate: "bg-secondary text-muted-foreground",
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string; f?: string; ners?: string }> }) {
  const viewer = await requireStaff();
  const { q = "", f = "semua", ners = "" } = await searchParams;
  const everyone = await listPatients(viewer, q);
  // Admin sebagai supervisor: bisa melihat daftar pasien persis seperti yang dilihat satu Ners Counselor.
  const nurses = viewer.is_admin ? (q ? await listPatients(viewer, "") : everyone).filter((p) => p.role === "ners") : [];
  const asNurse = viewer.is_admin && ners ? nurses.find((n) => n.id === ners) ?? null : null;
  const patients = everyone.filter((p) => p.role === "pasien");
  const all = asNurse ? patients.filter((p) => p.nurse_id === asNurse.id) : patients;
  const needs = (p: PatientRow) => p.flags.some((x) => ["krisis", "tinggi", "diatas_target"].includes(x.key));
  const rare = (p: PatientRow) => p.flags.some((x) => x.key === "jarang_ukur" || x.key === "belum_ukur");
  const list = f === "perhatian" ? all.filter(needs) : f === "jarang" ? all.filter(rare) : f === "tanpa-ners" ? all.filter((p) => !p.nurse_id) : f === "staf" ? everyone.filter((p) => p.role !== "pasien") : all;
  const activeWeek = all.filter((p) => p.n7 > 0).length;
  const nurseView = viewer.is_admin && f === "ners";
  const pendingRows = asNurse ? [] : await listPending(viewer);
  const waitingCount = pendingRows.filter((r) => r.status === "menunggu").length;
  const pendingView = f === "menunggu" && !asNurse;
  const nurseOptions = pendingView && viewer.is_admin ? (await listNurses()).map((n) => ({ id: n.id, name: n.name })) : [];
  const filters = [
    ...(asNurse ? [] : [{ key: "menunggu", label: `Menunggu persetujuan${waitingCount ? ` (${waitingCount})` : ""}`, admin: false }]),
    ...FILTERS.filter((x) => !x.admin || (viewer.is_admin && !asNurse)),
  ];
  const href = (key: string) => `/admin?f=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}${asNurse && key !== "ners" ? `&ners=${asNurse.id}` : ""}`;
  // Ringkasan beban kerja tiap ners (dari seluruh pasien, tidak terpengaruh pencarian).
  const allPatients = q ? (await listPatients(viewer, "")).filter((p) => p.role === "pasien") : patients;
  const nurseStats = nurses.map((n) => {
    const mine = allPatients.filter((p) => p.nurse_id === n.id);
    const lastAt = mine.map((p) => p.last_at).filter(Boolean).sort().at(-1) ?? null;
    return { ...n, total: mine.length, needs: mine.filter(needs).length, rare: mine.filter(rare).length, active: mine.filter((p) => p.n7 > 0).length, lastAt };
  }).filter((n) => !q || [n.name, n.email, n.phone ?? ""].some((v) => v.toLowerCase().includes(q.trim().toLowerCase())));

  return (
    <>
      <PageHeader title="Panel Perawat"
        description={asNurse ? <>Mode pantau: Anda melihat panel persis seperti yang dilihat <b>{asNurse.name}</b>.</>
          : viewer.is_admin ? "Admin: pantau semua pasien, awasi Ners Counselor, atur peran, dan tugaskan ners." : "Pasien dampingan Anda. Yang perlu perhatian tampil paling atas."} />

      {asNurse && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-ai/30 bg-ai-soft p-4 text-sm">
          <Eye className="size-5 shrink-0 text-ai" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">Memantau ners: {asNurse.name}</div>
            <div className="text-xs text-muted-foreground">{ROLE_LABEL.ners}{asNurse.phone ? ` · ${asNurse.phone}` : ""} · {all.length} pasien dampingan</div>
          </div>
          {asNurse.phone && (
            <a href={waLink(asNurse.phone, `Halo ${asNurse.name}, saya admin TensionTrack.`)} target="_blank" rel="noreferrer" className="chip"><MessageCircle className="size-4" /> WA ners</a>
          )}
          <Link href="/admin?f=ners" className="chip"><X className="size-4" /> Selesai memantau</Link>
        </div>
      )}

      {waitingCount > 0 && !pendingView && (
        <Link href="/admin?f=menunggu" className="mb-4 flex items-center gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10">
          <UserPlus className="size-5 shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{waitingCount} pendaftar baru menunggu persetujuan</div>
            <div className="text-xs text-muted-foreground">Pastikan mereka memang peserta program sebelum datanya masuk.</div>
          </div>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Users} tile="bg-accent text-primary" label={viewer.is_admin && !asNurse ? "Total pasien" : "Pasien dampingan"} value={all.length} />
        <Stat icon={AlertTriangle} tile="bg-red-100 text-red-600 dark:bg-red-500/15" label="Perlu perhatian" value={all.filter(needs).length} />
        <Stat icon={Activity} tile="bg-ai-soft text-ai" label="Aktif ukur 7 hari" value={activeWeek} />
        <Stat icon={CalendarX} tile="bg-amber-100 text-amber-600 dark:bg-amber-500/15" label="Jarang / belum ukur" value={all.filter(rare).length} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <form className="relative min-w-[240px] flex-1" action="/admin">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="Cari nama, email, atau nomor HP…" className="h-12 w-full rounded-2xl border border-input bg-card pl-11 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30" />
          {f !== "semua" && <input type="hidden" name="f" value={f} />}
          {asNurse && <input type="hidden" name="ners" value={asNurse.id} />}
        </form>
        <div className="flex flex-wrap gap-2">
          {filters.map((x) => (
            <Link key={x.key} href={href(x.key)} data-active={f === x.key} className="chip">{x.label}</Link>
          ))}
        </div>
      </div>

      {pendingView ? (
        <PendingList rows={pendingRows} nurses={nurseOptions} isAdmin={viewer.is_admin} viewerName={viewer.name} />
      ) : nurseView ? (
        <NurseGrid nurses={nurseStats} />
      ) : (
      <section className="card-soft mt-4 overflow-hidden">
        {list.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">{asNurse && all.length === 0 && !q ? "Ners ini belum punya pasien dampingan." : !viewer.is_admin && all.length === 0 && !q ? "Belum ada pasien yang ditugaskan kepada Anda. Pasien dapat memilih Anda di menu Profil, atau admin dapat menugaskan." : "Tidak ada data yang cocok."}</p>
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
                      {viewer.is_admin && !asNurse && p.role === "pasien" && (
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
      )}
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

type NurseStat = PatientRow & { total: number; needs: number; rare: number; active: number; lastAt: string | null };

function NurseGrid({ nurses }: { nurses: NurseStat[] }) {
  if (nurses.length === 0) {
    return <section className="card-soft mt-4 p-10 text-center text-sm text-muted-foreground">Belum ada akun Ners Counselor. Ubah peran pengguna menjadi Ners Counselor dari halaman detailnya.</section>;
  }
  return (
    <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {nurses.map((n) => (
        <section key={n.id} className="card-soft flex flex-col p-5">
          <div className="flex items-center gap-3">
            <span className="icon-tile bg-ai-soft text-ai"><Stethoscope className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{n.name}</div>
              <div className="truncate text-xs text-muted-foreground">{[n.phone, n.email].filter(Boolean).join(" · ")}</div>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
            <Mini label="Pasien" value={n.total} />
            <Mini label="Perhatian" value={n.needs} warn={n.needs > 0} />
            <Mini label="Aktif 7h" value={n.active} />
            <Mini label="Jarang" value={n.rare} warn={n.rare > 0} />
          </dl>
          <div className="mt-3 text-xs text-muted-foreground">
            {n.total === 0 ? "Belum ada pasien dampingan." : n.lastAt ? `Ukur tensi terakhir pasiennya ${relativeTime(n.lastAt)}` : "Pasiennya belum pernah ukur tensi."}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/admin?ners=${n.id}`} className="chip" data-active="true"><Eye className="size-4" /> Cek ners</Link>
            <Link href={`/admin/pasien/${n.id}`} className="chip">Profil & peran</Link>
            {n.phone && <a href={waLink(n.phone, `Halo ${n.name}, saya admin TensionTrack.`)} target="_blank" rel="noreferrer" className="chip"><MessageCircle className="size-4" /> WA</a>}
          </div>
        </section>
      ))}
    </div>
  );
}

function Mini({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className="rounded-2xl bg-secondary/50 px-1 py-2">
      <dd className={cn("text-lg font-extrabold tabular-nums", warn && "text-red-600 dark:text-red-400")}>{value}</dd>
      <dt className="text-[10px] font-medium text-muted-foreground">{label}</dt>
    </div>
  );
}
