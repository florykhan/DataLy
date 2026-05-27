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

/** Client component - interactive AI chat; FastAPI: POST /api/v1/ai/chat */
export function ChatPanel({ initialMessages, datasetId }: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: input.trim(),
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const reply = await sendMessage(userMsg.content, datasetId);
      setMessages((m) => [...m, reply]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-12rem)] flex-col rounded-lg border border-surface-border bg-white">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((m) => (
          <ChatMessageBubble key={m.id} message={m} />
        ))}
      </div>
      <form onSubmit={handleSend} className="flex gap-2 border-t border-surface-border p-4">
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
  );
}
