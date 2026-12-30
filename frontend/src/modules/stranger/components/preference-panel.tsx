'use client';

import { useState, type ReactNode } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { usePresence } from '@/shared/providers/realtime-provider';
import type { ChatMode, Language, QueuePreferences, Topic } from '@/shared/types/contracts';
import { Button } from '@/shared/ui/button';
import { ChoiceChip } from '@/shared/ui/choice-chip';
import { LANGUAGE_OPTIONS, TOPIC_OPTIONS } from '../config/options';

interface PreferencePanelProps {
  mode: ChatMode;
  title: ReactNode;
  subtitle: ReactNode;
  icon: ReactNode;
  initial?: QueuePreferences | null;
  cta: string;
  loading?: boolean;
  disabled?: boolean;
  error?: string | null;
  footnote?: ReactNode;
  onStart: (prefs: Omit<QueuePreferences, 'mode'>) => void;
}

export function PreferencePanel(props: PreferencePanelProps) {
  const { mode, initial, onStart } = props;
  const { presence } = usePresence();
  const [language, setLanguage] = useState<Language>(initial?.language ?? 'bn');
  const [topic, setTopic] = useState<Topic>(initial?.topic ?? 'any');

  const waiting = (lang: Language) => presence?.waiting[`${mode}:${lang}`] ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-5 py-10 sm:py-16">
      <div className="flex items-center gap-4">
        <span className="grid size-14 place-items-center rounded-2xl bg-brand text-ink-950 shadow-xl shadow-amber-500/20">{props.icon}</span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{props.title}</h1>
          <p className="mt-1 font-bangla text-sm text-white/55">{props.subtitle}</p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-sm font-semibold text-white/80">Language</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {LANGUAGE_OPTIONS.map((option) => {
            const selected = language === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setLanguage(option.value)}
                className={cn(
                  'relative overflow-hidden rounded-3xl border p-5 text-left transition-all duration-200',
                  selected ? 'border-brand-400/60 bg-brand-500/10 ring-brand' : 'border-white/10 bg-white/[0.03] hover:border-white/25',
                )}
              >
                <span className="flex items-start justify-between">
                  <span className={cn('text-2xl font-bold', option.value === 'bn' && 'font-bangla')}>{option.native}</span>
                  <span
                    className={cn(
                      'grid size-6 place-items-center rounded-full border transition-colors',
                      selected ? 'border-transparent bg-white text-ink-900' : 'border-white/20',
                    )}
                  >
                    {selected && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                </span>
                <span className={cn('mt-1 block text-sm text-white/55', option.value === 'bn' && 'font-bangla')}>{option.hint}</span>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white/60">
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                  {waiting(option.value)} waiting now
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-white/80">
          Vibe
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {TOPIC_OPTIONS.map((option) => (
            <ChoiceChip key={option.value} selected={topic === option.value} onSelect={() => setTopic(option.value)}>
              <span aria-hidden>{option.emoji}</span>
              {option.label}
            </ChoiceChip>
          ))}
        </div>
      </section>

      {props.error && (
        <p role="alert" className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {props.error}
        </p>
      )}

      <Button
        size="lg"
        className="mt-10 w-full sm:w-auto sm:self-start"
        loading={props.loading}
        disabled={props.disabled}
        onClick={() => onStart({ language, topic })}
      >
        {props.cta} <ArrowRight className="size-5" />
      </Button>
      {props.footnote && <p className="mt-4 text-xs leading-relaxed text-white/40">{props.footnote}</p>}
    </div>
  );
}
