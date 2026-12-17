"use client";

import { useState, useTransition } from "react";
import { Check, MessageCircle, Stethoscope, X } from "lucide-react";
import { approveAsNurseAction, approveUserAction, rejectUserAction } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { relativeTime } from "@/lib/format";
import { cn, waLink } from "@/lib/utils";
import type { PendingRow } from "@/lib/admin";

const selectCls = "h-10 rounded-full border border-input bg-card px-3 text-sm font-semibold outline-none focus:border-primary disabled:opacity-50";

export function PendingList({ rows, nurses, isAdmin, viewerName }: {
  rows: PendingRow[]; nurses: { id: string; name: string }[]; isAdmin: boolean; viewerName: string;
}) {
  const waiting = rows.filter((r) => r.status === "menunggu");
  const rejected = rows.filter((r) => r.status === "ditolak");
  return (
    <>
      <section className="card-soft mt-4 overflow-hidden">
        {waiting.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">Tidak ada pendaftar yang menunggu persetujuan.</p>
        ) : (
          <ul className="divide-y divide-border/70">
            {waiting.map((r) => <PendingItem key={r.id} row={r} nurses={nurses} isAdmin={isAdmin} viewerName={viewerName} />)}
          </ul>
        )}
      </section>
      {isAdmin && rejected.length > 0 && (
        <details className="card-soft mt-4 overflow-hidden">
          <summary className="cursor-pointer p-4 text-sm font-semibold md:px-5">Pernah ditolak ({rejected.length})</summary>
          <ul className="divide-y divide-border/70 border-t border-border/70">
            {rejected.map((r) => <PendingItem key={r.id} row={r} nurses={nurses} isAdmin={isAdmin} viewerName={viewerName} />)}
          </ul>
        </details>
      )}
    </>
  );
}

function PendingItem({ row, nurses, isAdmin, viewerName }: { row: PendingRow; nurses: { id: string; name: string }[]; isAdmin: boolean; viewerName: string }) {
  const [pending, start] = useTransition();
  const [nurseId, setNurseId] = useState("");
  const { toast } = useToast();
  const run = (fn: () => Promise<{ ok: boolean; message: string }>) =>
    start(async () => {
      const r = await fn();
      toast({ title: r.message, variant: r.ok ? "default" : "destructive" });
    });
  const rejected = row.status === "ditolak";

  return (
    <li className={cn("flex flex-wrap items-center gap-4 p-4 md:px-5", pending && "opacity-60")}>
      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
        {row.name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">{row.name}</div>
        <div className="truncate text-xs text-muted-foreground">{[row.phone, row.email].filter(Boolean).join(" · ")}</div>
        <div className="text-xs text-muted-foreground">
          Mendaftar {relativeTime(row.created_at)}
          {rejected && row.reviewed_at && <> · ditolak {row.reviewer_name ? `oleh ${row.reviewer_name} ` : ""}{relativeTime(row.reviewed_at)}</>}
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        {row.phone && (
          <Button asChild size="sm" variant="outline">
            <a href={waLink(row.phone, `Halo ${row.name}, saya dari tim TensionTrack. Kami ingin memastikan pendaftaran Anda.`)} target="_blank" rel="noreferrer"><MessageCircle /> WA</a>
          </Button>
        )}
        {isAdmin ? (
          <select aria-label="Ners pendamping" className={selectCls} disabled={pending} value={nurseId} onChange={(e) => setNurseId(e.target.value)}>
            <option value="">Ners: pilih nanti</option>
            {nurses.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
          </select>
        ) : (
          <span className="text-xs text-muted-foreground">Ners: <b className="text-foreground">{viewerName}</b></span>
        )}
        <Button size="sm" disabled={pending} onClick={() => run(() => approveUserAction(row.id, nurseId || null))}>
          <Check /> Setujui
        </Button>
        {isAdmin && (
          <Button size="sm" variant="outline" disabled={pending}
            onClick={() => {
              if (!confirm(`Setujui ${row.name} sebagai Ners Counselor? Ia akan dapat melihat data pasien dampingannya.`)) return;
              run(() => approveAsNurseAction(row.id));
            }}>
            <Stethoscope /> Setujui sebagai ners
          </Button>
        )}
        {!rejected && (
          <Button size="sm" variant="outline" disabled={pending} className="text-destructive hover:bg-destructive/10"
            onClick={() => {
              if (!confirm(`Tolak pendaftaran ${row.name}? Ia tidak akan bisa memakai aplikasi.`)) return;
              run(() => rejectUserAction(row.id));
            }}>
            <X /> Tolak
          </Button>
        )}
      </div>
    </li>
  );
}
