-- TensionTrack schema (Neon Postgres). Semua tabel berada di schema `tension_track`
-- agar aman bila database dipakai bersama aplikasi lain.
CREATE SCHEMA IF NOT EXISTS tension_track;

CREATE TABLE IF NOT EXISTS tension_track.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  name text NOT NULL,
  birth_year int,
  gender text,
  health_history text DEFAULT '',
  medications text DEFAULT '',
  target_systolic int NOT NULL DEFAULT 130,
  target_diastolic int NOT NULL DEFAULT 80,
  step_goal int NOT NULL DEFAULT 6000,
  active_minutes_goal int NOT NULL DEFAULT 30,
  nurse_phone text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tension_track.bp_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES tension_track.users(id) ON DELETE CASCADE,
  systolic int NOT NULL,
  diastolic int NOT NULL,
  pulse int,
  arm text,
  position text,
  note text,
  measured_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bp_user_time ON tension_track.bp_readings(user_id, measured_at DESC);

CREATE TABLE IF NOT EXISTS tension_track.food_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES tension_track.users(id) ON DELETE CASCADE,
  meal text NOT NULL,
  description text NOT NULL,
  salt_level text NOT NULL DEFAULT 'sedang',
  logged_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS food_user_time ON tension_track.food_logs(user_id, logged_at DESC);

CREATE TABLE IF NOT EXISTS tension_track.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES tension_track.users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  minutes int NOT NULL DEFAULT 0,
  steps int NOT NULL DEFAULT 0,
  intensity text NOT NULL DEFAULT 'sedang',
  logged_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS act_user_time ON tension_track.activity_logs(user_id, logged_at DESC);

CREATE TABLE IF NOT EXISTS tension_track.sleep_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES tension_track.users(id) ON DELETE CASCADE,
  hours numeric(4,1) NOT NULL,
  quality int NOT NULL DEFAULT 3,
  logged_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sleep_user_time ON tension_track.sleep_logs(user_id, logged_at DESC);

CREATE TABLE IF NOT EXISTS tension_track.mood_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES tension_track.users(id) ON DELETE CASCADE,
  stress int NOT NULL,
  note text,
  logged_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mood_user_time ON tension_track.mood_logs(user_id, logged_at DESC);

CREATE TABLE IF NOT EXISTS tension_track.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES tension_track.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  type text NOT NULL DEFAULT 'obat',
  time text NOT NULL,
  days int[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}',
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tension_track.med_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES tension_track.users(id) ON DELETE CASCADE,
  reminder_id uuid REFERENCES tension_track.reminders(id) ON DELETE SET NULL,
  title text NOT NULL,
  taken_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS med_user_time ON tension_track.med_logs(user_id, taken_at DESC);

CREATE TABLE IF NOT EXISTS tension_track.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES tension_track.users(id) ON DELETE CASCADE,
  role text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_user_time ON tension_track.ai_messages(user_id, created_at);

-- v2.1: peran admin (Ners Counselor) & nomor WA pasien
ALTER TABLE tension_track.users ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'pasien';
ALTER TABLE tension_track.users ADD COLUMN IF NOT EXISTS phone text DEFAULT '';

-- v2.1: peran 'admin' | 'ners' | 'pasien'; pasien dapat dihubungkan ke satu Ners Counselor
ALTER TABLE tension_track.users ADD COLUMN IF NOT EXISTS nurse_id uuid REFERENCES tension_track.users(id) ON DELETE SET NULL;

-- v2.2: hasil lab (kolesterol, gula darah, asam urat). Satu baris per pemeriksaan.
CREATE TABLE IF NOT EXISTS tension_track.lab_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES tension_track.users(id) ON DELETE CASCADE,
  test text NOT NULL,
  value numeric(6,1) NOT NULL,
  note text,
  measured_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lab_user_time ON tension_track.lab_results(user_id, measured_at DESC);

-- v2.3: tingkat stres dihitung dari ceklis gejala (4 domain). Simpan kunci gejala yang dicentang.
ALTER TABLE tension_track.mood_logs ADD COLUMN IF NOT EXISTS symptoms text[];

-- v2.4: pendaftaran pasien perlu persetujuan admin/ners. 'menunggu' | 'aktif' | 'ditolak'.
-- Akun yang sudah ada otomatis 'aktif' (DEFAULT mengisi baris lama).
ALTER TABLE tension_track.users ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'aktif';
ALTER TABLE tension_track.users ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES tension_track.users(id) ON DELETE SET NULL;
ALTER TABLE tension_track.users ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
