import type { Metadata } from "next";
import { ChatApp } from "@/components/layout/chat-app";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage() {
  return <ChatApp />;
}
