export type User = {
  id: string;
  email: string;
  name: string;
  birth_year: number | null;
  gender: string | null;
  health_history: string | null;
  medications: string | null;
  target_systolic: number;
  target_diastolic: number;
  step_goal: number;
  active_minutes_goal: number;
  nurse_phone: string | null;
  phone: string | null;
  role: string;
  nurse_id: string | null;
  /** 'menunggu' | 'aktif' | 'ditolak' — pasien baru perlu disetujui admin/ners */
  status: string;
  /** admin aplikasi */
  is_admin: boolean;
  /** admin atau ners (boleh membuka Panel Perawat) */
  is_staff: boolean;
  created_at: string;
};

export type BpReading = {
  id: string;
  systolic: number;
  diastolic: number;
  pulse: number | null;
  arm: string | null;
  position: string | null;
  note: string | null;
  measured_at: string;
};

export type FoodLog = { id: string; meal: string; description: string; salt_level: string; logged_at: string };
export type ActivityLog = { id: string; kind: string; minutes: number; steps: number; intensity: string; logged_at: string };
export type SleepLog = { id: string; hours: number; quality: number; logged_at: string };
export type MoodLog = { id: string; stress: number; symptoms: string[] | null; note: string | null; logged_at: string };
export type MedLog = { id: string; reminder_id: string | null; title: string; taken_at: string };
export type LabResult = { id: string; test: string; value: number; note: string | null; measured_at: string };
export type Reminder = { id: string; title: string; type: string; time: string; days: number[]; enabled: boolean; created_at?: string };
export type AiMessage = { id: string; role: "user" | "assistant"; content: string; created_at: string };

export type ActionResult = { ok: boolean; message?: string; errors?: Record<string, string> };

export type Role = "admin" | "ners" | "pasien";
export const ROLE_LABEL: Record<string, string> = { admin: "Admin", ners: "Ners Counselor", pasien: "Pasien" };

export type AccountStatus = "menunggu" | "aktif" | "ditolak";
