import { getSql } from "./db";
import { classifyBp, type BpCategory } from "./bp";
import type { User } from "./types";

export type PatientRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  birth_year: number | null;
  gender: string | null;
  role: string;
  nurse_id: string | null;
  nurse_name: string | null;
  created_at: string;
  target_systolic: number;
  target_diastolic: number;
  last_s: number | null;
  last_d: number | null;
  last_at: string | null;
  avg_s7: number | null;
  avg_d7: number | null;
  n7: number;
  last_log_at: string | null;
  category: BpCategory | null;
  flags: { key: "krisis" | "tinggi" | "diatas_target" | "jarang_ukur" | "belum_ukur"; label: string; tone: "red" | "orange" | "amber" | "slate" }[];
  priority: number;
};

const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : null);

/** Admin: semua pengguna. Ners: hanya pasien yang ditugaskan kepadanya. */
export async function listPatients(viewer: User, search = ""): Promise<PatientRow[]> {
  const sql = getSql();
  const q = `%${search.trim().toLowerCase()}%`;
  const onlyNurse = viewer.is_admin ? null : viewer.id;
  const rows = await sql`
    SELECT u.id, u.name, u.email, u.phone, u.birth_year, u.gender, u.role, u.nurse_id, n.name AS nurse_name, u.created_at,
           u.target_systolic, u.target_diastolic,
           lb.systolic AS last_s, lb.diastolic AS last_d, lb.measured_at AS last_at,
           a7.s7 AS avg_s7, a7.d7 AS avg_d7, coalesce(a7.n7, 0) AS n7,
           greatest(lb.measured_at,
             (SELECT max(logged_at) FROM tension_track.food_logs f WHERE f.user_id = u.id),
             (SELECT max(logged_at) FROM tension_track.activity_logs a WHERE a.user_id = u.id),
             (SELECT max(taken_at) FROM tension_track.med_logs m WHERE m.user_id = u.id)) AS last_log_at
    FROM tension_track.users u
    LEFT JOIN tension_track.users n ON n.id = u.nurse_id
    LEFT JOIN LATERAL (
      SELECT systolic, diastolic, measured_at FROM tension_track.bp_readings
      WHERE user_id = u.id ORDER BY measured_at DESC LIMIT 1) lb ON true
    LEFT JOIN LATERAL (
      SELECT avg(systolic)::int AS s7, avg(diastolic)::int AS d7, count(*)::int AS n7 FROM tension_track.bp_readings
      WHERE user_id = u.id AND measured_at > now() - interval '7 days') a7 ON true
    WHERE (lower(u.name) LIKE ${q} OR lower(u.email) LIKE ${q} OR coalesce(u.phone, '') LIKE ${q})
      AND (${onlyNurse}::uuid IS NULL OR u.nurse_id = ${onlyNurse}::uuid)
      AND (u.status = 'aktif' OR u.role <> 'pasien')
    ORDER BY u.created_at DESC
    LIMIT 500`;

  return rows
    .map((r) => {
      const last_at = iso(r.last_at);
      const category = r.last_s != null ? classifyBp(r.last_s, r.last_d) : null;
      const flags: PatientRow["flags"] = [];
      let priority = 0;
      if (category?.key === "krisis") { flags.push({ key: "krisis", label: "Krisis", tone: "red" }); priority += 100; }
      else if (category?.key === "tahap2") { flags.push({ key: "tinggi", label: "Tensi tinggi", tone: "orange" }); priority += 50; }
      if (r.avg_s7 != null && (r.avg_s7 >= r.target_systolic || r.avg_d7 >= r.target_diastolic)) {
        flags.push({ key: "diatas_target", label: "Rata-rata di atas target", tone: "amber" }); priority += 20;
      }
      if (r.role !== "pasien") return { ...(r as PatientRow), created_at: iso(r.created_at)!, last_at, last_log_at: iso(r.last_log_at), category, flags, priority: -1 };
      if (!last_at) { flags.push({ key: "belum_ukur", label: "Belum pernah ukur", tone: "slate" }); priority += 5; }
      else if (Date.now() - new Date(last_at).getTime() > 3 * 86400000) { flags.push({ key: "jarang_ukur", label: "> 3 hari tidak ukur", tone: "slate" }); priority += 10; }
      return {
        ...(r as PatientRow),
        created_at: iso(r.created_at)!,
        last_at,
        last_log_at: iso(r.last_log_at),
        category,
        flags,
        priority,
      };
    })
    .sort((a, b) => b.priority - a.priority || (b.last_at ?? "").localeCompare(a.last_at ?? ""));
}

export async function getUserById(id: string) {
  const sql = getSql();
  const rows = await sql`SELECT id, email, name, birth_year, gender, health_history, medications,
      target_systolic, target_diastolic, step_goal, active_minutes_goal, nurse_phone, phone, role, nurse_id, status, created_at
    FROM tension_track.users WHERE id = ${id}`;
  const u = rows[0];
  if (!u) return null;
  return { ...u, created_at: iso(u.created_at)!, is_admin: u.role === "admin", is_staff: u.role !== "pasien" } as User;
}

export type PendingRow = { id: string; name: string; email: string; phone: string | null; status: string; created_at: string; reviewed_at: string | null; reviewer_name: string | null };

/** Pendaftar yang belum disetujui. Ners melihat yang menunggu saja; admin juga melihat yang ditolak. */
export async function listPending(viewer: User): Promise<PendingRow[]> {
  const rows = await getSql()`
    SELECT u.id, u.name, u.email, u.phone, u.status, u.created_at, u.reviewed_at, r.name AS reviewer_name
    FROM tension_track.users u
    LEFT JOIN tension_track.users r ON r.id = u.reviewed_by
    WHERE u.role = 'pasien' AND u.status <> 'aktif'
      AND (${viewer.is_admin}::boolean OR u.status = 'menunggu')
    ORDER BY u.status = 'menunggu' DESC, u.created_at DESC
    LIMIT 300`;
  return rows.map((r) => ({ ...(r as PendingRow), created_at: iso(r.created_at)!, reviewed_at: iso(r.reviewed_at) }));
}

export async function countPending(): Promise<number> {
  const rows = await getSql()`SELECT count(*)::int AS n FROM tension_track.users WHERE role = 'pasien' AND status = 'menunggu'`;
  return (rows[0] as { n: number }).n;
}

export type NurseOption = { id: string; name: string; phone: string | null };

export async function listNurses(): Promise<NurseOption[]> {
  const rows = await getSql()`SELECT id, name, phone FROM tension_track.users WHERE role = 'ners' ORDER BY name`;
  return rows as NurseOption[];
}

export function canViewPatient(viewer: User, patient: User) {
  return viewer.is_admin || patient.nurse_id === viewer.id;
}
