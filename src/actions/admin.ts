"use server";

import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { ROLE_LABEL, type Role } from "@/lib/types";

const ROLES: Role[] = ["admin", "ners", "pasien"];

export async function setRoleAction(userId: string, role: Role) {
  const admin = await requireAdmin();
  if (!ROLES.includes(role)) return { ok: false, message: "Peran tidak valid." };
  if (userId === admin.id && role !== "admin") {
    return { ok: false, message: "Anda tidak bisa mencabut peran admin diri sendiri." };
  }
  const sql = getSql();
  await sql`UPDATE tension_track.users SET role = ${role} WHERE id = ${userId}`;
  // Jika bukan ners lagi, lepaskan pasien yang ditugaskan kepadanya
  if (role !== "ners") await sql`UPDATE tension_track.users SET nurse_id = NULL WHERE nurse_id = ${userId}`;
  revalidatePath("/", "layout");
  return { ok: true, message: `Peran diubah menjadi ${ROLE_LABEL[role]}.` };
}

export async function assignNurseAction(patientId: string, nurseId: string | null) {
  await requireAdmin();
  const sql = getSql();
  if (nurseId) {
    const ok = await sql`SELECT 1 FROM tension_track.users WHERE id = ${nurseId} AND role = 'ners'`;
    if (!ok.length) return { ok: false, message: "Ners tidak ditemukan." };
  }
  await sql`UPDATE tension_track.users SET nurse_id = ${nurseId} WHERE id = ${patientId}`;
  revalidatePath("/", "layout");
  return { ok: true, message: nurseId ? "Ners Counselor ditugaskan." : "Penugasan ners dilepas." };
}

// Tanpa huruf/angka yang mirip (0/O, 1/l/I) agar mudah dibacakan lewat WA/telepon.
const TEMP_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";

/** Admin: buat kata sandi sementara untuk pengguna yang lupa kata sandi. */
export async function resetPasswordAction(userId: string) {
  const admin = await requireAdmin();
  if (userId === admin.id) return { ok: false, message: "Ganti kata sandi Anda sendiri lewat menu Profil." };
  const temp = Array.from({ length: 8 }, () => TEMP_CHARS[randomInt(TEMP_CHARS.length)]).join("");
  const sql = getSql();
  const rows = await sql`UPDATE tension_track.users SET password_hash = ${await bcrypt.hash(temp, 10)}
    WHERE id = ${userId} RETURNING id`;
  if (!rows.length) return { ok: false, message: "Pengguna tidak ditemukan." };
  return { ok: true, message: "Kata sandi sementara dibuat.", password: temp };
}
