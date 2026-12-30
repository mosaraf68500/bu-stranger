import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MessageCircle, Sparkles } from 'lucide-react';
import { publicEnv } from '@/shared/config/env';
import { cn } from '@/shared/lib/cn';
import { Logo } from '@/shared/ui/logo';
import { getRecap } from '../api/recap.server';
import { RecapStudio } from '../components/recap-studio';
import { PERSONAS, type CardStyle } from '../config/options';

export async function RecapShareView({ id, style }: { id: string; style: CardStyle }) {
  const recap = await getRecap(id);
  if (!recap) notFound();

  const persona = PERSONAS[recap.persona];
  const lang = recap.language;
  const title = recap.name ? `${recap.name}: ${persona.title[lang]}` : persona.title[lang];

  return (
    <div className="mx-auto max-w-5xl px-5 py-6 lg:py-12">
      <header className="mb-8 flex items-center justify-between gap-4">
        <Link href="/">
          <Logo />
        </Link>
        <p className={cn('truncate text-sm font-semibold text-white/60', lang === 'bn' && 'font-bangla')}>
          {persona.emoji} {persona.title[lang]}
        </p>
      </header>

      <RecapStudio slug={recap.slug} year={recap.year} title={title} siteUrl={publicEnv.siteUrl} initialStyle={style} />

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/recap" className="inline-flex items-center gap-2 rounded-full glass px-5 py-3 text-sm font-semibold hover:bg-white/[0.07]">
          <Sparkles className="size-4 text-brand-300" /> Make your own
        </Link>
        <Link href="/chat" className="inline-flex items-center gap-2 rounded-full glass px-5 py-3 text-sm font-semibold hover:bg-white/[0.07]">
          <MessageCircle className="size-4 text-mint-brand" /> Talk to a stranger
        </Link>
      </div>
    </div>
  );
}

export function RecapShareSkeleton() {
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-5 py-6 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-14 lg:py-12">
      <div className="aspect-[4/5] w-full rounded-[28px] skeleton" />
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="aspect-[4/5] rounded-2xl skeleton" />
          ))}
        </div>
        <div className="h-14 w-full rounded-2xl skeleton" />
      </div>
    </div>
  );
}
