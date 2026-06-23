"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sendMessage as sendChatMessage } from "@/services/aiService";
import type { ChatMessage } from "@/types/ai";
import { cn } from "@/lib/utils";
import { FormattedAssistantMessage } from "./FormattedAssistantMessage";

interface Props {
  initialMessages: ChatMessage[];
  datasetId?: string;
  /** Full-page AI chat vs compact panel on dataset detail */
  variant?: "page" | "embedded";
}

const PROMPTS = [
  {
    icon: "database" as const,
    label: "Explain dataset",
    description: "Overview of columns, types, and structure",
    query: "Explain this dataset",
  },
  {
    icon: "shield" as const,
    label: "Data quality",
    description: "Find missing values and anomalies",
    query: "Find data quality issues",
  },
  {
    icon: "chart" as const,
    label: "Suggest charts",
    description: "Recommend visualizations for this data",
    query: "Suggest charts",
  },
  {
    icon: "sparkles" as const,
    label: "Key insights",
    description: "Summarize the most important findings",
    query: "Summarize key insights",
  },
  {
    icon: "columns" as const,
    label: "Column summary",
    description: "Understand each column's role",
    query: "Explain the key columns",
  },
  {
    icon: "route" as const,
    label: "Next steps",
    description: "What analysis should I run next?",
    query: "What analysis should I run next on this dataset?",
  },
];

function PromptIcon({ name }: { name: (typeof PROMPTS)[number]["icon"] }) {
  const className = "h-5 w-5";
  switch (name) {
    case "database":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2 4 3 8 3s8-1 8-3V7M4 7c0 2 4 3 8 3s8-1 8-3M4 7c0-2 4-3 8-3s8 1 8 3" />
        </svg>
      );
    case "shield":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      );
    case "chart":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      );
    case "sparkles":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      );
    case "columns":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7" />
        </svg>
      );
    case "route":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </svg>
      );
  }
}

function AssistantAvatar({ size = "md" }: { size?: "sm" | "md" }) {
  const dim = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const icon = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  return (
    <div
      className={cn(
        "mt-0.5 flex flex-shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] shadow-glow-sm",
        dim
      )}
    >
      <svg className={cn(icon, "text-brand-hover")} fill="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
      </svg>
    </div>
  );
}

/** Client component — interactive AI chat; FastAPI POST /api/datasets/{id}/chat */
export function ChatPanel({
  initialMessages,
  datasetId,
  variant = "embedded",
}: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamId, setStreamId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const streamRef = useRef<{ id: string; text: string; index: number } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isPage = variant === "page";
  const isEmpty = messages.length === 0 && !isLoading;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isLoading, streamId]);

  /* Character-by-character reveal (FutureSpend-style) after full API response */
  useEffect(() => {
    if (!streamId) return;
    const s = streamRef.current;
    if (!s) return;

    timerRef.current = setInterval(() => {
      s.index = Math.min(s.index + 4, s.text.length);
      const slice = s.text.slice(0, s.index);
      setMessages((prev) =>
        prev.map((m) => (m.id === s.id ? { ...m, content: slice } : m))
      );

      if (s.index >= s.text.length) {
        clearInterval(timerRef.current!);
        timerRef.current = null;
        setStreamId(null);
        streamRef.current = null;
      }
    }, 12);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [streamId]);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, isPage ? 140 : 100)}px`;
  }, [isPage]);

  const startStream = useCallback((messageId: string, content: string) => {
    setIsLoading(false);
    streamRef.current = { id: messageId, text: content, index: 0 };
    setStreamId(messageId);
  }, []);

  const submitMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading || streamRef.current) return;

      const priorMessages = messages;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: trimmed,
        created_at: new Date().toISOString(),
      };

      setMessages((m) => [...m, userMsg]);
      setInput("");
      setIsLoading(true);
      if (textareaRef.current) textareaRef.current.style.height = "auto";

      const assistantId = `a-${Date.now()}`;

      try {
        const reply = await sendChatMessage(trimmed, datasetId, priorMessages);
        setMessages((m) => [
          ...m,
          {
            ...reply,
            id: assistantId,
            role: "assistant",
            content: "",
            created_at: reply.created_at,
          },
        ]);
        startStream(assistantId, reply.content);
      } catch {
        setMessages((m) => [
          ...m,
          {
            id: assistantId,
            role: "assistant",
            content: "",
            created_at: new Date().toISOString(),
          },
        ]);
        startStream(assistantId, "Sorry, something went wrong. Please try again.");
      }
    },
    [datasetId, isLoading, messages, startStream]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void submitMessage(input);
      }
    },
    [input, submitMessage]
  );

  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden",
        isPage
          ? "min-h-[calc(100vh-4rem)] flex-1"
          : "glass-card h-[min(640px,calc(100vh-14rem))]"
      )}
    >
      {/* Ambient glow — stronger on full page */}
      {isPage && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),transparent)] opacity-60"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-[12%] top-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-[8%] -left-[10%] h-80 w-80 rounded-full bg-accent-violet/10 blur-3xl"
          />
        </>
      )}

      {/* Messages */}
      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto">
        <div
          className={cn(
            "mx-auto flex flex-col gap-5 px-4 pb-6 pt-4 sm:gap-6 sm:px-5 sm:pb-8",
            isPage ? "max-w-4xl sm:pt-6 lg:px-8" : "max-w-3xl pt-3"
          )}
        >
          {/* Welcome + prompt grid */}
          {isEmpty && (
            <div
              className={cn(
                "flex animate-fade-in flex-col items-center gap-6 text-center",
                isPage ? "py-8 sm:gap-10 sm:py-12" : "py-4 sm:py-6"
              )}
            >
              <div>
                <h2
                  className={cn(
                    "font-semibold tracking-tight text-slate-50",
                    isPage ? "text-2xl sm:text-3xl lg:text-4xl" : "text-lg sm:text-xl"
                  )}
                >
                  {datasetId ? "Ask about this dataset" : "Ask DataLy AI"}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
                  {datasetId
                    ? "Get insights, quality checks, and chart ideas — or pick a prompt below."
                    : "Open a dataset for context-aware answers, or explore with a suggested prompt."}
                </p>
              </div>

              <div
                className={cn(
                  "grid w-full gap-3",
                  isPage
                    ? "max-w-3xl grid-cols-1 sm:grid-cols-2"
                    : "max-w-2xl grid-cols-1 sm:grid-cols-2"
                )}
              >
                {PROMPTS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => void submitMessage(p.query)}
                    className="group flex min-h-[96px] items-start gap-3 rounded-2xl border border-white/[0.12] bg-white/[0.03] px-4 py-4 text-left shadow-glow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:bg-brand/[0.06] sm:min-h-[104px] sm:px-5 sm:py-5"
                  >
                    <span className="mt-0.5 flex-shrink-0 text-brand-hover transition-transform duration-200 group-hover:scale-110">
                      <PromptIcon name={p.icon} />
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-slate-100 sm:text-base">
                        {p.label}
                      </p>
                      <p className="text-xs leading-5 text-slate-400 sm:text-sm">
                        {p.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message list */}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "flex animate-fade-in gap-3 sm:gap-3.5",
                msg.role === "user" ? "flex-row-reverse" : "flex-row"
              )}
            >
              {msg.role === "assistant" && <AssistantAvatar size={isPage ? "md" : "sm"} />}

              <div
                className={cn(
                  "flex flex-col gap-2",
                  msg.role === "user" ? "items-end" : "items-start"
                )}
              >
                <div
                  className={cn(
                    "text-sm leading-relaxed sm:text-base sm:leading-7",
                    msg.role === "user"
                      ? "max-w-xl rounded-2xl rounded-tr-md border border-white/[0.12] bg-white/[0.08] px-4 py-3 text-slate-100 shadow-card sm:rounded-[1.4rem] sm:px-5 sm:py-3.5"
                      : "max-w-3xl rounded-2xl rounded-tl-md border border-white/[0.08] bg-black/20 px-4 py-3 sm:rounded-[1.4rem] sm:px-5 sm:py-3.5"
                  )}
                >
                  {msg.role === "assistant" ? (
                    msg.content ? (
                      <FormattedAssistantMessage content={msg.content} />
                    ) : null
                  ) : (
                    <p className="whitespace-pre-wrap text-slate-100">{msg.content}</p>
                  )}
                  {msg.role === "assistant" && msg.id === streamId && (
                    <span
                      className="ml-0.5 inline-block h-[1.1em] w-[3px] animate-pulse bg-brand align-middle"
                      aria-hidden
                    />
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Typing indicator while waiting for API */}
          {isLoading && (
            <div className="flex animate-fade-in gap-3 sm:gap-3.5">
              <AssistantAvatar size={isPage ? "md" : "sm"} />
              <div className="flex items-center gap-2 py-3.5">
                <span
                  className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                  style={{ animationDelay: "160ms" }}
                />
                <span
                  className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                  style={{ animationDelay: "320ms" }}
                />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer */}
      <div className="relative z-10 flex-shrink-0 border-t border-white/[0.08] bg-app/40 px-4 py-2.5 backdrop-blur-sm sm:px-5 sm:py-3 lg:px-8">
        <div className={cn("mx-auto", isPage ? "max-w-4xl" : "max-w-3xl")}>
          <div className="flex min-h-[52px] items-end gap-3 rounded-2xl border border-white/[0.12] bg-white/[0.04] px-3.5 py-2.5 shadow-glow-sm transition-colors focus-within:border-brand/40 focus-within:ring-1 focus-within:ring-brand/30 sm:min-h-[56px] sm:gap-3.5 sm:px-4 sm:py-3">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                resizeTextarea();
              }}
              onKeyDown={handleKeyDown}
              placeholder={
                datasetId
                  ? "Ask about columns, quality, charts…"
                  : "Ask about your data…"
              }
              disabled={isLoading || !!streamId}
              rows={1}
              style={{ maxHeight: isPage ? 140 : 100 }}
              className="flex-1 resize-none bg-transparent py-2 text-sm leading-6 text-slate-100 outline-none placeholder:text-slate-500 disabled:opacity-50 sm:text-base sm:leading-7"
            />
            <button
              type="button"
              onClick={() => void submitMessage(input)}
              disabled={!input.trim() || isLoading || !!streamId}
              className="mb-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-brand shadow-glow-sm transition-all hover:scale-[1.03] hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-35 sm:h-10 sm:w-10"
              aria-label="Send message"
            >
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-500 sm:text-xs">
            <kbd className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono">
              Enter
            </kbd>{" "}
            to send ·{" "}
            <kbd className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono">
              ⇧ Enter
            </kbd>{" "}
            for newline
          </p>
        </div>
      </div>
    </div>
  );
}
