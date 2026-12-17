import { AppShell } from "@/components/app-shell";
import { ReminderNotifier } from "@/components/reminder-notifier";
import { requireUser } from "@/lib/auth";
import { getReminders } from "@/lib/data";
import { countPending } from "@/lib/admin";

export const dynamic = "force-dynamic";
/** Server action AI (insight, analisis makan, relaksasi) butuh waktu lebih lama di model gratis. */
export const maxDuration = 60;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [reminders, pendingCount] = await Promise.all([getReminders(user.id), user.is_staff ? countPending() : 0]);
  return (
    <AppShell userName={user.name} isAdmin={user.is_staff} pendingCount={pendingCount}>
      {children}
      <ReminderNotifier reminders={reminders} />
    </AppShell>
  );
}
