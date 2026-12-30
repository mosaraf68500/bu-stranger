'use client';

import { useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { CARD_STYLES, type CardStyle } from '../config/options';
import { ShareActions } from './share-actions';

interface RecapStudioProps {
  slug: string;
  year: number;
  title: string;
  siteUrl: string;
  initialStyle: CardStyle;
}

const imageUrl = (slug: string, style: CardStyle) => `/api/recap/${slug}/image?format=story&style=${style}`;

/** Card preview + style picker + share buttons. Each style is a different post design. */
export function RecapStudio({ slug, year, title, siteUrl, initialStyle }: RecapStudioProps) {
  const [style, setStyle] = useState<CardStyle>(initialStyle);
  const current = imageUrl(slug, style);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,440px)_1fr] lg:items-start lg:gap-14">
      <div className="relative">
        <div className="absolute -inset-8 rounded-[48px] bg-brand opacity-20 blur-3xl" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG, already optimised */}
        <img
          key={current}
          src={current}
          alt={`${title}: ${year} recap card`}
          width={1080}
          height={1350}
          className="relative aspect-[4/5] w-full rounded-[28px] border border-white/10 bg-ink-900 shadow-2xl"
        />
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/45">Pick a style</p>
        <div className="mt-3 grid grid-cols-3 gap-3" role="radiogroup" aria-label="Card style">
          {CARD_STYLES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={style === s.value}
              onClick={() => setStyle(s.value)}
              className={cn(
                'group overflow-hidden rounded-2xl border p-1.5 text-left transition',
                style === s.value ? 'border-brand-400 bg-brand-500/10' : 'border-white/10 hover:border-white/30',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail of a generated PNG */}
              <img src={imageUrl(slug, s.value)} alt="" loading="lazy" className="aspect-[4/5] w-full rounded-xl bg-ink-900 object-cover" />
              <span className="mt-1.5 block px-1 text-xs font-semibold">{s.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-6">
          <ShareActions
            shareUrl={`${siteUrl}/r/${slug}?style=${style}`}
            imageUrl={current}
            title={title}
            fileName={`my-${year}-recap-${style}.png`}
          />
        </div>
      </div>
    </div>
  );
}
