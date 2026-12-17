"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction } from "@/actions/auth";
import { Field, SubmitButton, useNoResetSubmit } from "@/components/form-bits";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const [state, actionDispatch, actionPending] = useActionState(registerAction, null);
  const action = useNoResetSubmit(actionDispatch);
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Buat akun baru</h1>
      <p className="mt-1 text-sm text-muted-foreground">Gratis. Data Anda tersimpan aman dan hanya bisa dilihat oleh Anda, Ners Counselor pendamping, dan admin program.</p>
      <form onSubmit={action} className="mt-7 space-y-4">
        <Field label="Nama panggilan" htmlFor="name" error={state?.errors?.name}>
          <Input id="name" name="name" autoComplete="name" placeholder="mis. Pak Budi" required />
        </Field>
        <Field label="Email" htmlFor="email" error={state?.errors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" placeholder="nama@email.com" required />
        </Field>
        <Field label="Nomor WhatsApp" htmlFor="phone" hint="Agar Ners Counselor bisa memastikan identitas Anda sebelum menyetujui." error={state?.errors?.phone}>
          <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="mis. 0812 3456 7890" required />
        </Field>
        <Field label="Kata sandi" htmlFor="password" hint="Minimal 6 karakter." error={state?.errors?.password}>
          <Input id="password" name="password" type="password" autoComplete="new-password" placeholder="••••••" required minLength={6} />
        </Field>
        {state?.message && !state.ok && <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{state.message}</p>}
        <p className="rounded-2xl bg-secondary/60 px-4 py-3 text-xs text-muted-foreground">Setelah mendaftar, akun Anda perlu disetujui oleh Ners Counselor atau admin program sebelum bisa dipakai.</p>
        <SubmitButton pending={actionPending} size="lg">Daftar</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Sudah punya akun? <Link href="/login" className="font-semibold text-primary">Masuk</Link>
      </p>
      <p className="mt-6 text-center text-xs text-muted-foreground">TensionTrack membantu pemantauan, bukan pengganti nasihat dokter.</p>
    </>
  );
}
