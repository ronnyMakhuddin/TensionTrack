import { requireUser } from "@/lib/auth";
import { getActivityLogs, getBpReadings, getFoodLogs, getLabResults, getMedLogs, getMoodLogs, getReminders, getSleepLogs } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { LogCenter } from "@/components/catat/log-center";

export const metadata = { title: "Catat" };

export default async function CatatPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const { tab } = await searchParams;
  const [bp, food, activity, sleep, mood, med, lab, reminders] = await Promise.all([
    getBpReadings(user.id, 365, 30),
    getFoodLogs(user.id, 30),
    getActivityLogs(user.id, 30),
    getSleepLogs(user.id, 30),
    getMoodLogs(user.id, 30),
    getMedLogs(user.id, 30),
    getLabResults(user.id, 30),
    getReminders(user.id),
  ]);
  return (
    <>
      <PageHeader title="Catat harian" description="Semakin rutin mencatat, semakin akurat tren dan saran untuk Anda." />
      <LogCenter
        initialTab={tab}
        data={{ bp, food, activity, sleep, mood, med, lab }}
        gender={user.gender}
        medNames={reminders.filter((r) => r.type === "obat").map((r) => ({ id: r.id, title: r.title }))}
        userMeds={user.medications ?? ""}
      />
    </>
  );
}
