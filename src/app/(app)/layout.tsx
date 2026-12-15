import { AppShell } from "@/components/app-shell";
import { ReminderNotifier } from "@/components/reminder-notifier";
import { requireUser } from "@/lib/auth";
import { getReminders } from "@/lib/data";

export const dynamic = "force-dynamic";
/** Server action AI (insight, analisis makan, relaksasi) butuh waktu lebih lama di model gratis. */
export const maxDuration = 60;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const reminders = await getReminders(user.id);
  return (
    <AppShell userName={user.name} isAdmin={user.is_staff}>
      {children}
      <ReminderNotifier reminders={reminders} />
    </AppShell>
  );
}
