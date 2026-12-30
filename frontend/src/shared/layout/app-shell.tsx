'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { compactNumber } from '@/shared/lib/format';
import { usePresence } from '@/shared/providers/realtime-provider';
import { LiveDot } from '@/shared/ui/live-dot';
import { Logo } from '@/shared/ui/logo';
import { NAV_ITEMS } from './nav-items';

function OnlinePill({ className }: { className?: string }) {
  const { presence, connected } = usePresence();
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full glass px-3 py-1.5 text-xs font-medium text-white/80', className)}>
      <LiveDot active={connected} />
      {connected && presence ? `${compactNumber(presence.online)} online` : 'Connecting…'}
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <div className="relative flex h-dvh overflow-hidden bg-ink-950">
      {/* ambient background: BU colours + a faint university logo watermark */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 size-[520px] rounded-full bg-[#002147] blur-[120px]" />
        <div className="absolute -right-40 top-1/3 size-[460px] rounded-full bg-amber-brand/[0.08] blur-[140px]" />
        <div className="absolute bottom-[-200px] left-1/3 size-[420px] rounded-full bg-mint-brand/[0.08] blur-[140px]" />
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative watermark */}
        <img src="/brand/bu-logo.png" alt="" className="absolute -bottom-24 -right-24 w-[560px] opacity-[0.035] grayscale" />
      </div>

      {/* desktop sidebar */}
      <aside className="relative z-10 hidden w-[260px] shrink-0 flex-col border-r border-white/[0.06] bg-ink-900/60 px-4 py-6 backdrop-blur-xl lg:flex">
        <Link href="/" className="px-2">
          <Logo />
        </Link>

        <nav className="mt-10 flex flex-col gap-1" aria-label="Main">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/35">Explore</p>
          {NAV_ITEMS.map(({ href, label, icon: Icon, badge }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive(href) ? 'bg-white/[0.08] text-white' : 'text-white/60 hover:bg-white/[0.04] hover:text-white',
              )}
            >
              <Icon className={cn('size-[18px]', isActive(href) ? 'text-brand-300' : 'text-white/45 group-hover:text-white/80')} />
              {label}
              {badge && (
                <span className="ml-auto rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase text-ink-950">
                  {badge}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div className="mt-auto space-y-4">
          <div className="flex items-center gap-3 rounded-2xl glass p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- small static logo */}
            <img src="/brand/bu-logo.png" alt="University of Barishal logo" className="size-10 rounded-xl bg-white p-1" />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-semibold">
                <ShieldCheck className="size-3.5 text-emerald-300" /> 100% anonymous
              </p>
              <p className="mt-0.5 text-[10px] leading-snug text-white/40">Unofficial student project, not run by the University of Barishal</p>
            </div>
          </div>
          <OnlinePill className="w-full justify-center" />
        </div>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* mobile top bar */}
        <header className="flex items-center justify-between border-b border-white/[0.06] bg-ink-900/70 px-4 py-3 backdrop-blur-xl lg:hidden">
          <Link href="/">
            <Logo />
          </Link>
          <OnlinePill />
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto pb-[76px] lg:pb-0">{children}</main>

        {/* mobile tab bar */}
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-white/[0.06] bg-ink-900/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
        >
          {NAV_ITEMS.map(({ href, short, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium',
                isActive(href) ? 'text-white' : 'text-white/45',
              )}
            >
              <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-colors', isActive(href) && 'bg-white/10')}>
                <Icon className="size-[18px]" />
              </span>
              {short}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
