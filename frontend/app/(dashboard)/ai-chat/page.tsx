import { Topbar } from "@/components/layout/Topbar";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { getChatHistory } from "@/services/aiService";

export default async function AiChatPage() {
  const messages = await getChatHistory();

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar title="AI Chat" subtitle="Ask questions about your datasets" />
      <ChatPanel initialMessages={messages} variant="page" />
    </div>
  );
}
