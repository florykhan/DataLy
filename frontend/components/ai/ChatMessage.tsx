import { cn } from "@/lib/utils";
import type { ChatMessage as Message } from "@/types/ai";

export function ChatMessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-lg px-4 py-2.5 text-sm",
          isUser
            ? "bg-brand text-white"
            : "border border-surface-border bg-white text-slate-800"
        )}
      >
        {message.content}
      </div>
    </div>
  );
}
