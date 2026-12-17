"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/actions/auth";
import { Field, SubmitButton, useNoResetSubmit } from "@/components/form-bits";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const [state, actionDispatch, actionPending] = useActionState(loginAction, null);
  const action = useNoResetSubmit(actionDispatch);
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Selamat datang kembali</h1>
      <p className="mt-1 text-sm text-muted-foreground">Masuk untuk melanjutkan pemantauan tensi Anda.</p>
      <form onSubmit={action} className="mt-7 space-y-4">
        <Field label="Email" htmlFor="email" error={state?.errors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" placeholder="nama@email.com" required />
        </Field>
        <Field label="Kata sandi" htmlFor="password" error={state?.errors?.password}>
          <Input id="password" name="password" type="password" autoComplete="current-password" placeholder="••••••" required />
        </Field>
        {state?.message && !state.ok && <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{state.message}</p>}
        <SubmitButton pending={actionPending} size="lg">Masuk</SubmitButton>
      </form>
      <details className="group mt-4 rounded-2xl bg-secondary/60 px-4 py-3 text-sm">
        <summary className="cursor-pointer font-semibold text-primary">Lupa kata sandi?</summary>
        <p className="mt-2 text-muted-foreground">
          Hubungi Ners Counselor Anda atau admin program. Admin akan membuatkan kata sandi sementara;
          setelah berhasil masuk, segera ganti di menu Profil &rarr; Ganti kata sandi.
        </p>
      </details>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Belum punya akun? <Link href="/daftar" className="font-semibold text-primary">Daftar gratis</Link>
      </p>
    </>
  );
}
