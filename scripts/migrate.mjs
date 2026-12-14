// Jalankan: DATABASE_URL=... npm run db:migrate
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) {
  console.error("DATABASE_URL belum di-set.");
  process.exit(1);
}
const sql = neon(url);
const text = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
const statements = text
  .split(/;\s*$/m)
  .map((s) => s.replace(/^--.*$/gm, "").trim())
  .filter(Boolean);
for (const stmt of statements) {
  await sql.query(stmt);
}
console.log(`Migrasi selesai (${statements.length} perintah).`);
