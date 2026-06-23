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
    <div className="glass-card flex h-[calc(100vh-12rem)] flex-col">
      <div className="relative flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-gradient text-white shadow-glow-sm">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </span>
            <div>
              <p className="text-sm font-medium text-slate-200">Ask DataLy AI</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Get instant insights, data quality checks, and chart ideas from your datasets.
              </p>
            </div>
          </div>
        )}
        {messages.map((m) => (
          <ChatMessageBubble key={m.id} message={m} />
        ))}
        {loading && (
          <div className="flex items-center gap-1.5 pl-1 text-slate-500">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500 [animation-delay:-0.3s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500 [animation-delay:-0.15s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500" />
          </div>
        )}
      </div>
      <div className="relative border-t border-white/[0.07] p-4 sm:p-5">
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
