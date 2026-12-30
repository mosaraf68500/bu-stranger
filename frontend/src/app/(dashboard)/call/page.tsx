import type { Metadata } from 'next';
import { VoiceChatView } from '@/modules/call/views/voice-chat-view';

export const metadata: Metadata = {
  title: 'Voice Stranger',
  description: 'Anonymous 1:1 voice calls with strangers in Bangla or English.',
};

export default function CallPage() {
  return <VoiceChatView />;
}
