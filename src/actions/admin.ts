"use server";

import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireStaff } from "@/lib/auth";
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
  // Ners/admin otomatis dianggap disetujui
  await sql`UPDATE tension_track.users SET role = ${role}, status = CASE WHEN ${role} = 'pasien' THEN status ELSE 'aktif' END WHERE id = ${userId}`;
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

/**
 * Setujui pendaftar. Ners yang menyetujui otomatis menjadi ners pendampingnya;
 * admin boleh memilih ners (atau membiarkannya kosong).
 */
export async function approveUserAction(userId: string, nurseId: string | null) {
  const viewer = await requireStaff();
  const sql = getSql();
  const nurse = viewer.is_admin ? nurseId || null : viewer.id;
  if (nurse && viewer.is_admin) {
    const ok = await sql`SELECT 1 FROM tension_track.users WHERE id = ${nurse} AND role = 'ners'`;
    if (!ok.length) return { ok: false, message: "Ners tidak ditemukan." };
  }
  // Ners hanya boleh memproses yang masih menunggu; admin juga boleh memulihkan yang ditolak.
  const rows = await sql`UPDATE tension_track.users
    SET status = 'aktif', nurse_id = ${nurse}, reviewed_by = ${viewer.id}, reviewed_at = now()
    WHERE id = ${userId} AND role = 'pasien'
      AND (status = 'menunggu' OR (${viewer.is_admin}::boolean AND status = 'ditolak'))
    RETURNING name`;
  if (!rows.length) return { ok: false, message: "Pendaftar tidak ditemukan atau sudah diproses." };
  revalidatePath("/", "layout");
  return { ok: true, message: `${rows[0].name} disetujui.` };
}

export async function rejectUserAction(userId: string) {
  const viewer = await requireStaff();
  const rows = await getSql()`UPDATE tension_track.users
    SET status = 'ditolak', nurse_id = NULL, reviewed_by = ${viewer.id}, reviewed_at = now()
    WHERE id = ${userId} AND role = 'pasien' AND status = 'menunggu'
    RETURNING name`;
  if (!rows.length) return { ok: false, message: "Pendaftar tidak ditemukan atau sudah diproses." };
  revalidatePath("/", "layout");
  return { ok: true, message: `Pendaftaran ${rows[0].name} ditolak.` };
}

/** Admin: setujui pendaftar sebagai Ners Counselor (bukan pasien). */
export async function approveAsNurseAction(userId: string) {
  const admin = await requireAdmin();
  const rows = await getSql()`UPDATE tension_track.users
    SET status = 'aktif', role = 'ners', nurse_id = NULL, reviewed_by = ${admin.id}, reviewed_at = now()
    WHERE id = ${userId} AND role = 'pasien' AND status IN ('menunggu', 'ditolak')
    RETURNING name`;
  if (!rows.length) return { ok: false, message: "Pendaftar tidak ditemukan atau sudah diproses." };
  revalidatePath("/", "layout");
  return { ok: true, message: `${rows[0].name} disetujui sebagai Ners Counselor.` };
}
