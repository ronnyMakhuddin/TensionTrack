import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { avg, classifyBp, BP_CATEGORIES } from "@/lib/bp";
import { getBpReadings, getDailySeries } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { AreaMetricChart, BarMetricChart, BpTrendChart } from "@/components/charts";
import { BpBadge } from "@/components/bp-gauge";

export const metadata = { title: "Tren" };

const RANGES = [7, 30, 90] as const;

export default async function TrenPage({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const user = await requireUser();
  const { r } = await searchParams;
  const days = RANGES.includes(Number(r) as 7) ? Number(r) : 30;
  const [series, readings] = await Promise.all([getDailySeries(user.id, days), getBpReadings(user.id, days)]);

  const s = avg(readings.map((x) => x.systolic));
  const d = avg(readings.map((x) => x.diastolic));
  const p = avg(readings.map((x) => x.pulse).filter((x): x is number => x != null));
  const cat = s != null && d != null ? classifyBp(s, d) : null;
  const inTarget = readings.filter((x) => x.systolic < user.target_systolic && x.diastolic < user.target_diastolic).length;
  const maxR = readings.reduce<(typeof readings)[number] | null>((m, x) => (!m || x.systolic > m.systolic ? x : m), null);
  const minR = readings.reduce<(typeof readings)[number] | null>((m, x) => (!m || x.systolic < m.systolic ? x : m), null);

  const dist = Object.values(BP_CATEGORIES).map((c) => ({ c, n: readings.filter((x) => classifyBp(x.systolic, x.diastolic).key === c.key).length }));
  const totalMin = series.reduce((a, x) => a + x.minutes, 0);
  const sleeps = series.map((x) => x.sleep).filter((x): x is number => x != null);
  const sleepAvg = sleeps.length ? (sleeps.reduce((a, b) => a + b, 0) / sleeps.length).toFixed(1) : "—";
  const salty = series.reduce((a, x) => a + x.salty, 0);

  return (
    <>
      <PageHeader title="Tren kesehatan" description="Lihat pola tensi dan gaya hidup Anda dari waktu ke waktu."
        actions={
          <div className="flex rounded-full bg-card p-1 shadow-sm ring-1 ring-border/70">
            {RANGES.map((x) => (
              <Link key={x} href={`/tren?r=${x}`} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${x === days ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{x} hari</Link>
            ))}
          </div>
        } />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Rata-rata tensi" value={s != null ? `${s}/${d}` : "—"} sub={cat ? <BpBadge category={cat} className="mt-1" /> : "belum ada data"} />
        <Stat label="Dalam target" value={readings.length ? `${Math.round((inTarget / readings.length) * 100)}%` : "—"} sub={`${inTarget} dari ${readings.length} pengukuran`} />
        <Stat label="Tertinggi / terendah" value={maxR && minR ? `${maxR.systolic} / ${minR.systolic}` : "—"} sub="sistolik (mmHg)" />
        <Stat label="Rata-rata nadi" value={p != null ? `${p}` : "—"} sub="denyut per menit" />
      </div>

      <section className="card-soft mt-4 p-5">
        <div className="font-semibold">Tekanan darah harian</div>
        <div className="mb-3 text-xs text-muted-foreground">Rata-rata per hari · <span className="text-heart">● sistolik</span> <span className="text-ai">● diastolik</span> · garis putus-putus = target</div>
        <BpTrendChart data={series} targetS={user.target_systolic} targetD={user.target_diastolic} height={300} />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="card-soft p-5">
          <div className="font-semibold">Sebaran kategori</div>
          <div className="mb-4 text-xs text-muted-foreground">{readings.length} pengukuran</div>
          <ul className="space-y-3">
            {dist.map(({ c, n }) => (
              <li key={c.key}>
                <div className="flex justify-between text-sm"><span>{c.label}</span><span className="font-semibold tabular-nums">{n}</span></div>
                <div className="mt-1 h-2 rounded-full bg-secondary">
                  <div className="h-2 rounded-full" style={{ width: `${readings.length ? (n / readings.length) * 100 : 0}%`, backgroundColor: c.hex }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="card-soft p-5 lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <div className="font-semibold">Menit aktif per hari</div>
            <div className="text-sm text-muted-foreground">Total <b className="text-foreground">{totalMin}</b> menit</div>
          </div>
          <div className="mt-3"><BarMetricChart data={series} dataKey="minutes" name="Menit aktif" color="#0D9488" unit="menit" goal={user.active_minutes_goal} /></div>
        </section>
        <section className="card-soft p-5">
          <div className="flex items-baseline justify-between">
            <div className="font-semibold">Durasi tidur</div>
            <div className="text-sm text-muted-foreground">Rata-rata <b className="text-foreground">{sleepAvg}</b> jam</div>
          </div>
          <div className="mt-3"><AreaMetricChart data={series} dataKey="sleep" name="Tidur" color="#6366F1" unit="jam" domain={[0, 12]} /></div>
        </section>
        <section className="card-soft p-5">
          <div className="font-semibold">Tingkat stres</div>
          <div className="text-xs text-muted-foreground">1 = tenang, 5 = sangat tinggi</div>
          <div className="mt-3"><AreaMetricChart data={series} dataKey="stress" name="Stres" color="#F43F5E" unit="/5" domain={[0, 5]} /></div>
        </section>
        <section className="card-soft p-5">
          <div className="flex items-baseline justify-between">
            <div className="font-semibold">Makanan tinggi garam</div>
            <div className="text-sm text-muted-foreground"><b className="text-foreground">{salty}</b> kali</div>
          </div>
          <div className="mt-3"><BarMetricChart data={series} dataKey="salty" name="Makanan asin" color="#F59E0B" unit="kali" /></div>
        </section>
      </div>
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: React.ReactNode }) {
  return (
    <div className="card-soft p-4 md:p-5">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums">{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}
