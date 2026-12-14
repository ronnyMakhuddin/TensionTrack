import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bed, Footprints, MessageCircle, Pill, Smile, Utensils } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { canViewPatient, getUserById, listNurses } from "@/lib/admin";
import { ROLE_LABEL } from "@/lib/types";
import { computeHealthScore, getActivityLogs, getDailySeries, getFoodLogs, getMedLogs, getMoodLogs, getReminders, getSleepLogs, medAdherence } from "@/lib/data";
import { relativeTime } from "@/lib/format";
import { BpTrendChart } from "@/components/charts";
import { ScoreRing } from "@/components/score-ring";
import { ReportView, getReport } from "@/components/report-view";
import { AdminControls } from "@/components/admin/admin-controls";
import { Button } from "@/components/ui/button";
import { waLink } from "@/lib/utils";

export const metadata = { title: "Detail pasien" };

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const patient = await getUserById(id);
  if (!patient || !canViewPatient(viewer, patient)) notFound();
  const nurses = viewer.is_admin ? await listNurses() : [];

  const [report, series, food, activity, sleep, mood, med, reminders] = await Promise.all([
    getReport(patient), getDailySeries(id, 30), getFoodLogs(id, 8), getActivityLogs(id, 8), getSleepLogs(id, 8), getMoodLogs(id, 8), getMedLogs(id, 60), getReminders(id),
  ]);
  const score = computeHealthScore(series, patient, medAdherence(reminders, med));
  const greetMsg = `Halo ${patient.name}, saya perawat pendamping TensionTrack. Bagaimana kondisi Anda hari ini?`;

  return (
    <>
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon"><Link href="/admin" aria-label="Kembali"><ArrowLeft /></Link></Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{patient.name}</h1>
            <p className="text-sm text-muted-foreground">{ROLE_LABEL[patient.role]} · {patient.email}{patient.phone ? ` · ${patient.phone}` : ""}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {patient.phone && (
            <Button asChild className="bg-[#25D366] text-white hover:bg-[#25D366]/90">
              <a href={waLink(patient.phone, greetMsg)} target="_blank" rel="noreferrer"><MessageCircle /> Hubungi via WA</a>
            </Button>
          )}
          {viewer.is_admin && (
            <AdminControls userId={patient.id} role={patient.role} nurseId={patient.nurse_id} isSelf={patient.id === viewer.id}
              nurses={nurses.map((n) => ({ id: n.id, name: n.name }))} />
          )}
        </div>
      </div>

      <div className="no-print grid gap-4 lg:grid-cols-12">
        <section className="card-soft p-5 lg:col-span-8">
          <div className="font-semibold">Tren tensi 30 hari</div>
          <div className="mb-3 text-xs text-muted-foreground">Target pasien {patient.target_systolic}/{patient.target_diastolic} mmHg</div>
          {series.some((p) => p.systolic) ? <BpTrendChart data={series} targetS={patient.target_systolic} targetD={patient.target_diastolic} height={260} />
            : <div className="flex h-[260px] items-center justify-center rounded-2xl bg-secondary/50 text-sm text-muted-foreground">Belum ada catatan tensi.</div>}
        </section>
        <section className="card-soft p-5 lg:col-span-4">
          <div className="font-semibold">Skor kesehatan 7 hari</div>
          <div className="mt-4 flex justify-center"><ScoreRing value={score.total} size={128} /></div>
          <ul className="mt-4 space-y-1.5 text-sm">
            {score.parts.map((p) => <li key={p.label} className="flex justify-between"><span className="text-muted-foreground">{p.label}</span><b className="tabular-nums">{p.score}/{p.max}</b></li>)}
          </ul>
        </section>

        <section className="card-soft p-5 lg:col-span-12">
          <div className="mb-3 font-semibold">Catatan gaya hidup terbaru</div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Mini icon={Utensils} title="Makan" items={food.map((f) => ({ at: f.logged_at, text: `${f.meal}: ${f.description}`, extra: `garam ${f.salt_level}`, warn: f.salt_level === "tinggi" }))} />
            <Mini icon={Footprints} title="Aktivitas" items={activity.map((a) => ({ at: a.logged_at, text: `${a.kind} ${a.minutes ? `${a.minutes} mnt` : ""}`, extra: a.steps ? `${a.steps} langkah` : a.intensity }))} />
            <Mini icon={Bed} title="Tidur" items={sleep.map((s) => ({ at: s.logged_at, text: `${s.hours} jam`, extra: `kualitas ${s.quality}/5`, warn: s.hours < 6 }))} />
            <Mini icon={Smile} title="Stres" items={mood.map((m) => ({ at: m.logged_at, text: `Stres ${m.stress}/5`, extra: m.note ?? "", warn: m.stress >= 4 }))} />
            <Mini icon={Pill} title="Obat diminum" items={med.slice(0, 8).map((m) => ({ at: m.taken_at, text: m.title }))} />
          </div>
        </section>
      </div>

      <div className="mt-4">
        <ReportView user={patient} report={report} />
      </div>
    </>
  );
}

function Mini({ icon: Icon, title, items }: { icon: React.ElementType; title: string; items: { at: string; text: string; extra?: string; warn?: boolean }[] }) {
  return (
    <div className="rounded-2xl bg-secondary/50 p-4">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Icon className="size-4 text-primary" /> {title}</div>
      {items.length === 0 ? <p className="text-xs text-muted-foreground">Belum ada catatan.</p> : (
        <ul className="space-y-1.5">
          {items.map((it, i) => (
            <li key={i} className="text-xs">
              <span className={it.warn ? "font-semibold text-red-600 dark:text-red-400" : "font-medium"}>{it.text}</span>
              <span className="text-muted-foreground"> · {it.extra ? `${it.extra} · ` : ""}{relativeTime(it.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
