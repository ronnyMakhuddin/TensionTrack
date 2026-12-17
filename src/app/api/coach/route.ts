import { getCurrentUser, isApproved } from "@/lib/auth";
import { AI_SAFETY, aiConfigured, streamChat, type ChatMessage } from "@/lib/ai";
import { buildHealthContext } from "@/lib/data";
import { getSql } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Tidak terautentikasi", { status: 401 });
  if (!isApproved(user)) return new Response("Akun Anda masih menunggu persetujuan.", { status: 403 });
  if (!aiConfigured()) return new Response("Fitur AI belum aktif: OPENROUTER_API_KEY belum diatur di server.", { status: 503 });

  const body = await req.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, 2000) : "";
  if (!message) return new Response("Pesan kosong", { status: 400 });

  const sql = getSql();
  const [history, ctx] = await Promise.all([
    sql`SELECT role, content FROM (
          SELECT role, content, created_at FROM tension_track.ai_messages
          WHERE user_id = ${user.id} ORDER BY created_at DESC LIMIT 12
        ) t ORDER BY created_at ASC`,
    buildHealthContext(user),
  ]);
  await sql`INSERT INTO tension_track.ai_messages (user_id, role, content) VALUES (${user.id}, 'user', ${message})`;

  const messages: ChatMessage[] = [
    { role: "system", content: `${AI_SAFETY}\n\nData kesehatan pengguna saat ini (gunakan bila relevan):\n${ctx}` },
    ...(history as ChatMessage[]),
    { role: "user", content: message },
  ];

  try {
    const stream = await streamChat(messages, async (full) => {
      if (full.trim()) {
        await sql`INSERT INTO tension_track.ai_messages (user_id, role, content) VALUES (${user.id}, 'assistant', ${full.trim()})`;
      }
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache, no-transform" },
    });
  } catch (e) {
    console.error("coach error", e);
    const status = e instanceof Error && e.message.includes("429") ? 429 : 502;
    return new Response(
      status === 429 ? "Model AI gratis sedang ramai. Coba lagi sebentar lagi." : "AI sedang tidak dapat dihubungi. Coba lagi nanti.",
      { status },
    );
  }
}
