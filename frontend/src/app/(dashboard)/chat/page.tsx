import type { Metadata } from 'next';
import { TextChatView } from '@/modules/stranger/views/text-chat-view';

export const metadata: Metadata = {
  title: 'Text Stranger',
  description: 'Anonymous 1:1 text chat with strangers in Bangla or English.',
};

export default function ChatPage() {
  return <TextChatView />;
}
