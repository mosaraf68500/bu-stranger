'use client';

import { useState } from 'react';
import { MessageSquare, Mic, MicOff, PhoneOff, RotateCcw, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { ChatPanel } from '@/modules/stranger/components/chat-panel';
import { PreferencePanel } from '@/modules/stranger/components/preference-panel';
import { ReportDialog } from '@/modules/stranger/components/report-dialog';
import { SearchingView } from '@/modules/stranger/components/searching-view';
import { SessionHeader } from '@/modules/stranger/components/session-header';
import { END_REASON_COPY } from '@/modules/stranger/config/options';
import { AudioOrb } from '../components/audio-orb';
import { useVoiceCall, type CallState, type MicState } from '../hooks/use-voice-call';

const CALL_STATUS: Record<CallState, string> = {
  idle: 'Waiting…',
  connecting: 'Connecting audio…',
  connected: 'Live',
  unstable: 'Weak connection, reconnecting…',
  failed: 'Audio could not connect on this network. Try Next.',
};

const MIC_ERRORS: Partial<Record<MicState, string>> = {
  denied: 'Microphone access was blocked. Allow it in your browser’s site settings and try again.',
  unsupported: 'Your browser does not support voice calls. Try the latest Chrome, Safari or Firefox.',
};

export function VoiceChatView() {
  const { bindAudio, ...call } = useVoiceCall();
  const { session } = call;
  const [reporting, setReporting] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  if (session.status === 'idle') {
    return (
      <PreferencePanel
        mode="voice"
        icon={<Mic className="size-7" />}
        title="Talk to a stranger"
        subtitle="বেনামে ভয়েস কল, নম্বর লাগবে না"
        cta={call.micState === 'requesting' ? 'Allow microphone…' : 'Start voice chat'}
        loading={call.micState === 'requesting'}
        disabled={!session.connected}
        initial={session.prefs}
        error={MIC_ERRORS[call.micState] ?? session.error}
        footnote="We'll ask for your mic. Calls are never recorded."
        onStart={call.start}
      />
    );
  }

  if (session.status === 'searching' && session.prefs && session.searchStartedAt) {
    return <SearchingView prefs={session.prefs} since={session.searchStartedAt} onCancel={call.stop} />;
  }

  const match = session.match;
  if (!match) return null;
  const live = session.status === 'connected';
  const unread = session.messages.filter((m) => m.from === 'stranger').length;

  return (
    <div className="mx-auto flex h-full max-w-6xl gap-6 lg:p-6">
      <audio ref={bindAudio} autoPlay playsInline className="hidden" />

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-ink-900/40 lg:rounded-3xl lg:border lg:border-white/[0.06]">
        <SessionHeader
          match={match}
          live={live}
          onNext={call.next}
          onReport={() => setReporting(true)}
        />

        <div className="relative flex flex-1 flex-col items-center justify-center gap-6 px-6 py-8">
          <p
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium',
              call.callState === 'connected' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/[0.06] text-white/60',
              call.callState === 'failed' && 'bg-red-500/10 text-red-300',
            )}
            aria-live="polite"
          >
            {live ? CALL_STATUS[call.callState] : session.endReason === 'you_left' ? 'You ended the call' : session.endReason ? END_REASON_COPY[session.endReason] : 'Call ended'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-16">
            <AudioOrb stream={live ? call.remoteStream : null} alias={match.partner.alias} label="Stranger" muted={call.partnerMuted} />
            <AudioOrb stream={call.localStream} alias={match.you.alias} label="You" muted={call.muted} className="opacity-90" />
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 border-t border-white/[0.06] p-4">
          {live ? (
            <>
              <Button
                variant={call.muted ? 'danger' : 'secondary'}
                className="size-14 rounded-full p-0"
                onClick={call.toggleMute}
                aria-label={call.muted ? 'Unmute' : 'Mute'}
              >
                {call.muted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
              </Button>
              <Button className="size-14 rounded-full bg-none bg-red-500 p-0 hover:bg-red-600" onClick={call.hangUp} aria-label="End call">
                <PhoneOff className="size-5" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={call.stop}>
                <X className="size-4" /> Done
              </Button>
              <Button onClick={call.next}>
                <RotateCcw className="size-4" /> Call someone new
              </Button>
            </>
          )}
          <Button
            variant="secondary"
            className="relative size-14 rounded-full p-0 lg:hidden"
            onClick={() => setChatOpen((v) => !v)}
            aria-label="Toggle chat"
          >
            <MessageSquare className="size-5" />
            {unread > 0 && !chatOpen && <span className="absolute right-3 top-3 size-2.5 rounded-full bg-rose-brand" />}
          </Button>
        </div>
      </section>

      {/* side chat: always visible on desktop, a sheet on mobile */}
      <aside
        className={cn(
          'flex min-h-0 flex-col overflow-hidden border-white/[0.06] bg-ink-900/95 backdrop-blur-xl',
          'fixed inset-x-0 bottom-[76px] top-[57px] z-30 lg:static lg:z-auto lg:w-[360px] lg:rounded-3xl lg:border lg:bg-ink-900/40',
          chatOpen ? 'flex' : 'hidden lg:flex',
        )}
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
          <p className="text-sm font-semibold">Chat while you talk</p>
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setChatOpen(false)} aria-label="Close chat">
            <X className="size-4" />
          </Button>
        </div>
        <ChatPanel session={session} className="flex-1" compact />
      </aside>

      <ReportDialog open={reporting} onClose={() => setReporting(false)} onSubmit={call.report} />
    </div>
  );
}
