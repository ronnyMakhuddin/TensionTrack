"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteLogAction } from "@/actions/logs";
import { relativeTime, fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export type HistoryRow = { id: string; at: string; title: React.ReactNode; sub?: React.ReactNode; icon: React.ReactNode; tile: string };

export function History({ kind, rows, empty }: { kind: Parameters<typeof deleteLogAction>[0]; rows: HistoryRow[]; empty: string }) {
  const [pending, start] = useTransition();
  const { toast } = useToast();
  return (
    <div className="card-soft p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="font-semibold">Riwayat</div>
        <span className="section-label">{rows.length} terakhir</span>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-2xl bg-secondary/50 p-6 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className={cn("space-y-2", pending && "opacity-60")}>
          {rows.map((r) => (
            <li key={r.id} className="group flex items-center gap-3 rounded-2xl bg-secondary/50 p-3">
              <span className={cn("icon-tile size-9", r.tile)}>{r.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{r.title}</div>
                <div className="truncate text-xs text-muted-foreground" title={fmtDateTime(r.at)}>
                  {relativeTime(r.at)}{r.sub ? <> · {r.sub}</> : null}
                </div>
              </div>
              <button
                type="button"
                aria-label="Hapus"
                onClick={() => {
                  if (!confirmDelete()) return;
                  start(async () => { await deleteLogAction(kind, r.id); toast({ title: "Catatan dihapus" }); });
                }}
                className="rounded-full p-2 text-muted-foreground opacity-60 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function confirmDelete() {
  return typeof window === "undefined" ? false : window.confirm("Hapus catatan ini?");
}
