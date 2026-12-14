import { neon } from "@neondatabase/serverless";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Row = Record<string, any>;
export type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Row[]>;

let cached: Sql | null = null;

function hostOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/**
 * Koneksi database. Produksi: Neon serverless (HTTP).
 * Development: bila DATABASE_URL menunjuk ke localhost, dipakai driver `pg` biasa.
 * Semua tabel aplikasi berada di schema `tension_track`.
 */
export function getSql(): Sql {
  if (cached) return cached;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL belum di-set di environment.");
  const host = hostOf(url);
  if (host === "localhost" || host === "127.0.0.1") {
    cached = localPg(url);
  } else {
    const neonSql = neon(url);
    cached = (strings, ...values) => neonSql(strings, ...values) as Promise<Row[]>;
  }
  return cached;
}

function localPg(url: string): Sql {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Pool } = require("pg") as typeof import("pg");
  const pool = new Pool({ connectionString: url, max: 5 });
  return async (strings, ...values) => {
    const text = strings.reduce((acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ""), "");
    const res = await pool.query(text, values as unknown[]);
    return res.rows;
  };
}
