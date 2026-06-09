/**
 * AI chat API — dataset chatbot via FastAPI POST /api/datasets/{id}/chat.
 * Chat history is not persisted yet (no backend storage).
 */

import { MOCK_CHAT } from "@/lib/mock-data";
import type { ChatMessage } from "@/types/ai";
import { apiFetch } from "./apiFetch";

export async function getChatHistory(_sessionId?: string): Promise<ChatMessage[]> {
  // No persistence yet — global page keeps its placeholder history.
  return MOCK_CHAT;
}

function assistantMessage(content: string): ChatMessage {
  return {
    id: `m-${Date.now()}`,
    role: "assistant",
    content,
    created_at: new Date().toISOString(),
  };
}

export async function sendMessage(
  content: string,
  datasetId?: string
): Promise<ChatMessage> {
  if (!datasetId) {
    return assistantMessage(
      "Open a dataset first, then ask a question about it here."
    );
  }

  try {
    const res = await apiFetch(`datasets/${datasetId}/chat`, {
      method: "POST",
      body: JSON.stringify({ message: content }),
    });

    if (!res.ok) {
      let detail = "Sorry, I couldn't answer that right now.";
      try {
        const data = await res.json();
        if (typeof data?.detail === "string") detail = data.detail;
      } catch {
        /* ignore */
      }
      return assistantMessage(detail);
    }

    const data = await res.json();
    return assistantMessage(data.answer);
  } catch {
    return assistantMessage("Network error — please try again.");
  }
}
