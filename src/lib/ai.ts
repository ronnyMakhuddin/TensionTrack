const OPENROUTER_URL = `${process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1"}/chat/completions`;

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const DEFAULT_MODEL = "google/gemma-4-26b-a4b-it:free";
const DEFAULT_FALLBACKS = ["google/gemma-4-31b-it:free", "meta-llama/llama-3.3-70b-instruct:free", "openrouter/free"];
/** Batas tunggu jawaban pertama per model, dan total untuk semua model (ms). */
const PER_MODEL_TIMEOUT = 20_000;
const TOTAL_BUDGET = 50_000;

export function aiConfigured() {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

/** Urutan model yang dicoba: utama lalu cadangan (env OPENROUTER_MODEL / OPENROUTER_FALLBACK_MODELS). */
function modelList() {
  const model = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
  const fallbacks = (process.env.OPENROUTER_FALLBACK_MODELS || DEFAULT_FALLBACKS.join(","))
    .split(",")
    .map((s) => s.trim())
    .filter((m) => m && m !== model);
  return [model, ...fallbacks].slice(0, 4);
}

function buildBody(model: string, messages: ChatMessage[], maxTokens: number) {
  return JSON.stringify({
    model,
    messages,
    stream: true,
    temperature: 0.6,
    // Model gratis bisa "berpikir" dulu dan menghabiskan max_tokens sebelum
    // menulis jawaban -> jawaban kosong. Matikan reasoning dan beri ruang token.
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

type Attempt = {
  reader: ReadableStreamDefaultReader<Uint8Array>;
  buffer: string;
  first: string;
  done: boolean;
  /** true bila model berhenti di tengah (token habis / error) -> perlu estafet. */
  cut: boolean;
  model: string;
};

/** Ambil isi delta dari baris SSE yang lengkap. */
function parseLines(lines: string[]): { text: string; error?: string; finish?: string } {
  let text = "";
  let error: string | undefined;
  let finish: string | undefined;
  for (const line of lines) {
    const t = line.trim();
    if (!t.startsWith("data:")) continue; // komentar SSE ": OPENROUTER PROCESSING"
    const data = t.slice(5).trim();
    if (data === "[DONE]") continue;
    try {
      const json = JSON.parse(data);
      if (json.error) error = json.error.message ?? "unknown";
      const delta: string | undefined = json?.choices?.[0]?.delta?.content;
      if (delta) text += delta;
      const fr: string | undefined = json?.choices?.[0]?.finish_reason;
      if (fr) finish = fr;
    } catch {
      // baris belum lengkap
    }
  }
  return { text, error, finish };
}

/**
 * Coba satu model sampai token jawaban pertama keluar.
 * Mengembalikan null bila gagal, error, kosong, atau melewati batas waktu,
 * sehingga pemanggil bisa beralih ke model berikutnya.
 */
async function tryModel(model: string, messages: ChatMessage[], maxTokens: number, timeoutMs: number): Promise<Attempt | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const deadline = Date.now() + timeoutMs;
  try {
    const res = await fetch(OPENROUTER_URL, {
      method: "POST", headers: headers(), body: buildBody(model, messages, maxTokens), signal: ctrl.signal,
    });
    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => "");
      console.warn(`[ai] ${model} -> HTTP ${res.status}: ${text.slice(0, 160)}`);
      return null;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read(); // dibatalkan oleh ctrl.abort() saat timeout
      if (done) {
        const { text, finish } = parseLines(buffer.split("\n"));
        if (text) return { reader, buffer: "", first: text, done: true, cut: finish === "length", model };
        console.warn(`[ai] ${model} -> jawaban kosong`);
        return null;
      }
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      const { text, error } = parseLines(lines);
      if (text) {
        clearTimeout(timer); // sudah menjawab: jangan putus stream
        return { reader, buffer, first: text, done: false, cut: false, model };
      }
      if (error) {
        console.warn(`[ai] ${model} -> error: ${error}`);
        reader.cancel().catch(() => {});
        return null;
      }
      if (Date.now() > deadline) {
        reader.cancel().catch(() => {});
        return null;
      }
    }
  } catch (e) {
    console.warn(`[ai] ${model} -> ${e instanceof Error ? e.name + ": " + e.message : e}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const CONTINUE_PROMPT = "Jawaban Anda sebelumnya terpotong. Lanjutkan TEPAT dari kata terakhir, tanpa mengulang bagian yang sudah ada dan tanpa pembuka.";

/** Coba model satu per satu (mulai dari indeks `from`) sampai ada yang menjawab. */
async function firstAnswering(messages: ChatMessage[], maxTokens: number, from: number, started: number) {
  const models = modelList();
  for (let i = from; i < models.length; i++) {
    const remaining = TOTAL_BUDGET - (Date.now() - started);
    if (remaining < 3_000) return null;
    const a = await tryModel(models[i], messages, maxTokens, Math.min(PER_MODEL_TIMEOUT, remaining));
    if (a) return { attempt: a, index: i };
  }
  return null;
}

/**
 * Panggilan streaming: mengembalikan ReadableStream teks polos (delta konten).
 * - Bila satu model gratis tidak menjawab, otomatis beralih ke model berikutnya.
 * - Estafet: bila jawaban terpotong di tengah (token habis / error), model
 *   berikutnya melanjutkan dari kata terakhir.
 */
export async function streamChat(messages: ChatMessage[], onDone: (full: string) => Promise<void> | void, maxTokens = 1500) {
  if (!aiConfigured()) throw new Error("OPENROUTER_API_KEY belum di-set.");
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const EMPTY = "_Maaf, semua model AI gratis sedang sibuk atau tidak memberi jawaban. Silakan coba lagi sebentar lagi._";
  const started = Date.now();

  let current = await firstAnswering(messages, maxTokens, 0, started);
  let full = "";
  let pendingFirst = current?.attempt.first ?? "";
  let relays = 0;

  /** Jawaban terpotong: minta model berikutnya melanjutkan. */
  const relay = async () => {
    if (!current || relays >= 2 || !full.trim()) return false;
    relays++;
    const cont: ChatMessage[] = [...messages, { role: "assistant", content: full }, { role: "user", content: CONTINUE_PROMPT }];
    console.warn(`[ai] estafet dari ${current.attempt.model}`);
    const next = await firstAnswering(cont, maxTokens, current.index + 1, started);
    if (!next) return false;
    current = next;
    pendingFirst = next.attempt.first;
    return true;
  };

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (!current) {
        controller.enqueue(encoder.encode(EMPTY));
        await onDone("");
        controller.close();
        return;
      }
      if (pendingFirst) {
        const t = pendingFirst;
        pendingFirst = "";
        full += t;
        controller.enqueue(encoder.encode(t));
        return;
      }
      const a = current.attempt;
      while (!a.done) {
        let r: ReadableStreamReadResult<Uint8Array>;
        try {
          r = await a.reader.read();
        } catch {
          a.cut = true; // koneksi model putus di tengah
          break;
        }
        if (r.done) { a.done = true; break; }
        a.buffer += decoder.decode(r.value, { stream: true });
        const lines = a.buffer.split("\n");
        a.buffer = lines.pop() ?? "";
        const { text, error, finish } = parseLines(lines);
        if (finish === "length") a.cut = true;
        if (error) { a.cut = true; a.done = true; a.reader.cancel().catch(() => {}); }
        if (text) {
          full += text;
          controller.enqueue(encoder.encode(text));
          if (!a.done) return;
        }
      }
      if (a.buffer) {
        const { text, finish } = parseLines([a.buffer]);
        a.buffer = "";
        if (finish === "length") a.cut = true;
        if (text) { full += text; controller.enqueue(encoder.encode(text)); }
      }
      a.done = true;
      if (a.cut && (await relay())) {
        // sambungan dari model berikutnya: beri spasi bila perlu
        let t = pendingFirst;
        pendingFirst = "";
        if (!/\s$/.test(full) && !/^\s/.test(t)) t = " " + t;
        full += t;
        controller.enqueue(encoder.encode(t)); // pull harus selalu mengirim sesuatu
        return;
      }
      await onDone(full);
      controller.close();
    },
    cancel() {
      current?.attempt.reader.cancel().catch(() => {});
    },
  });
}
