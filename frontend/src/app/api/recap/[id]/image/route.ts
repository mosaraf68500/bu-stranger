import type { NextRequest } from 'next/server';
import { siteHost } from '@/shared/config/env';
import { getRecap } from '@/modules/recap/api/recap.server';
import type { CardFormat } from '@/modules/recap/api/types';
import { CARD_STYLES, type CardStyle } from '@/modules/recap/config/options';
import { renderRecapCard } from '@/modules/recap/card/render-card';

/** GET /api/recap/:id/image?format=story|og&style=poster|spotlight|stats[&download=1] → PNG share card. */
export async function GET(request: NextRequest, ctx: RouteContext<'/api/recap/[id]/image'>) {
  const { id } = await ctx.params;
  const recap = await getRecap(id);
  if (!recap) return new Response('Not found', { status: 404 });

  const params = request.nextUrl.searchParams;
  const format: CardFormat = params.get('format') === 'og' ? 'og' : 'story';
  const requested = params.get('style');
  const style: CardStyle = CARD_STYLES.some((s) => s.value === requested) ? (requested as CardStyle) : 'poster';
  const png = await renderRecapCard(recap, format, siteHost, style);

  const headers = new Headers({
    'Content-Type': 'image/png',
    // Recaps never change after creation.
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
  if (params.get('download') === '1') {
    headers.set('Content-Disposition', `attachment; filename="my-${recap.year}-recap-${style}-${recap.slug}.png"`);
  }
  return new Response(new Uint8Array(png), { headers });
}
