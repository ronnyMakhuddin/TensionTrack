"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { AI_SAFETY, completeChat } from "@/lib/ai";
import { buildHealthContext, getFoodLogs } from "@/lib/data";
import { getSql } from "@/lib/db";
import { dayKey } from "@/lib/format";

type AiResult = { ok: true; text: string } | { ok: false; error: string };

async function run(fn: () => Promise<string>): Promise<AiResult> {
  try {
    return { ok: true, text: await fn() };
  } catch (e) {
    console.error("AI error", e);
    const msg = e instanceof Error ? e.message : "Terjadi kesalahan.";
    if (msg.includes("OPENROUTER_API_KEY")) return { ok: false, error: "Fitur AI belum aktif: OPENROUTER_API_KEY belum diatur di server." };
    if (msg.includes("429")) return { ok: false, error: "Model AI gratis sedang ramai. Coba lagi sebentar lagi." };
    if (msg.includes("tidak mengembalikan")) return { ok: false, error: "Model AI gratis sedang lambat dan belum memberi jawaban. Coba tekan lagi sebentar lagi." };
    return { ok: false, error: "AI sedang tidak dapat dihubungi. Coba lagi nanti." };
  }
}

/** Insight harian singkat untuk beranda. */
export async function dailyInsightAction(): Promise<AiResult> {
  const user = await requireUser();
  return run(async () => {
    const ctx = await buildHealthContext(user);
    return completeChat(
      [
        { role: "system", content: AI_SAFETY },
        {
          role: "user",
          content: `Data saya:\n${ctx}\n\nBuat "Insight hari ini": 1 kalimat ringkasan kondisi saya, lalu tepat 3 poin aksi spesifik untuk hari ini (maks 18 kata per poin). Jika data masih sedikit, sarankan apa yang perlu dicatat. Tanpa judul.`,
        },
      ],
      500,
    );
  });
}

/** Analisis catatan makan (hari ini atau terakhir). */
export async function dietFeedbackAction(): Promise<AiResult> {
  const user = await requireUser();
  return run(async () => {
    const logs = await getFoodLogs(user.id, 20);
    if (!logs.length) return "Belum ada catatan makan. Catat dulu makanan Anda hari ini, lalu minta analisis lagi ya.";
    const text = logs.map((f) => `- ${dayKey(f.logged_at)} ${f.meal}: ${f.description} (perkiraan garam: ${f.salt_level})`).join("\n");
    return completeChat(
      [
        { role: "system", content: AI_SAFETY + "\nAnda kini berperan sebagai ahli gizi untuk hipertensi (diet DASH, natrium < 2.000 mg/hari)." },
        {
          role: "user",
          content: `Catatan makan saya:\n${text}\n\nBeri umpan balik: **Yang sudah baik**, **Perlu dikurangi** (sebut makanan tinggi natrium), dan **Tukar dengan** (3 alternatif menu Indonesia rendah garam). Singkat, positif, tanpa menghakimi.`,
        },
      ],
      900,
    );
  });
}

/** Skrip relaksasi terpandu berdasarkan tema. */
export async function relaxationScriptAction(theme: string): Promise<AiResult> {
  await requireUser();
  const t = theme.trim().slice(0, 80) || "pantai yang tenang";
  return run(() =>
    completeChat(
      [
        { role: "system", content: "Anda penulis skrip relaksasi terpandu berbahasa Indonesia yang lembut dan menenangkan." },
        {
          role: "user",
          content: `Tulis skrip relaksasi terpandu 150-200 kata bertema "${t}". Sertakan ajakan bernapas perlahan (tarik 4 hitungan, hembus 6 hitungan). Tulis sebagai paragraf biasa tanpa judul, tanpa markdown, tanpa emoji.`,
        },
      ],
      700,
    ),
  );
}

export async function clearChatAction() {
  const user = await requireUser();
  await getSql()`DELETE FROM tension_track.ai_messages WHERE user_id = ${user.id}`;
  revalidatePath("/coach");
}
