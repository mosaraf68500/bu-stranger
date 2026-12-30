import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getRecap } from '@/modules/recap/api/recap.server';
import { CARD_STYLES, HEADLINES, PERSONAS, type CardStyle } from '@/modules/recap/config/options';
import { RecapShareSkeleton, RecapShareView } from '@/modules/recap/views/recap-share-view';

type Props = PageProps<'/r/[id]'>;

const parseStyle = (value: string | string[] | undefined): CardStyle =>
  CARD_STYLES.find((s) => s.value === value)?.value ?? 'poster';

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const recap = await getRecap(id);
  if (!recap) return { title: 'Recap not found' };

  const style = parseStyle(query.style);
  const persona = PERSONAS[recap.persona];
  const lang = recap.language;
  const headline = recap.headline || HEADLINES[recap.mood][lang][0];
  const who = recap.name ? `${recap.name} · ` : '';
  const title = `${who}${recap.year}: ${style === 'poster' ? headline : persona.title[lang]} ${persona.emoji}`;
  const description = lang === 'bn' ? 'তোমার বছরের কার্ড বানাও ১ মিনিটে।' : 'Make your own Year Recap card in 1 minute.';
  const image = `/api/recap/${recap.slug}/image?format=og&style=${style}`;

  return {
    title,
    description,
    alternates: { canonical: `/r/${recap.slug}` },
    openGraph: { title, description, type: 'article', images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

async function RecapContent({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <RecapShareView id={id} style={parseStyle(query.style)} />;
}

export default function RecapSharePage({ params, searchParams }: Props) {
  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 size-[520px] rounded-full bg-[#002147] blur-[120px]" />
        <div className="absolute -right-40 bottom-0 size-[460px] rounded-full bg-amber-brand/10 blur-[140px]" />
      </div>
      <div className="relative">
        <Suspense fallback={<RecapShareSkeleton />}>
          <RecapContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
