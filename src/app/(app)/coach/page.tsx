import { requireUser } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { aiConfigured } from "@/lib/ai";
import { CoachChat } from "@/components/coach-chat";
import type { AiMessage } from "@/lib/types";

export const metadata = { title: "Coach AI" };

export default async function CoachPage() {
  const user = await requireUser();
  const rows = await getSql()`SELECT id, role, content, created_at FROM (
      SELECT id, role, content, created_at FROM tension_track.ai_messages WHERE user_id = ${user.id} ORDER BY created_at DESC LIMIT 60
    ) t ORDER BY created_at ASC`;
  const messages = rows.map((r) => ({ ...(r as AiMessage), created_at: new Date(r.created_at as string).toISOString() }));
  return <CoachChat initial={messages} firstName={user.name.split(" ")[0]} configured={aiConfigured()} />;
}
