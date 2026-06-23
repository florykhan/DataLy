import { cn } from "@/lib/utils";
import type { ChatMessage as Message } from "@/types/ai";

export function ChatMessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex animate-fade-in-fast", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isUser
            ? "rounded-br-md bg-brand text-white shadow-glow-sm"
            : "rounded-bl-md border border-white/10 bg-white/[0.04] text-slate-200"
        )}
      >
        {message.content}
      </div>
    </div>
  );
}
