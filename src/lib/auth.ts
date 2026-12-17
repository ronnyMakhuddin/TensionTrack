import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSql } from "./db";
import { SESSION_COOKIE, SESSION_DAYS, signSession, verifySession } from "./session";
import type { User } from "./types";

export async function createSession(user: { id: string; name: string }) {
  const token = await signSession({ sub: user.id, name: user.name });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/** Pengguna yang sedang login (atau null). Di-cache per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const sql = getSql();
  const rows = (await sql`
    SELECT id, email, name, birth_year, gender, health_history, medications,
           target_systolic, target_diastolic, step_goal, active_minutes_goal, nurse_phone, phone, role, nurse_id, status, created_at
    FROM tension_track.users WHERE id = ${session.sub}
  `) as User[];
  const user = rows[0];
  if (!user) return null;
  if (user.role !== "admin" && adminEmails().includes(user.email.toLowerCase())) {
    // Email di ADMIN_EMAILS otomatis disimpan sebagai admin
    await sql`UPDATE tension_track.users SET role = 'admin', status = 'aktif' WHERE id = ${user.id}`;
    user.role = "admin";
    user.status = "aktif";
  }
  const is_admin = user.role === "admin";
  return { ...user, is_admin, is_staff: is_admin || user.role === "ners" };
});

/** Pengguna yang sudah login, apa pun status pendaftarannya (untuk halaman /menunggu). */
export async function requireAccount(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Pasien yang belum disetujui (atau ditolak) tidak boleh memakai aplikasi. Admin & ners selalu lolos. */
export function isApproved(user: User) {
  return user.is_staff || user.status === "aktif";
}

/** Pengguna yang sudah login DAN sudah disetujui. Dipakai semua halaman & aksi aplikasi. */
export async function requireUser(): Promise<User> {
  const user = await requireAccount();
  if (!isApproved(user)) redirect("/menunggu");
  return user;
}

/** Email yang otomatis menjadi admin (env ADMIN_EMAILS, dipisah koma). */
export function adminEmails() {
  return (process.env.ADMIN_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

/** Admin atau Ners Counselor. */
export async function requireStaff(): Promise<User> {
  const user = await requireUser();
  if (!user.is_staff) redirect("/");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (!user.is_admin) redirect("/");
  return user;
}
