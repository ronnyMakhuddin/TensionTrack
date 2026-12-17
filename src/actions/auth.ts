"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 huruf."),
  email: z.string().trim().toLowerCase().email("Email tidak valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{8,20}$/, "Nomor WhatsApp tidak valid."),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of err.issues) out[String(issue.path[0])] ??= issue.message;
  return out;
}

export async function registerAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const { name, email, password, phone } = parsed.data;
  const sql = getSql();
  const exists = await sql`SELECT 1 FROM tension_track.users WHERE email = ${email}`;
  if (exists.length) return { ok: false, errors: { email: "Email sudah terdaftar. Silakan masuk." } };
  const hash = await bcrypt.hash(password, 10);
  // Pasien baru berstatus 'menunggu' sampai disetujui admin/ners (link daftar bisa tersebar ke orang lain).
  const rows = await sql`INSERT INTO tension_track.users (email, password_hash, name, phone, status)
    VALUES (${email}, ${hash}, ${name}, ${phone.replace(/[\s-]/g, "")}, 'menunggu') RETURNING id, name`;
  const user = rows[0] as { id: string; name: string };
  // Pengingat awal yang berguna
  await sql`INSERT INTO tension_track.reminders (user_id, title, type, time) VALUES
    (${user.id}, 'Ukur tekanan darah pagi', 'ukur', '07:00'),
    (${user.id}, 'Ukur tekanan darah malam', 'ukur', '20:00')`;
  await createSession(user);
  redirect("/menunggu");
}

export async function loginAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const { email, password } = parsed.data;
  const sql = getSql();
  const rows = await sql`SELECT id, name, password_hash FROM tension_track.users WHERE email = ${email}`;
  const user = rows[0] as { id: string; name: string; password_hash: string } | undefined;
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return { ok: false, message: "Email atau kata sandi salah." };
  }
  await createSession(user);
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
