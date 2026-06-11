"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { sendMessage } from "@/services/aiService";
import type { ChatMessage } from "@/types/ai";
import { ChatMessageBubble } from "./ChatMessage";

interface Props {
  initialMessages: ChatMessage[];
  datasetId?: string;
}

// Quick actions: label shown on the chip, prompt sent through the normal flow.
const QUICK_ACTIONS: { label: string; prompt: string }[] = [
  { label: "Explain dataset", prompt: "Explain this dataset" },
  { label: "Data quality issues", prompt: "Find data quality issues" },
  { label: "Suggest charts", prompt: "Suggest charts" },
  { label: "Key insights", prompt: "Summarize key insights" },
  { label: "Column summary", prompt: "Explain the key columns" },
];

/** Client component - interactive AI chat; FastAPI: POST /api/v1/ai/chat */
export function ChatPanel({ initialMessages, datasetId }: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const submitMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    // Prior turns (before this message) become the conversation history.
    const priorMessages = messages;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const reply = await sendMessage(trimmed, datasetId, priorMessages);
      setMessages((m) => [...m, reply]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    void submitMessage(input);
  };

  return (
    <div className="flex h-[calc(100vh-12rem)] flex-col rounded-lg border border-surface-border bg-white">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((m) => (
          <ChatMessageBubble key={m.id} message={m} />
        ))}
      </div>
      <div className="border-t border-surface-border p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((action) => (
            <Button
              key={action.prompt}
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading}
              onClick={() => void submitMessage(action.prompt)}
            >
              {action.label}
            </Button>
          ))}
        </div>
        <form onSubmit={handleSend} className="flex gap-2">
          <Input
            placeholder="Ask about your data…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" disabled={loading}>
            {loading ? "…" : "Send"}
          </Button>
        </form>
      </div>
    </div>
  );
}
