export type MessageRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface ChatSession {
  id: string;
  title: string;
  dataset_id?: string;
  messages: ChatMessage[];
}
