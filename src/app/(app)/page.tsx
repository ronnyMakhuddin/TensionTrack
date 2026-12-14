import Link from "next/link";
import { AlertTriangle, ArrowRight, Bed, Footprints, HeartPulse, Smile, Timer, TrendingDown, TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { avg, classifyBp } from "@/lib/bp";
import { computeHealthScore, getBpReadings, getDailySeries, getMedLogs, getMoodLogs, getReminders, getSleepLogs, medAdherence } from "@/lib/data";
import { dayKey, fmtLongDate, greeting, relativeTime, weekdayIndex } from "@/lib/format";
import { BpBadge, BpGauge } from "@/components/bp-gauge";
import { ScoreRing } from "@/components/score-ring";
import { BpTrendChart } from "@/components/charts";
import { InsightCard } from "@/components/dashboard/insight-card";
import { TodayTasks, type TaskItem } from "@/components/dashboard/today-tasks";
import { Progress } from "@/components/ui/progress";

export const metadata = { title: "Beranda" };

const MOODS = ["", "😌", "🙂", "😐", "😟", "😫"];

export default async function DashboardPage() {
  const user = await requireUser();
  const [readings, series, reminders, medLogs, sleeps, moods] = await Promise.all([
    getBpReadings(user.id, 30, 60),
    getDailySeries(user.id, 14),
    getReminders(user.id),
    getMedLogs(user.id, 60),
    getSleepLogs(user.id, 1),
    getMoodLogs(user.id, 1),
  ]);

  const today = dayKey(new Date());
  const latest = readings[0] ?? null;
  const cat = latest ? classifyBp(latest.systolic, latest.diastolic) : null;
  const week = readings.filter((r) => Date.now() - new Date(r.measured_at).getTime() < 7 * 86400000);
  const prevWeek = readings.filter((r) => { const t = Date.now() - new Date(r.measured_at).getTime(); return t >= 7 * 86400000 && t < 14 * 86400000; });
  const avgS = avg(week.map((r) => r.systolic));
  const avgD = avg(week.map((r) => r.diastolic));
  const prevS = avg(prevWeek.map((r) => r.systolic));
  const delta = avgS != null && prevS != null ? avgS - prevS : null;

  const todayPoint = series[series.length - 1];
  const score = computeHealthScore(series, user, medAdherence(reminders, medLogs));
  const lastSleep = sleeps[0];
  const lastMood = moods[0] && dayKey(moods[0].logged_at) === today ? moods[0] : null;

  const wd = weekdayIndex();
  const measuredToday = readings.some((r) => dayKey(r.measured_at) === today);
  const activeToday = (todayPoint?.minutes ?? 0) > 0;
  const tasks: TaskItem[] = reminders
    .filter((r) => r.enabled && r.days.includes(wd))
    .map((r) => ({
      id: r.id, title: r.title, type: r.type, time: r.time,
      done: r.type === "obat" ? medLogs.some((m) => m.reminder_id === r.id && dayKey(m.taken_at) === today)
        : r.type === "ukur" ? measuredToday : r.type === "aktivitas" ? activeToday : false,
    }));
  const doneCount = tasks.filter((t) => t.done).length;

  return (
    <div className="space-y-5">
      <div className="animate-fade-up">
        <p className="text-sm font-medium text-muted-foreground">{fmtLongDate(new Date())}</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight md:text-[28px]">{greeting()}, {user.name.split(" ")[0]} 👋</h1>
      </div>

      {cat?.key === "krisis" && (
        <div className="flex gap-3 rounded-3xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
          <div className="text-sm"><b>Tekanan darah terakhir sangat tinggi.</b> {cat.advice}</div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
        {/* Kartu tensi */}
        <section className="card-soft relative overflow-hidden p-5 md:col-span-2 lg:col-span-7">
          <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-heart/10 blur-2xl" />
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="icon-tile bg-heart-soft text-heart"><HeartPulse className="size-5" /></span>
              <div>
                <div className="font-semibold">Tensi terakhir</div>
                <div className="text-xs text-muted-foreground">{latest ? relativeTime(latest.measured_at) : "Belum ada data"}</div>
              </div>
            </div>
            {cat && <BpBadge category={cat} />}
          </div>
          {latest ? (
            <>
              <div className="mt-5 flex items-end gap-2">
                <span className="text-5xl font-extrabold tracking-tight tabular-nums md:text-6xl">{latest.systolic}<span className="text-muted-foreground/60">/</span>{latest.diastolic}</span>
                <span className="mb-2 text-sm font-medium text-muted-foreground">mmHg{latest.pulse ? ` · nadi ${latest.pulse}` : ""}</span>
              </div>
              <div className="mt-5"><BpGauge category={cat} /></div>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{cat?.advice}</p>
            </>
          ) : (
            <p className="mt-6 text-sm text-muted-foreground">Ukur tekanan darah Anda dan catat hasilnya untuk mulai memantau.</p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href="/catat?tab=tensi" className="inline-flex h-11 items-center gap-2 rounded-full bg-heart px-5 text-sm font-semibold text-white shadow-md shadow-rose-500/25 transition active:scale-[.97]">
              <HeartPulse className="size-[18px]" /> Catat tensi
            </Link>
            {avgS != null && (
              <div className="rounded-full bg-secondary px-4 py-2.5 text-sm">
                Rata-rata 7 hari: <b className="tabular-nums">{avgS}/{avgD}</b>
                {delta != null && delta !== 0 && (
                  <span className={delta < 0 ? "ml-2 inline-flex items-center gap-0.5 text-emerald-600" : "ml-2 inline-flex items-center gap-0.5 text-red-500"}>
                    {delta < 0 ? <TrendingDown className="size-4" /> : <TrendingUp className="size-4" />}{Math.abs(delta)}
                  </span>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Skor kesehatan */}
        <section className="card-soft p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Skor kesehatan</div>
            <span className="section-label">7 hari</span>
          </div>
          <div className="mt-4 flex items-center gap-5">
            <ScoreRing value={score.total} />
            <ul className="flex-1 space-y-2">
              {score.parts.map((p) => (
                <li key={p.label}>
                  <div className="flex justify-between text-xs"><span className="text-muted-foreground">{p.label}</span><span className="font-semibold tabular-nums">{p.score}/{p.max}</span></div>
                  <Progress value={(p.score / p.max) * 100} className="mt-1 h-1.5" />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Metrik hari ini */}
        <div className="grid grid-cols-2 gap-4 md:col-span-2 lg:col-span-12 lg:grid-cols-4">
          <MetricCard href="/catat?tab=aktivitas" icon={Footprints} tile="bg-accent text-primary" label="Langkah hari ini"
            value={(todayPoint?.steps ?? 0).toLocaleString("id-ID")} sub={`target ${user.step_goal.toLocaleString("id-ID")}`}
            progress={((todayPoint?.steps ?? 0) / user.step_goal) * 100} />
          <MetricCard href="/catat?tab=aktivitas" icon={Timer} tile="bg-amber-100 text-amber-600 dark:bg-amber-500/15" label="Menit aktif"
            value={`${todayPoint?.minutes ?? 0}`} sub={`target ${user.active_minutes_goal} menit`}
            progress={((todayPoint?.minutes ?? 0) / user.active_minutes_goal) * 100} />
          <MetricCard href="/catat?tab=tidur" icon={Bed} tile="bg-ai-soft text-ai" label="Tidur terakhir"
            value={lastSleep ? `${lastSleep.hours} jam` : "—"} sub={lastSleep ? `kualitas ${"★".repeat(lastSleep.quality)}` : "belum dicatat"} />
          <MetricCard href="/catat?tab=stres" icon={Smile} tile="bg-heart-soft text-heart" label="Stres hari ini"
            value={lastMood ? `${MOODS[lastMood.stress]} ${lastMood.stress}/5` : "—"} sub={lastMood ? (lastMood.stress >= 4 ? "coba latihan napas" : "tetap tenang") : "bagaimana perasaan Anda?"} />
        </div>

        {/* Grafik */}
        <section className="card-soft p-5 md:col-span-2 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">Tren tensi 14 hari</div>
              <div className="text-xs text-muted-foreground">Garis putus-putus = target Anda ({user.target_systolic}/{user.target_diastolic})</div>
            </div>
            <Link href="/tren" className="inline-flex items-center gap-1 text-sm font-semibold text-primary">Detail <ArrowRight className="size-4" /></Link>
          </div>
          <div className="mt-4">
            {series.some((p) => p.systolic) ? <BpTrendChart data={series} targetS={user.target_systolic} targetD={user.target_diastolic} height={230} />
              : <div className="flex h-[230px] items-center justify-center rounded-2xl bg-secondary/50 text-sm text-muted-foreground">Grafik muncul setelah ada catatan tensi.</div>}
          </div>
        </section>

        {/* Tugas hari ini */}
        <section className="card-soft p-5 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="font-semibold">Rencana hari ini</div>
            {tasks.length > 0 && <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">{doneCount}/{tasks.length}</span>}
          </div>
          <TodayTasks tasks={tasks} />
        </section>

        <div className="md:col-span-2 lg:col-span-12">
          <InsightCard today={today} />
        </div>
      </div>
    </div>
  );
}

function MetricCard({ href, icon: Icon, tile, label, value, sub, progress }: {
  href: string; icon: React.ElementType; tile: string; label: string; value: string; sub: string; progress?: number;
}) {
  return (
    <Link href={href} className="card-soft group p-4 transition hover:-translate-y-0.5 hover:shadow-md md:p-5">
      <span className={`icon-tile ${tile}`}><Icon className="size-5" /></span>
      <div className="mt-3 text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-xl font-extrabold tracking-tight tabular-nums md:text-2xl">{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>
      {progress != null && <Progress value={Math.min(100, progress)} className="mt-3 h-1.5" />}
    </Link>
  );
}
