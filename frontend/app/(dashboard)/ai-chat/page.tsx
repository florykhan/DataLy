import { Topbar } from "@/components/layout/Topbar";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { getChatHistory } from "@/services/aiService";

export default async function AiChatPage() {
  const messages = await getChatHistory();

  return (
    <>
      <Topbar title="AI Chat" subtitle="Ask questions about your datasets" />
      <div className="p-4 sm:p-6 animate-fade-in">
        <ChatPanel initialMessages={messages} />
      </div>
    </>
  );
}
