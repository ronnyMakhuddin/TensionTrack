const OPENROUTER_URL = `${process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1"}/chat/completions`;

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export function aiConfigured() {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

function buildBody(messages: ChatMessage[], stream: boolean, maxTokens: number) {
  // Default: router model gratis OpenRouter. Bisa diganti via env, mis. "meta-llama/llama-3.3-70b-instruct:free".
  const model = process.env.OPENROUTER_MODEL || "openrouter/free";
  const fallbacks = (process.env.OPENROUTER_FALLBACK_MODELS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return JSON.stringify({
    model,
    ...(fallbacks.length ? { models: [model, ...fallbacks] } : {}),
    messages,
    stream,
    temperature: 0.6,
    max_tokens: maxTokens,
    reasoning: { exclude: true },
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

/** Panggilan non-streaming. Mengembalikan teks jawaban. */
export async function completeChat(messages: ChatMessage[], maxTokens = 1200): Promise<string> {
  if (!aiConfigured()) throw new Error("OPENROUTER_API_KEY belum di-set.");
  const res = await fetch(OPENROUTER_URL, { method: "POST", headers: headers(), body: buildBody(messages, false, maxTokens) });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenRouter ${res.status}: ${text.slice(0, 200)}`);
  }
  const json = await res.json();
  const content: string | undefined = json?.choices?.[0]?.message?.content;
  if (!content) throw new Error("Model tidak mengembalikan jawaban. Coba lagi.");
  return content.trim();
}

/** Panggilan streaming: mengembalikan ReadableStream teks polos (delta konten). */
export async function streamChat(messages: ChatMessage[], onDone: (full: string) => Promise<void> | void, maxTokens = 1500) {
  if (!aiConfigured()) throw new Error("OPENROUTER_API_KEY belum di-set.");
  const res = await fetch(OPENROUTER_URL, { method: "POST", headers: headers(), body: buildBody(messages, true, maxTokens) });
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenRouter ${res.status}: ${text.slice(0, 200)}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  let full = "";

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          await onDone(full);
          controller.close();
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
