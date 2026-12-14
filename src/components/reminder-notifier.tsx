"use client";

import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Reminder } from "@/lib/types";

/** Memunculkan notifikasi saat jam pengingat tiba (selama aplikasi terbuka). */
export function ReminderNotifier({ reminders }: { reminders: Reminder[] }) {
  const { toast } = useToast();
  useEffect(() => {
    const check = () => {
      const now = new Date();
      const hhmm = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
      const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", weekday: "short" }).format(now));
      const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
      for (const r of reminders) {
        if (!r.enabled || r.time !== hhmm || !r.days.includes(wd)) continue;
        const key = `tt-notified-${r.id}-${day}-${hhmm}`;
        if (localStorage.getItem(key)) continue;
        localStorage.setItem(key, "1");
        const body = r.type === "obat" ? "Waktunya minum obat." : r.type === "ukur" ? "Waktunya mengukur tekanan darah." : "Jangan lupa ya!";
        toast({ title: `⏰ ${r.title}`, description: body });
        if ("Notification" in window && Notification.permission === "granted") {
          try { new Notification(r.title, { body, icon: "/icon.svg", tag: key }); } catch {}
        }
      }
    };
    check();
    const t = setInterval(check, 20000);
    return () => clearInterval(t);
  }, [reminders, toast]);
  return null;
}
