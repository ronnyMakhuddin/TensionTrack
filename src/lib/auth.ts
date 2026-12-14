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
           target_systolic, target_diastolic, step_goal, active_minutes_goal, nurse_phone, created_at
    FROM tension_track.users WHERE id = ${session.sub}
  `) as User[];
  return rows[0] ?? null;
});

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
