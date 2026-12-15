const OPENROUTER_URL = `${process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1"}/chat/completions`;

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const DEFAULT_MODEL = "google/gemma-4-26b-a4b-it:free";
const DEFAULT_FALLBACKS = ["google/gemma-4-31b-it:free", "openrouter/free"];
/** Batas tunggu jawaban pertama dari model (ms). */
const FIRST_TOKEN_TIMEOUT = 40_000;

export function aiConfigured() {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

function buildBody(messages: ChatMessage[], stream: boolean, maxTokens: number) {
  // Default: Gemma 4 (gratis, cepat, non-reasoning) dengan cadangan model gratis lain.
  // Bisa diganti via env OPENROUTER_MODEL / OPENROUTER_FALLBACK_MODELS.
  const model = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
  const fallbacks = (process.env.OPENROUTER_FALLBACK_MODELS || DEFAULT_FALLBACKS.join(","))
    .split(",")
    .map((s) => s.trim())
    .filter((m) => m && m !== model)
    .slice(0, 2); // OpenRouter menerima maksimal 3 model dalam "models"
  return JSON.stringify({
    model,
    ...(fallbacks.length ? { models: [model, ...fallbacks] } : {}),
    messages,
    stream,
    temperature: 0.6,
    // Model gratis (mis. Gemma 4) bisa "berpikir" dulu dan menghabiskan max_tokens
    // sebelum menulis jawaban -> jawaban kosong. Matikan reasoning dan beri ruang token.
    max_tokens: Math.max(maxTokens, 2000),
    reasoning: { enabled: false, exclude: true },
  });
}

function headers() {
  return {
    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
    "Content-Type": "application/json",
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://tension-track.vercel.app",
    "X-Title": "TensionTrack",
  };
}

export const AI_SAFETY = `Anda adalah "Coach Tensi", asisten kesehatan di aplikasi TensionTrack yang membantu pasien hipertensi di Indonesia.
Aturan:
- Jawab dalam Bahasa Indonesia yang hangat, jelas, dan ringkas. Gunakan poin-poin dan **tebal** seperlunya (Markdown).
- Beri saran gaya hidup praktis (diet DASH/rendah garam ala menu Indonesia, aktivitas, tidur, stres, kepatuhan obat).
- Jangan mendiagnosis, jangan mengubah/menghentikan dosis obat; arahkan ke dokter/perawat untuk keputusan medis.
- Jika ada tanda bahaya (tensi > 180/120, nyeri dada, sesak, lemah separuh badan, bicara pelo, pandangan kabur mendadak), minta pengguna segera ke IGD atau hubungi 119.`;

/**
 * Panggilan "non-streaming" untuk insight, analisis makan, dll.
 * Memakai jalur streaming yang sama dengan Coach (lebih andal pada model gratis:
 * ada batas waktu token pertama) lalu mengumpulkan seluruh teksnya.
 */
export async function completeChat(messages: ChatMessage[], maxTokens = 1200): Promise<string> {
  let full = "";
  const stream = await streamChat(messages, (t) => { full = t; }, maxTokens);
  const reader = stream.getReader();
  while (!(await reader.read()).done) { /* kumpulkan sampai selesai */ }
  if (!full.trim()) throw new Error("Model tidak mengembalikan jawaban.");
  return full.trim();
}

/** Panggilan streaming: mengembalikan ReadableStream teks polos (delta konten). */
export async function streamChat(messages: ChatMessage[], onDone: (full: string) => Promise<void> | void, maxTokens = 1500) {
  if (!aiConfigured()) throw new Error("OPENROUTER_API_KEY belum di-set.");
  // Batas waktu hanya untuk menunggu header respons; dibersihkan setelahnya
  // agar stream jawaban tidak ikut terputus.
  const ctrl = new AbortController();
  const headerTimer = setTimeout(() => ctrl.abort(), 20_000);
  let res: Response;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: "POST", headers: headers(), body: buildBody(messages, true, maxTokens),
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(headerTimer);
  }
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenRouter ${res.status}: ${text.slice(0, 200)}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  let full = "";
  const started = Date.now();
  const EMPTY = "_Maaf, model AI gratis sedang lambat atau tidak memberi jawaban. Silakan coba kirim ulang sebentar lagi._";

  const finish = async (controller: ReadableStreamDefaultController<Uint8Array>) => {
    if (!full.trim()) controller.enqueue(encoder.encode(EMPTY));
    await onDone(full);
    controller.close();
  };

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (true) {
        let result: ReadableStreamReadResult<Uint8Array>;
        if (!full) {
          // belum ada token: batasi waktu tunggu
          const remaining = FIRST_TOKEN_TIMEOUT - (Date.now() - started);
          const timeout = new Promise<"timeout">((r) => setTimeout(() => r("timeout"), Math.max(0, remaining)));
          const r = await Promise.race([reader.read(), timeout]);
          if (r === "timeout") {
            reader.cancel().catch(() => {});
            await finish(controller);
            return;
          }
          result = r;
        } else {
          result = await reader.read();
        }
        const { done, value } = result;
        if (done) {
          await finish(controller);
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        let emitted = false;
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue; // komentar SSE ": OPENROUTER PROCESSING"
          const data = trimmed.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const json = JSON.parse(data);
            if (json.error) {
              const msg = `\n\n_Maaf, terjadi gangguan pada model AI: ${json.error.message ?? "unknown"}_`;
              full += msg;
              controller.enqueue(encoder.encode(msg));
              emitted = true;
              continue;
            }
            const delta: string | undefined = json?.choices?.[0]?.delta?.content;
            if (delta) {
              full += delta;
              controller.enqueue(encoder.encode(delta));
              emitted = true;
            }
          } catch {
            // abaikan baris yang belum lengkap
          }
        }
        if (emitted) return;
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
}
