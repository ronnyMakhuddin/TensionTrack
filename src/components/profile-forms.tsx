"use client";

import { useActionState, useState } from "react";
import { LogOut } from "lucide-react";
import { changePasswordAction, updateProfileAction } from "@/actions/settings";
import { logoutAction } from "@/actions/auth";
import { ChipGroup, Field, SubmitButton, useNoResetSubmit, useActionFeedback } from "@/components/form-bits";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { User } from "@/lib/types";

export function ProfileForms({ user, nurses }: { user: User; nurses: { id: string; name: string; phone: string | null }[] }) {
  const [nurseId, setNurseId] = useState(user.nurse_id ?? "");
  const chosen = nurses.find((n) => n.id === nurseId);
  const [state, actionDispatch, actionPending] = useActionState(updateProfileAction, null);
  const action = useNoResetSubmit(actionDispatch);
  const [gender, setGender] = useState(user.gender ?? "");
  useActionFeedback(state);
  const [pwState, pwActionDispatch, pwActionPending] = useActionState(changePasswordAction, null);
  const pwAction = useNoResetSubmit(pwActionDispatch);
  const pwRef = useActionFeedback(pwState);
  const e = state?.errors ?? {};

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <form onSubmit={action} className="space-y-4">
        <section className="card-soft space-y-4 p-5">
          <div className="font-semibold">Data diri</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama" htmlFor="name" error={e.name}><Input id="name" name="name" defaultValue={user.name} /></Field>
            <Field label="Tahun lahir" htmlFor="birth_year" error={e.birth_year}><Input id="birth_year" name="birth_year" inputMode="numeric" defaultValue={user.birth_year ?? ""} placeholder="1965" /></Field>
          </div>
          <Field label="Nomor WhatsApp Anda" htmlFor="phone" hint="Agar perawat dapat menghubungi Anda bila perlu." error={e.phone}>
            <Input id="phone" name="phone" inputMode="tel" defaultValue={user.phone ?? ""} placeholder="0812xxxxxxx" />
          </Field>
          <Field label="Jenis kelamin" error={e.gender}>
            <ChipGroup name="gender" value={gender} onChange={setGender} options={[{ value: "Laki-laki", label: "Laki-laki" }, { value: "Perempuan", label: "Perempuan" }]} />
          </Field>
          <Field label="Riwayat kesehatan" htmlFor="health_history" hint="mis. hipertensi sejak 2019, diabetes, kolesterol, riwayat keluarga" error={e.health_history}>
            <Textarea id="health_history" name="health_history" rows={3} defaultValue={user.health_history ?? ""} maxLength={1000} />
          </Field>
          <Field label="Obat rutin" htmlFor="medications" hint="Pisahkan dengan koma. mis. Amlodipin 5 mg, Candesartan 8 mg" error={e.medications}>
            <Input id="medications" name="medications" defaultValue={user.medications ?? ""} maxLength={500} />
          </Field>
        </section>

        <section className="card-soft space-y-4 p-5">
          <div className="font-semibold">Target harian</div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Target sistolik" htmlFor="target_systolic" error={e.target_systolic}><Input id="target_systolic" name="target_systolic" inputMode="numeric" defaultValue={user.target_systolic} /></Field>
            <Field label="Target diastolik" htmlFor="target_diastolic" error={e.target_diastolic}><Input id="target_diastolic" name="target_diastolic" inputMode="numeric" defaultValue={user.target_diastolic} /></Field>
            <Field label="Langkah / hari" htmlFor="step_goal" error={e.step_goal}><Input id="step_goal" name="step_goal" inputMode="numeric" defaultValue={user.step_goal} /></Field>
            <Field label="Menit aktif / hari" htmlFor="active_minutes_goal" error={e.active_minutes_goal}><Input id="active_minutes_goal" name="active_minutes_goal" inputMode="numeric" defaultValue={user.active_minutes_goal} /></Field>
          </div>
          <p className="text-xs text-muted-foreground">Target tensi umum: &lt; 130/80 mmHg. Ikuti target dari dokter Anda bila berbeda.</p>
        </section>

        <section id="perawat" className="card-soft space-y-4 p-5">
          <div className="font-semibold">Ners Counselor pendamping</div>
          {user.role === "pasien" && nurses.length > 0 && (
            <Field label="Pilih Ners Counselor" htmlFor="nurse_id" hint="Ners yang dipilih dapat memantau catatan kesehatan Anda." error={e.nurse_id}>
              <select id="nurse_id" name="nurse_id" value={nurseId} onChange={(ev) => setNurseId(ev.target.value)}
                className="h-12 w-full rounded-2xl border border-input bg-secondary/60 px-4 text-sm outline-none focus:border-primary">
                <option value="">— tidak memilih —</option>
                {nurses.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </Field>
          )}
          {chosen ? (
            <p className="rounded-2xl bg-accent p-3 text-sm text-accent-foreground">
              Didampingi <b>{chosen.name}</b>{chosen.phone ? ` · WA ${chosen.phone}` : ""}. Laporan akan dikirim ke nomor ini.
            </p>
          ) : (
            <Field label="Nomor WhatsApp perawat (manual)" htmlFor="nurse_phone" hint="Untuk mengirim laporan langsung dari menu Laporan." error={e.nurse_phone}>
              <Input id="nurse_phone" name="nurse_phone" inputMode="tel" defaultValue={user.nurse_phone ?? ""} placeholder="0812xxxxxxx" />
            </Field>
          )}
          {chosen && <input type="hidden" name="nurse_phone" value={user.nurse_phone ?? ""} />}
        </section>

        <SubmitButton pending={actionPending} size="lg" className="lg:w-auto lg:px-10">Simpan profil</SubmitButton>
      </form>

      <div className="space-y-4">
        <section className="card-soft p-5">
          <div className="font-semibold">Akun</div>
          <div className="mt-1 text-sm text-muted-foreground">{user.email}</div>
          <form ref={pwRef} onSubmit={pwAction} className="mt-4 space-y-3">
            <Field label="Kata sandi lama" htmlFor="current"><Input id="current" name="current" type="password" autoComplete="current-password" /></Field>
            <Field label="Kata sandi baru" htmlFor="next"><Input id="next" name="next" type="password" autoComplete="new-password" minLength={6} /></Field>
            <SubmitButton pending={pwActionPending} variant="secondary">Ganti kata sandi</SubmitButton>
          </form>
        </section>
        <form action={logoutAction}>
          <Button type="submit" variant="outline" className="w-full text-destructive"><LogOut /> Keluar</Button>
        </form>
        <p className="px-2 text-xs leading-relaxed text-muted-foreground">
          TensionTrack adalah alat bantu pemantauan mandiri, bukan pengganti diagnosis atau pengobatan dari tenaga kesehatan.
        </p>
      </div>
    </div>
  );
}
