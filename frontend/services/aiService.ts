/**
 * AI chat API - mock until FastAPI `app/ai/` endpoints are ready.
 */

import { MOCK_CHAT } from "@/lib/mock-data";
import type { ChatMessage } from "@/types/ai";

export async function getChatHistory(_sessionId?: string): Promise<ChatMessage[]> {
  // FastAPI: GET /api/v1/ai/sessions/{id}/messages
  return MOCK_CHAT;
}

export async function sendMessage(
  _content: string,
  _datasetId?: string
): Promise<ChatMessage> {
  // FastAPI: POST /api/v1/ai/chat
  return {
    id: `m-${Date.now()}`,
    role: "assistant",
    content: "This is a placeholder response. Connect to FastAPI AI analyzer when ready.",
    created_at: new Date().toISOString(),
  };
}
