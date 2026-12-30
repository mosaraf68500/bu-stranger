'use client';

import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { ChatPanel } from '../components/chat-panel';
import { PreferencePanel } from '../components/preference-panel';
import { ReportDialog } from '../components/report-dialog';
import { SearchingView } from '../components/searching-view';
import { SessionHeader } from '../components/session-header';
import { useStrangerSession } from '../hooks/use-stranger-session';

export function TextChatView() {
  const session = useStrangerSession('text');
  const [reporting, setReporting] = useState(false);

  if (session.status === 'idle') {
    return (
      <PreferencePanel
        mode="text"
        icon={<MessageCircle className="size-7" />}
        title="Text a stranger"
        subtitle="বেনামে ১:১ চ্যাট"
        cta="Start chatting"
        initial={session.prefs}
        disabled={!session.connected}
        error={session.error}
        footnote="Be respectful. Report anyone who isn't."
        onStart={session.start}
      />
    );
  }

  if (session.status === 'searching' && session.prefs && session.searchStartedAt) {
    return <SearchingView prefs={session.prefs} since={session.searchStartedAt} onCancel={session.stop} />;
  }

  if (!session.match) return null;

  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col lg:py-6">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-ink-900/40 lg:rounded-3xl lg:border lg:border-white/[0.06]">
        <SessionHeader
          match={session.match}
          live={session.status === 'connected'}
          onNext={session.next}
          onReport={() => setReporting(true)}
        />
        <ChatPanel session={session} className="flex-1" />
      </div>
      <ReportDialog open={reporting} onClose={() => setReporting(false)} onSubmit={session.report} />
    </div>
  );
}
