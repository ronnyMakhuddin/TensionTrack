"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { getSql } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";

const opt = <T extends z.ZodTypeAny>(s: T) => z.union([z.literal(""), s]).optional().transform((v) => (v === "" || v === undefined ? null : v));

const profileSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 huruf.").max(80),
  birth_year: opt(z.coerce.number().int().min(1900, "Tahun lahir tidak valid.").max(new Date().getFullYear(), "Tahun lahir tidak valid.")),
  gender: opt(z.enum(["Laki-laki", "Perempuan"])),
  health_history: z.string().max(1000).optional().default(""),
  medications: z.string().max(500).optional().default(""),
  target_systolic: z.coerce.number().int().min(100).max(180),
  target_diastolic: z.coerce.number().int().min(60).max(110),
  step_goal: z.coerce.number().int().min(1000).max(30000),
  active_minutes_goal: z.coerce.number().int().min(10).max(180),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .default("")
    .refine((v) => !v || /^\+?[0-9\s-]{8,20}$/.test(v), "Nomor WhatsApp tidak valid."),
  nurse_id: z.string().uuid().optional().or(z.literal("")).transform((v) => v || null),
  nurse_phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .default("")
    .refine((v) => !v || /^\+?[0-9\s-]{8,20}$/.test(v), "Nomor WhatsApp tidak valid."),
});

export async function updateProfileAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = profileSchema.safeParse(Object.fromEntries(form));
  if (!p.success) {
    const errs: Record<string, string> = {};
    for (const i of p.error.issues) errs[String(i.path[0])] ??= i.message;
    return { ok: false, errors: errs, message: Object.values(errs)[0] };
  }
  const v = p.data;
  if (v.nurse_id) {
    const ok = await getSql()`SELECT 1 FROM tension_track.users WHERE id = ${v.nurse_id} AND role = 'ners'`;
    if (!ok.length) return { ok: false, message: "Ners Counselor tidak ditemukan.", errors: { nurse_id: "Ners Counselor tidak ditemukan." } };
  }
  await getSql()`UPDATE tension_track.users SET
      name = ${v.name}, birth_year = ${v.birth_year}, gender = ${v.gender},
      health_history = ${v.health_history}, medications = ${v.medications},
      target_systolic = ${v.target_systolic}, target_diastolic = ${v.target_diastolic},
      step_goal = ${v.step_goal}, active_minutes_goal = ${v.active_minutes_goal},
      nurse_phone = ${v.nurse_phone.replace(/[\s-]/g, "")},
      phone = ${v.phone.replace(/[\s-]/g, "")},
      nurse_id = ${user.role === "pasien" ? v.nurse_id : user.nurse_id}
    WHERE id = ${user.id}`;
  revalidatePath("/", "layout");
  return { ok: true, message: "Profil tersimpan." };
}

export async function changePasswordAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 6) return { ok: false, message: "Kata sandi baru minimal 6 karakter." };
  const sql = getSql();
  const rows = await sql`SELECT password_hash FROM tension_track.users WHERE id = ${user.id}`;
  if (!(await bcrypt.compare(current, rows[0].password_hash as string))) return { ok: false, message: "Kata sandi lama salah." };
  await sql`UPDATE tension_track.users SET password_hash = ${await bcrypt.hash(next, 10)} WHERE id = ${user.id}`;
  return { ok: true, message: "Kata sandi diganti." };
}

const reminderSchema = z.object({
  title: z.string().trim().min(2, "Judul minimal 2 huruf.").max(80),
  type: z.enum(["obat", "ukur", "aktivitas", "lainnya"]),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam tidak valid."),
});

export async function addReminderAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = reminderSchema.safeParse(Object.fromEntries(form));
  const days = form.getAll("days").map(Number).filter((d) => d >= 0 && d <= 6);
  if (!p.success) {
    const errs: Record<string, string> = {};
    for (const i of p.error.issues) errs[String(i.path[0])] ??= i.message;
    return { ok: false, errors: errs, message: Object.values(errs)[0] };
  }
  if (!days.length) return { ok: false, message: "Pilih minimal satu hari.", errors: { days: "Pilih minimal satu hari." } };
  await getSql()`INSERT INTO tension_track.reminders (user_id, title, type, time, days)
    VALUES (${user.id}, ${p.data.title}, ${p.data.type}, ${p.data.time}, ${days})`;
  revalidatePath("/", "layout");
  return { ok: true, message: "Pengingat ditambahkan." };
}

export async function toggleReminderAction(id: string, enabled: boolean) {
  const user = await requireUser();
  await getSql()`UPDATE tension_track.reminders SET enabled = ${enabled} WHERE id = ${id} AND user_id = ${user.id}`;
  revalidatePath("/", "layout");
}

export async function deleteReminderAction(id: string) {
  const user = await requireUser();
  await getSql()`DELETE FROM tension_track.reminders WHERE id = ${id} AND user_id = ${user.id}`;
  revalidatePath("/", "layout");
}
