'use client';

import Link from 'next/link';
import { ArrowUpRight, MessageCircle, Mic, Sparkles, type LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { compactNumber } from '@/shared/lib/format';
import { usePresence } from '@/shared/providers/realtime-provider';
import { LiveDot } from '@/shared/ui/live-dot';

interface Feature {
  href: '/chat' | '/call' | '/recap';
  icon: LucideIcon;
  title: string;
  bn: string;
  accent: string;
  channel?: 'text' | 'voice';
  badge?: string;
}

const FEATURES: Feature[] = [
  { href: '/chat', icon: MessageCircle, title: 'Text a stranger', bn: 'অচেনা কারো সাথে চ্যাট', accent: 'from-mint-brand/35', channel: 'text' },
  { href: '/call', icon: Mic, title: 'Talk by voice', bn: 'ভয়েসে আড্ডা', accent: 'from-rose-brand/30', channel: 'voice' },
  { href: '/recap', icon: Sparkles, title: 'Year Recap 2026', bn: 'তোমার বছরের কার্ড', accent: 'from-amber-brand/35', badge: 'Trending' },
];

export function HomeDashboard() {
  const { presence, connected } = usePresence();
  const waiting = (channel: 'text' | 'voice') =>
    (presence?.waiting[`${channel}:bn`] ?? 0) + (presence?.waiting[`${channel}:en`] ?? 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-5 sm:py-8">
      {/* hero over the campus photo */}
      <section className="relative overflow-hidden rounded-[32px] border border-white/[0.08]">
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative hero photo */}
        <img src="/brand/bu-campus.jpg" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-[#002147]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-transparent" />

        <div className="relative flex flex-col gap-8 p-6 sm:p-10 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-black/30 px-3 py-1.5 text-xs font-medium text-white/80 backdrop-blur">
              <LiveDot active={connected} /> {connected ? 'Live now' : 'Connecting…'}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Meet someone <span className="text-brand">new</span>.
            </h1>
            <p className="mt-3 font-bangla text-lg text-white/70">বেনামে চ্যাট আর কথা, বাংলা বা ইংরেজিতে।</p>
          </div>

          <div className="flex gap-2.5">
            {[
              ['Online', presence?.online],
              ['Talking', presence?.inSession],
              ['Waiting', presence ? waiting('text') + waiting('voice') : undefined],
            ].map(([label, value]) => (
              <div key={label as string} className="min-w-[84px] rounded-2xl bg-black/35 px-4 py-3 backdrop-blur">
                <p className="text-2xl font-extrabold tabular-nums">{typeof value === 'number' ? compactNumber(value) : '–'}</p>
                <p className="text-[11px] text-white/55">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* actions */}
      <section className="mt-5 grid gap-4 md:grid-cols-3">
        {FEATURES.map((f) => (
          <Link
            key={f.href}
            href={f.href}
            className="group relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-ink-900/70 p-6 transition duration-300 hover:-translate-y-1 hover:border-brand-400/40"
          >
            <div className={cn('pointer-events-none absolute inset-0 bg-gradient-to-br via-transparent to-transparent', f.accent)} />
            <div className="relative flex h-full flex-col">
              <div className="flex items-start justify-between">
                <span className={cn('grid size-12 place-items-center rounded-2xl', f.href === '/recap' ? 'bg-brand text-ink-950' : 'bg-white/10')}>
                  <f.icon className="size-6" />
                </span>
                {f.channel && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-medium text-white/70">
                    <span className="size-1.5 rounded-full bg-emerald-400" /> {waiting(f.channel)} waiting
                  </span>
                )}
                {f.badge && (
                  <span className="rounded-full bg-amber-300/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-200">
                    {f.badge}
                  </span>
                )}
              </div>
              <h2 className="mt-10 text-2xl font-extrabold tracking-tight">{f.title}</h2>
              <p className="mt-1 flex items-center justify-between font-bangla text-sm text-white/55">
                {f.bn}
                <ArrowUpRight className="size-5 text-white/40 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-300" />
              </p>
            </div>
          </Link>
        ))}
      </section>

      <p className="mt-6 text-center text-xs text-white/35">Matched by language · No account · Messages are never saved</p>
    </div>
  );
}
