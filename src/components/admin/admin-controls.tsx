"use client";

import { useTransition } from "react";
import { setRoleAction, assignNurseAction } from "@/actions/admin";
import { useToast } from "@/hooks/use-toast";
import { ROLE_LABEL, type Role } from "@/lib/types";

type Nurse = { id: string; name: string };

const selectCls = "h-11 rounded-full border border-input bg-card px-4 text-sm font-semibold outline-none focus:border-primary disabled:opacity-50";

export function AdminControls({ userId, role, nurseId, nurses, isSelf }: {
  userId: string; role: string; nurseId: string | null; nurses: Nurse[]; isSelf: boolean;
}) {
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const run = (fn: () => Promise<{ ok: boolean; message: string }>) =>
    start(async () => {
      const r = await fn();
      toast({ title: r.message, variant: r.ok ? "default" : "destructive" });
    });

  return (
    <div className="flex flex-wrap gap-2">
      {role === "pasien" && (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Ners:</span>
          <select className={selectCls} disabled={pending} value={nurseId ?? ""}
            onChange={(e) => run(() => assignNurseAction(userId, e.target.value || null))}>
            <option value="">— belum ditugaskan —</option>
            {nurses.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
          </select>
        </label>
      )}
      {!isSelf && (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Peran:</span>
          <select className={selectCls} disabled={pending} value={role}
            onChange={(e) => {
              const next = e.target.value as Role;
              if (!confirm(`Ubah peran menjadi ${ROLE_LABEL[next]}?${next !== "pasien" ? " Pengguna ini akan dapat melihat data pasien." : ""}`)) return;
              run(() => setRoleAction(userId, next));
            }}>
            {(["pasien", "ners", "admin"] as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}
