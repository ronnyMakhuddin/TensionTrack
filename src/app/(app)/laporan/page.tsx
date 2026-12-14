import { requireUser } from "@/lib/auth";
import { avg, classifyBp } from "@/lib/bp";
import { getBpReadings, getDailySeries, getMedLogs, getReminders, medAdherence } from "@/lib/data";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { ReportActions } from "@/components/report-actions";
import { LogoMark } from "@/components/logo";

export const metadata = { title: "Laporan" };

export default async function LaporanPage() {
  const user = await requireUser();
  const [readings, series, reminders, medLogs] = await Promise.all([
    getBpReadings(user.id, 30), getDailySeries(user.id, 30), getReminders(user.id), getMedLogs(user.id, 200),
  ]);
  const s = avg(readings.map((r) => r.systolic));
  const d = avg(readings.map((r) => r.diastolic));
  const p = avg(readings.map((r) => r.pulse).filter((x): x is number => x != null));
  const cat = s != null && d != null ? classifyBp(s, d) : null;
  const inTarget = readings.filter((r) => r.systolic < user.target_systolic && r.diastolic < user.target_diastolic).length;
  const totalMin = series.reduce((a, x) => a + x.minutes, 0);
  const activeDays = series.filter((x) => x.minutes > 0).length;
  const sleeps = series.map((x) => x.sleep).filter((x): x is number => x != null);
  const sleepAvg = sleeps.length ? (sleeps.reduce((a, b) => a + b, 0) / sleeps.length).toFixed(1) : null;
  const stresses = series.map((x) => x.stress).filter((x): x is number => x != null);
  const stressAvg = stresses.length ? (stresses.reduce((a, b) => a + b, 0) / stresses.length).toFixed(1) : null;
  const salty = series.reduce((a, x) => a + x.salty, 0);
  const adherence = medAdherence(reminders, medLogs);
  const age = user.birth_year ? new Date().getFullYear() - user.birth_year : null;
  const from = series[0]?.day;
  const to = series[series.length - 1]?.day;

  const summary = [
    `*Laporan TensionTrack* (${from} s.d. ${to})`,
    `Nama: ${user.name}${age ? `, ${age} th` : ""}`,
    user.medications ? `Obat: ${user.medications}` : null,
    ``,
    `*Tekanan darah (30 hari)*`,
    s != null ? `Rata-rata: ${s}/${d} mmHg (${cat?.label})` : "Belum ada data tensi",
    p != null ? `Nadi rata-rata: ${p} bpm` : null,
    readings.length ? `Dalam target (<${user.target_systolic}/${user.target_diastolic}): ${inTarget}/${readings.length} pengukuran` : null,
    ...readings.slice(0, 10).map((r) => `• ${fmtDateTime(r.measured_at)}: ${r.systolic}/${r.diastolic}${r.pulse ? ` nadi ${r.pulse}` : ""}`),
    ``,
    `*Gaya hidup*`,
    `Aktivitas: ${totalMin} menit (${activeDays} hari aktif)`,
    sleepAvg ? `Tidur rata-rata: ${sleepAvg} jam` : null,
    stressAvg ? `Stres rata-rata: ${stressAvg}/5` : null,
    `Makanan tinggi garam: ${salty} kali`,
    adherence != null ? `Kepatuhan obat 7 hari: ${Math.round(adherence * 100)}%` : null,
  ].filter((x) => x !== null).join("\n");

  return (
    <>
      <PageHeader className="no-print" title="Laporan kesehatan" description="Ringkasan 30 hari untuk dibawa ke dokter atau dikirim ke Ners Counselor."
        actions={<ReportActions summary={summary} nursePhone={user.nurse_phone ?? ""} />} />

      <article className="card-soft mx-auto max-w-3xl p-6 md:p-8 print:border-0 print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b border-border/70 pb-5">
          <div className="flex items-center gap-3">
            <LogoMark className="size-11" />
            <div>
              <div className="text-lg font-extrabold">Laporan Pemantauan Hipertensi</div>
              <div className="text-sm text-muted-foreground">Periode {from && fmtDate(from)} – {to && fmtDate(to)}</div>
            </div>
          </div>
          <div className="text-right text-sm">
            <div className="font-bold">{user.name}</div>
            <div className="text-muted-foreground">{[age && `${age} th`, user.gender].filter(Boolean).join(" · ")}</div>
          </div>
        </header>

        <section className="grid grid-cols-2 gap-3 py-5 md:grid-cols-4">
          <Box label="Rata-rata tensi" value={s != null ? `${s}/${d}` : "—"} sub={cat?.label ?? "mmHg"} />
          <Box label="Dalam target" value={readings.length ? `${Math.round((inTarget / readings.length) * 100)}%` : "—"} sub={`${readings.length} pengukuran`} />
          <Box label="Nadi rata-rata" value={p != null ? String(p) : "—"} sub="bpm" />
          <Box label="Kepatuhan obat" value={adherence != null ? `${Math.round(adherence * 100)}%` : "—"} sub="7 hari terakhir" />
        </section>

        {(user.health_history || user.medications) && (
          <section className="rounded-2xl bg-secondary/50 p-4 text-sm">
            {user.health_history && <p><b>Riwayat:</b> {user.health_history}</p>}
            {user.medications && <p className="mt-1"><b>Obat rutin:</b> {user.medications}</p>}
          </section>
        )}

        <section className="mt-5">
          <h2 className="section-label mb-2">Gaya hidup (30 hari)</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Box label="Menit aktif" value={String(totalMin)} sub={`${activeDays} hari aktif`} />
            <Box label="Tidur" value={sleepAvg ? `${sleepAvg} j` : "—"} sub="rata-rata/malam" />
            <Box label="Stres" value={stressAvg ? `${stressAvg}/5` : "—"} sub="rata-rata" />
            <Box label="Makanan asin" value={String(salty)} sub="kali tercatat" />
          </div>
        </section>

        <section className="mt-6">
          <h2 className="section-label mb-2">Riwayat tekanan darah</h2>
          {readings.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada data.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-semibold">Waktu</th><th className="py-2 pr-3 font-semibold">Tensi</th><th className="py-2 pr-3 font-semibold">Nadi</th><th className="py-2 pr-3 font-semibold">Kategori</th><th className="py-2 font-semibold">Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.map((r) => {
                    const c = classifyBp(r.systolic, r.diastolic);
                    return (
                      <tr key={r.id} className="border-b border-border/40 last:border-0">
                        <td className="whitespace-nowrap py-2 pr-3">{fmtDateTime(r.measured_at)}</td>
                        <td className="py-2 pr-3 font-bold tabular-nums">{r.systolic}/{r.diastolic}</td>
                        <td className="py-2 pr-3 tabular-nums">{r.pulse ?? "—"}</td>
                        <td className={`py-2 pr-3 font-semibold ${c.text}`}>{c.short}</td>
                        <td className="py-2 text-muted-foreground">{r.note ?? ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <footer className="mt-6 border-t border-border/70 pt-4 text-xs text-muted-foreground">
          Dibuat otomatis oleh TensionTrack dari catatan mandiri pasien. Klasifikasi mengacu ACC/AHA 2017. Bukan pengganti pemeriksaan klinis.
        </footer>
      </article>
    </>
  );
}

function Box({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-border/70 p-3">
      <div className="text-[11px] font-semibold text-muted-foreground">{label}</div>
      <div className="text-xl font-extrabold tabular-nums">{value}</div>
      <div className="text-[11px] text-muted-foreground">{sub}</div>
    </div>
  );
}
