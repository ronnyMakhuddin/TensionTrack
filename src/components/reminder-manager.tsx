"use client";

import { useActionState, useEffect, useOptimistic, useState, useTransition } from "react";
import { Activity, Bell, BellRing, HeartPulse, Pill, Plus, Trash2 } from "lucide-react";
import { addReminderAction, deleteReminderAction, toggleReminderAction } from "@/actions/settings";
import { ChipGroup, Field, SubmitButton, useNoResetSubmit, useActionFeedback } from "@/components/form-bits";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Reminder } from "@/lib/types";

const TYPES = [
  { value: "obat", label: "Obat", icon: Pill, tile: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15" },
  { value: "ukur", label: "Ukur tensi", icon: HeartPulse, tile: "bg-heart-soft text-heart" },
  { value: "aktivitas", label: "Aktivitas", icon: Activity, tile: "bg-accent text-primary" },
  { value: "lainnya", label: "Lainnya", icon: Bell, tile: "bg-ai-soft text-ai" },
];
const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function ReminderManager({ reminders }: { reminders: Reminder[] }) {
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState<string>("default");
  const [list, apply] = useOptimistic(reminders, (state, a: { id: string; enabled?: boolean; del?: boolean }) =>
    a.del ? state.filter((r) => r.id !== a.id) : state.map((r) => (r.id === a.id ? { ...r, enabled: a.enabled! } : r)));
  const [, start] = useTransition();

  useEffect(() => { if ("Notification" in window) setPerm(Notification.permission); }, []);

  return (
    <div className="space-y-4">
      {perm !== "granted" && perm !== "unsupported" && (
        <div className="card-soft flex flex-wrap items-center gap-3 p-4">
          <span className="icon-tile bg-amber-100 text-amber-600 dark:bg-amber-500/15"><BellRing className="size-5" /></span>
          <div className="min-w-0 flex-1 text-sm">
            <div className="font-semibold">Aktifkan notifikasi</div>
            <div className="text-muted-foreground">{perm === "denied" ? "Notifikasi diblokir. Izinkan lewat pengaturan browser." : "Agar pengingat muncul di layar saat waktunya tiba."}</div>
          </div>
          {perm === "default" && <Button size="sm" onClick={async () => setPerm(await Notification.requestPermission())}>Izinkan</Button>}
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={() => setOpen(true)}><Plus /> Tambah pengingat</Button>
      </div>

      {list.length === 0 ? (
        <div className="card-soft p-10 text-center text-sm text-muted-foreground">Belum ada pengingat.</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((r) => {
            const t = TYPES.find((x) => x.value === r.type) ?? TYPES[3];
            return (
              <div key={r.id} className={cn("card-soft flex items-center gap-4 p-4 transition", !r.enabled && "opacity-60")}>
                <span className={cn("icon-tile size-12", t.tile)}><t.icon className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="text-2xl font-extrabold tabular-nums leading-none">{r.time}</div>
                  <div className="mt-1 truncate text-sm font-semibold">{r.title}</div>
                  <div className="mt-1 flex gap-1">
                    {DAYS.map((d, i) => (
                      <span key={d} className={cn("rounded-md px-1 text-[10px] font-bold", r.days.includes(i) ? "bg-accent text-accent-foreground" : "text-muted-foreground/50")}>{d}</span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Switch checked={r.enabled} aria-label="Aktif"
                    onCheckedChange={(v) => start(async () => { apply({ id: r.id, enabled: v }); await toggleReminderAction(r.id, v); })} />
                  <button type="button" aria-label="Hapus" className="rounded-full p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => { if (confirm("Hapus pengingat ini?")) start(async () => { apply({ id: r.id, del: true }); await deleteReminderAction(r.id); }); }}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Pengingat baru</DialogTitle></DialogHeader>
          <ReminderForm onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReminderForm({ onDone }: { onDone: () => void }) {
  const [state, actionDispatch, actionPending] = useActionState(addReminderAction, null);
  const action = useNoResetSubmit(actionDispatch);
  const [type, setType] = useState("obat");
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const ref = useActionFeedback(state, onDone);
  return (
    <form ref={ref} onSubmit={action} className="space-y-4">
      <Field label="Jenis"><ChipGroup name="type" value={type} onChange={setType} options={TYPES.map((t) => ({ value: t.value, label: t.label }))} /></Field>
      <Field label="Judul" htmlFor="title" error={state?.errors?.title}>
        <Input id="title" name="title" placeholder={type === "obat" ? "mis. Amlodipin 5 mg" : type === "ukur" ? "Ukur tensi pagi" : "Jalan pagi 30 menit"} />
      </Field>
      <Field label="Jam" htmlFor="time" error={state?.errors?.time}><Input id="time" name="time" type="time" defaultValue="07:00" /></Field>
      <Field label="Hari" error={state?.errors?.days}>
        <div className="flex flex-wrap gap-1.5">
          {DAYS.map((d, i) => {
            const on = days.includes(i);
            return (
              <button key={d} type="button" data-active={on} className="chip h-10 w-11 justify-center px-0"
                onClick={() => setDays((prev) => (on ? prev.filter((x) => x !== i) : [...prev, i]))}>{d}</button>
            );
          })}
        </div>
        {days.map((d) => <input key={d} type="hidden" name="days" value={d} />)}
      </Field>
      <SubmitButton pending={actionPending} size="lg">Simpan pengingat</SubmitButton>
    </form>
  );
}
