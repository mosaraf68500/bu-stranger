'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Sparkles, Timer } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatDuration } from '@/shared/lib/format';
import { useNow } from '@/shared/lib/use-now';
import { Button } from '@/shared/ui/button';
import { ChoiceChip } from '@/shared/ui/choice-chip';
import { createRecap, RecapApiError } from '../api/recap.client';
import type { RecapInput } from '../api/types';
import {
  FOCUS_SUGGESTIONS,
  HEADLINES,
  MOOD_OPTIONS,
  RATING_LABELS,
  ROLE_OPTIONS,
  SKILL_SUGGESTIONS,
  THEME_OPTIONS,
  type CardLanguage,
} from '../config/options';
import { WIZARD_COPY } from '../config/wizard-copy';

type Draft = Omit<RecapInput, 'role' | 'mood' | 'studyRating' | 'sportsRating'> & {
  role: RecapInput['role'] | null;
  mood: RecapInput['mood'] | null;
  studyRating: number | null;
  sportsRating: number | null;
};

const EMPTY: Draft = {
  name: '',
  role: null,
  dailyFocus: '',
  skill: '',
  studyRating: null,
  sportsRating: null,
  highlight: '',
  mood: null,
  nextGoal: '',
  headline: '',
  theme: 'aurora',
  language: 'bn',
};

const STEPS = 4;
const timestamp = () => Date.now();
const TARGET_MS = 60_000;

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div role="group" aria-label={label}>
      <p className="flex items-baseline justify-between text-sm font-semibold text-white/85">
        {label}
        {hint && <span className="text-xs font-normal text-white/35">{hint}</span>}
      </p>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        'h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-[15px] outline-none focus-visible:outline-none transition placeholder:text-white/30 focus:border-brand-400/60 focus:bg-white/[0.06]',
        props.className,
      )}
    />
  );
}

function RatingScale({ value, onChange, labels }: { value: number | null; onChange: (v: number) => void; labels: string[] }) {
  return (
    <div className="grid grid-cols-5 gap-2" role="radiogroup">
      {labels.map((label, i) => {
        const v = i + 1;
        const active = value !== null && v <= value;
        return (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onChange(v)}
            className={cn(
              'flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-3 text-xs font-medium transition',
              value === v ? 'border-transparent bg-white text-ink-900' : 'border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25',
            )}
          >
            <span className={cn('h-1.5 w-8 rounded-full', active ? 'bg-brand' : 'bg-white/15')} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function RecapWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const now = useNow(startedAt !== null);

  const lang: CardLanguage = draft.language;
  const c = WIZARD_COPY[lang];
  const elapsed = startedAt ? now - startedAt : 0;

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    if (startedAt === null) setStartedAt(timestamp());
    setDraft((d) => ({ ...d, [key]: value }));
  };

  const canContinue = [
    draft.role !== null,
    draft.dailyFocus.trim().length >= 2,
    draft.studyRating !== null && draft.sportsRating !== null && draft.mood !== null,
    true,
  ][step];

  const submit = () => {
    if (!draft.role || !draft.mood || !draft.studyRating || !draft.sportsRating) return;
    setError(null);
    const input: RecapInput = { ...draft, role: draft.role, mood: draft.mood, studyRating: draft.studyRating, sportsRating: draft.sportsRating };
    startTransition(async () => {
      try {
        const recap = await createRecap(input);
        router.push(`/r/${recap.slug}?new=1`);
      } catch (e) {
        setError(e instanceof RecapApiError ? e.message : 'Something went wrong. Please try again.');
      }
    });
  };

  const stepLabels = [c.steps0, c.steps1, c.steps2, c.steps3];

  return (
    <div className="rounded-[28px] glass p-5 sm:p-7">
      {/* header: progress + language + timer */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-white/[0.05] p-1 text-xs font-semibold" role="group" aria-label={c.cardLanguage}>
          {(['bn', 'en'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => update('language', l)}
              className={cn('rounded-full px-3 py-1.5 transition', draft.language === l ? 'bg-white text-ink-900' : 'text-white/60')}
            >
              {l === 'bn' ? 'বাংলা' : 'English'}
            </button>
          ))}
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium tabular-nums',
            elapsed > TARGET_MS ? 'bg-amber-400/10 text-amber-200' : 'bg-white/[0.05] text-white/60',
          )}
        >
          <Timer className="size-3.5" /> {formatDuration(elapsed)} / 1:00
        </span>
      </div>

      <div className="mt-6 flex gap-1.5" aria-hidden>
        {stepLabels.map((label, i) => (
          <div key={label} className="flex-1">
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <div className={cn('h-full rounded-full bg-brand transition-all duration-500', i <= step ? 'w-full' : 'w-0')} />
            </div>
            <p className={cn('mt-2 hidden text-[11px] font-medium sm:block', i === step ? 'text-white' : 'text-white/35')}>{label}</p>
          </div>
        ))}
      </div>

      <div className={cn('relative mt-7 min-h-[330px]', lang === 'bn' && 'font-bangla')}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="space-y-7"
          >
            {step === 0 && (
              <>
                <Field label={c.name}>
                  <TextInput value={draft.name} maxLength={40} placeholder={c.namePlaceholder} onChange={(e) => update('name', e.target.value)} />
                </Field>
                <Field label={c.role}>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {ROLE_OPTIONS.map((r) => (
                      <ChoiceChip
                        key={r.value}
                        selected={draft.role === r.value}
                        onSelect={() => update('role', r.value)}
                        className="justify-center rounded-2xl py-3"
                      >
                        <span aria-hidden>{r.emoji}</span> {r.label[lang]}
                      </ChoiceChip>
                    ))}
                  </div>
                </Field>
              </>
            )}

            {step === 1 && (
              <>
                <Field label={c.focus}>
                  <TextInput value={draft.dailyFocus} maxLength={60} placeholder={c.focusPlaceholder} onChange={(e) => update('dailyFocus', e.target.value)} autoFocus />
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {FOCUS_SUGGESTIONS[lang].map((s) => (
                      <ChoiceChip key={s} selected={draft.dailyFocus === s} onSelect={() => update('dailyFocus', s)} className="px-3 py-1.5 text-xs">
                        {s}
                      </ChoiceChip>
                    ))}
                  </div>
                </Field>
                <Field label={c.skill}>
                  <TextInput value={draft.skill} maxLength={40} placeholder={c.skillPlaceholder} onChange={(e) => update('skill', e.target.value)} />
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {SKILL_SUGGESTIONS[lang].map((s) => (
                      <ChoiceChip key={s} selected={draft.skill === s} onSelect={() => update('skill', s)} className="px-3 py-1.5 text-xs">
                        {s}
                      </ChoiceChip>
                    ))}
                  </div>
                </Field>
              </>
            )}

            {step === 2 && (
              <>
                <Field label={c.study}>
                  <RatingScale value={draft.studyRating} onChange={(v) => update('studyRating', v)} labels={RATING_LABELS[lang]} />
                </Field>
                <Field label={c.sports}>
                  <RatingScale value={draft.sportsRating} onChange={(v) => update('sportsRating', v)} labels={RATING_LABELS[lang]} />
                </Field>
                <Field label={c.mood}>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {MOOD_OPTIONS.map((m) => (
                      <ChoiceChip
                        key={m.value}
                        selected={draft.mood === m.value}
                        onSelect={() => update('mood', m.value)}
                        className="justify-center rounded-2xl py-3"
                      >
                        <span aria-hidden>{m.emoji}</span> {m.label[lang]}
                      </ChoiceChip>
                    ))}
                  </div>
                </Field>
              </>
            )}

            {step === 3 && (
              <>
                <Field label={c.headline}>
                  <TextInput value={draft.headline} maxLength={70} placeholder={c.headlinePlaceholder} onChange={(e) => update('headline', e.target.value)} />
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {HEADLINES[draft.mood ?? 'growth'][lang].map((h) => (
                      <ChoiceChip key={h} selected={draft.headline === h} onSelect={() => update('headline', h)} className="px-3 py-1.5 text-xs">
                        {h}
                      </ChoiceChip>
                    ))}
                  </div>
                </Field>
                <Field label={c.highlight}>
                  <TextInput value={draft.highlight} maxLength={90} placeholder={c.highlightPlaceholder} onChange={(e) => update('highlight', e.target.value)} />
                </Field>
                <Field label={c.goal}>
                  <TextInput value={draft.nextGoal} maxLength={60} placeholder={c.goalPlaceholder} onChange={(e) => update('nextGoal', e.target.value)} />
                </Field>
                <Field label={c.theme}>
                  <div className="flex flex-wrap gap-3">
                    {THEME_OPTIONS.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        aria-pressed={draft.theme === t.value}
                        aria-label={t.label}
                        onClick={() => update('theme', t.value)}
                        className={cn(
                          'relative grid size-14 place-items-center rounded-2xl transition',
                          draft.theme === t.value ? 'ring-2 ring-white ring-offset-2 ring-offset-ink-900' : 'opacity-80 hover:opacity-100',
                        )}
                        style={{ background: `linear-gradient(140deg, ${t.colors[0]}, ${t.colors[1]} 60%, ${t.colors[2]})` }}
                      >
                        {draft.theme === t.value && <Check className="size-5 text-white" strokeWidth={3} />}
                      </button>
                    ))}
                  </div>
                </Field>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => setStep((s) => s - 1)} className={cn(step === 0 && 'invisible')}>
          <ArrowLeft className="size-4" /> {c.back}
        </Button>
        {step < STEPS - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)} disabled={!canContinue}>
            {c.next} <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Button onClick={submit} loading={pending} size="lg">
            <Sparkles className="size-5" /> {c.generate}
          </Button>
        )}
      </div>
    </div>
  );
}
