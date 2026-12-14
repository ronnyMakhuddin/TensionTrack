import { requireUser } from "@/lib/auth";
import { getReminders } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { ReminderManager } from "@/components/reminder-manager";

export const metadata = { title: "Pengingat" };

export default async function PengingatPage() {
  const user = await requireUser();
  const reminders = await getReminders(user.id);
  return (
    <>
      <PageHeader title="Pengingat" description="Jadwal minum obat, ukur tensi, dan aktivitas. Notifikasi muncul saat aplikasi terbuka." />
      <ReminderManager reminders={reminders} />
    </>
  );
}
