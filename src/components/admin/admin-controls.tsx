"use client";

import { useState, useTransition } from "react";
import { Copy, KeyRound, MessageCircle } from "lucide-react";
import { setRoleAction, assignNurseAction, resetPasswordAction } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { waLink } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { ROLE_LABEL, type Role } from "@/lib/types";

type Nurse = { id: string; name: string };

const selectCls = "h-11 rounded-full border border-input bg-card px-4 text-sm font-semibold outline-none focus:border-primary disabled:opacity-50";

export function AdminControls({ userId, role, nurseId, nurses, isSelf, name, email, phone }: {
  userId: string; role: string; nurseId: string | null; nurses: Nurse[]; isSelf: boolean;
  name: string; email: string; phone: string | null;
}) {
  const [pending, start] = useTransition();
  const [tempPassword, setTempPassword] = useState<string | null>(null);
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
      {!isSelf && (
        <Button type="button" variant="outline" disabled={pending}
          onClick={() => {
            if (!confirm(`Buat kata sandi sementara untuk ${name}? Kata sandi lama tidak berlaku lagi.`)) return;
            start(async () => {
              const r = await resetPasswordAction(userId);
              toast({ title: r.message, variant: r.ok ? "default" : "destructive" });
              if (r.ok && "password" in r) setTempPassword(r.password ?? null);
            });
          }}>
          <KeyRound /> Reset kata sandi
        </Button>
      )}
      {tempPassword && (
        <div role="status" className="w-full rounded-2xl border border-primary/30 bg-accent p-4 text-sm text-accent-foreground">
          <div className="font-semibold">Kata sandi sementara untuk {name}</div>
          <div className="mt-2 font-mono text-2xl font-bold tracking-widest">{tempPassword}</div>
          <p className="mt-2 text-xs text-muted-foreground">
            Hanya ditampilkan sekali. Sampaikan langsung ke pengguna, lalu minta ia menggantinya di Profil &rarr; Ganti kata sandi.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline"
              onClick={async () => { await navigator.clipboard.writeText(tempPassword); toast({ title: "Kata sandi disalin" }); }}>
              <Copy /> Salin
            </Button>
            {phone && (
              <Button asChild size="sm" className="bg-[#25D366] text-white hover:bg-[#25D366]/90">
                <a href={waLink(phone, `Halo ${name}, kata sandi sementara TensionTrack Anda: ${tempPassword}\nMasuk dengan email ${email}, lalu segera ganti di menu Profil > Ganti kata sandi.`)}
                  target="_blank" rel="noreferrer"><MessageCircle /> Kirim via WA</a>
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
