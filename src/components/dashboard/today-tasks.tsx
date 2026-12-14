"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { Check, Pill, Activity, HeartPulse, Bell } from "lucide-react";
import { takeMedAction } from "@/actions/logs";
import { cn } from "@/lib/utils";

export type TaskItem = { id: string; title: string; type: string; time: string; done: boolean };

const ICONS: Record<string, React.ElementType> = { obat: Pill, ukur: HeartPulse, aktivitas: Activity, lainnya: Bell };

export function TodayTasks({ tasks }: { tasks: TaskItem[] }) {
  const [optimistic, setDone] = useOptimistic(tasks, (state, id: string) => state.map((t) => (t.id === id ? { ...t, done: true } : t)));
  const [, start] = useTransition();

  if (!tasks.length) {
    return (
      <p className="text-sm text-muted-foreground">
        Belum ada pengingat untuk hari ini. <Link href="/pengingat" className="font-semibold text-primary">Tambah pengingat</Link>
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {optimistic.map((t) => {
        const Icon = ICONS[t.type] ?? Bell;
        const action =
          t.type === "obat" ? (
            <button
              type="button"
              disabled={t.done}
              onClick={() => start(async () => { setDone(t.id); await takeMedAction(t.id, t.title); })}
              className={cn("chip h-8 px-3 text-xs", t.done && "border-emerald-500 bg-emerald-500 text-white")}
            >
              {t.done ? <><Check className="size-3.5" /> Diminum</> : "Sudah minum"}
            </button>
          ) : t.type === "ukur" ? (
            t.done ? <span className="chip h-8 border-emerald-500 bg-emerald-500 px-3 text-xs text-white"><Check className="size-3.5" /> Selesai</span>
              : <Link href="/catat?tab=tensi" className="chip h-8 px-3 text-xs">Ukur</Link>
          ) : t.type === "aktivitas" ? (
            t.done ? <span className="chip h-8 border-emerald-500 bg-emerald-500 px-3 text-xs text-white"><Check className="size-3.5" /> Selesai</span>
              : <Link href="/catat?tab=aktivitas" className="chip h-8 px-3 text-xs">Catat</Link>
          ) : null;
        return (
          <li key={t.id} className={cn("flex items-center gap-3 rounded-2xl bg-secondary/60 p-3 transition", t.done && "opacity-70")}>
            <span className={cn("icon-tile size-9", t.done ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15" : "bg-card text-primary")}><Icon className="size-[18px]" /></span>
            <div className="min-w-0 flex-1">
              <div className={cn("truncate text-sm font-semibold", t.done && "line-through decoration-2")}>{t.title}</div>
              <div className="text-xs text-muted-foreground tabular-nums">{t.time}</div>
            </div>
            {action}
          </li>
        );
      })}
    </ul>
  );
}
