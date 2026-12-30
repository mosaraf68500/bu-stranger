'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AlertCircle, RotateCcw, SendHorizontal } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { END_REASON_COPY, ICEBREAKERS, topicMeta } from '../config/options';
import type { StrangerSession } from '../hooks/use-stranger-session';

const timeOf = (at: number) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function TypingBubble() {
  return (
    <div className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-white/[0.07] px-4 py-3" aria-label="Stranger is typing">
      {[0, 0.15, 0.3].map((d) => (
        <span key={d} className="size-1.5 rounded-full bg-white/70 animate-blink" style={{ animationDelay: `${d}s` }} />
      ))}
    </div>
  );
}

interface ChatPanelProps {
  session: StrangerSession;
  className?: string;
  compact?: boolean;
}

export function ChatPanel({ session, className, compact }: ChatPanelProps) {
  const { match, messages, partnerTyping, status, endReason } = session;
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const live = status === 'connected';

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, partnerTyping, status]);

  useEffect(() => {
    if (live && !compact) inputRef.current?.focus();
  }, [live, compact, match?.sessionId]);

  const submit = (text = draft) => {
    if (!text.trim()) return;
    session.send(text);
    setDraft('');
    if (inputRef.current) inputRef.current.style.height = '';
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const icebreakers = match ? ICEBREAKERS[match.language] : [];

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
        {match && (
          <div className="mx-auto mb-6 max-w-sm text-center">
            <p className="text-sm font-semibold">You&apos;re now talking to {match.partner.alias} 👋</p>
            <p className="mt-1 text-xs text-white/45">
              You appear as <span className="text-white/70">{match.you.alias}</span>
              {match.topic !== 'any' && <> · matched on {topicMeta(match.topic).label}</>}. Be kind.
            </p>
          </div>
        )}

        {messages.map((m, i) => {
          const mine = m.from === 'me';
          const grouped = messages[i - 1]?.from === m.from;
          return (
            <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start', !grouped && 'pt-2')}>
              <div className={cn('group max-w-[80%] sm:max-w-[70%]', mine && 'items-end')}>
                <p
                  className={cn(
                    'whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed',
                    mine ? 'rounded-br-md bg-brand font-medium text-ink-950' : 'rounded-bl-md bg-white/[0.07] text-white/90',
                    m.state === 'sending' && 'opacity-70',
                    m.state === 'failed' && 'bg-none bg-red-500/20 text-red-100',
                  )}
                >
                  {m.text}
                </p>
                <p className={cn('mt-1 px-1 text-[10px] text-white/30', mine && 'text-right')}>
                  {m.state === 'failed' ? (
                    <span className="inline-flex items-center gap-1 text-red-300">
                      <AlertCircle className="size-3" /> Not delivered
                    </span>
                  ) : (
                    timeOf(m.at)
                  )}
                </p>
              </div>
            </div>
          );
        })}

        {partnerTyping && live && <TypingBubble />}

        {status === 'ended' && (
          <div className="mx-auto mt-6 max-w-sm rounded-3xl glass p-5 text-center">
            <p className="font-semibold">
              {endReason === 'you_left'
                ? 'You left the chat.'
                : endReason === 'reported'
                  ? 'Thanks for reporting. You won’t see them again.'
                  : endReason
                    ? END_REASON_COPY[endReason]
                    : 'Chat ended.'}
            </p>
            <Button className="mt-4" onClick={session.next}>
              <RotateCcw className="size-4" /> Find a new stranger
            </Button>
          </div>
        )}
      </div>

      {session.error && (
        <button
          type="button"
          onClick={session.clearError}
          className="mx-4 mb-2 rounded-xl bg-red-500/10 px-3 py-2 text-left text-xs text-red-200 sm:mx-6"
        >
          {session.error}
        </button>
      )}

      {live && messages.length === 0 && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-3 sm:px-6">
          {icebreakers.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => submit(text)}
              className="shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/70 transition hover:border-brand-400/50 hover:text-white"
            >
              {text}
            </button>
          ))}
        </div>
      )}

      <form
        className="border-t border-white/[0.06] p-3 sm:p-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className={cn('flex items-end gap-2 rounded-2xl glass p-1.5 pl-4 transition', live && 'focus-within:border-brand-400/40')}>
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            maxLength={1000}
            disabled={!live}
            placeholder={live ? 'Type a message…' : 'Chat ended'}
            onChange={(e) => {
              setDraft(e.target.value);
              session.setTyping(e.target.value.length > 0);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
            }}
            onKeyDown={onKeyDown}
            className="max-h-[140px] min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-[15px] outline-none focus-visible:outline-none placeholder:text-white/30 disabled:opacity-50"
            aria-label="Message"
          />
          <Button type="submit" size="sm" className="size-10 shrink-0 p-0" disabled={!live || !draft.trim()} aria-label="Send">
            <SendHorizontal className="size-[18px]" />
          </Button>
        </div>
      </form>
    </div>
  );
}
