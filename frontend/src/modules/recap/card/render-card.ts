import 'server-only';
import { join } from 'node:path';
import { createCanvas, GlobalFonts, loadImage, type Image, type SKRSContext2D } from '@napi-rs/canvas';
import { localizeNumber } from '@/shared/lib/format';
import { CARD_SIZES, type CardFormat, type Recap } from '../api/types';
import {
  CARD_COPY,
  HEADLINES,
  PERSONAS,
  moodMeta,
  roleMeta,
  themeMeta,
  type CardLanguage,
  type CardStyle,
} from '../config/options';
import { sceneFor, type Illustration } from './scenes';

/*
 * Share-card renderer built on Skia (@napi-rs/canvas). Skia shapes text with HarfBuzz, which is
 * required for Bangla: vowel signs and conjuncts (e.g. জ্ঞান, শিকারি) render incorrectly in Satori/next-og.
 */

const ASSETS = join(process.cwd(), 'assets');
const FONT_DIR = join(ASSETS, 'fonts');
GlobalFonts.registerFromPath(join(FONT_DIR, 'Jakarta-500.ttf'), 'CardLatin');
GlobalFonts.registerFromPath(join(FONT_DIR, 'Jakarta-800.ttf'), 'CardLatin');
GlobalFonts.registerFromPath(join(FONT_DIR, 'HindSiliguri-500.ttf'), 'CardBangla');
GlobalFonts.registerFromPath(join(FONT_DIR, 'HindSiliguri-700.ttf'), 'CardBangla');
GlobalFonts.registerFromPath(join(FONT_DIR, 'NotoColorEmoji.ttf'), 'CardEmoji');

const GOLD = '#ffb606';
const NAVY = '#002147';

type Ctx = SKRSContext2D;

/* ---------- assets ---------- */

const imageCache = new Map<string, Promise<Image>>();
const loadAsset = (file: string) => {
  let img = imageCache.get(file);
  if (!img) {
    img = loadImage(join(ASSETS, file));
    imageCache.set(file, img);
  }
  return img;
};
const illustration = (name: Illustration) => loadAsset(join('illustrations', `${name}.svg`));

/* ---------- drawing helpers ---------- */

const font = (weight: 500 | 800, size: number, lang: CardLanguage) => {
  const families = lang === 'bn' ? 'CardBangla, CardLatin' : 'CardLatin, CardBangla';
  return `${weight === 800 ? 'bold' : '500'} ${size}px ${families}, CardEmoji`;
};

function rgba(hex: string, alpha: number) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function glow(ctx: Ctx, x: number, y: number, radius: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** Greedy word wrap with an ellipsis on the last allowed line. */
function wrap(ctx: Ctx, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) current = candidate;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines.map((l) => fit(ctx, l, maxWidth));
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = fit(ctx, `${kept[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`, maxWidth);
  return kept;
}

/** Truncates a single line with an ellipsis so it fits maxWidth. */
function fit(ctx: Ctx, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = Array.from(text);
  while (chars.length > 1 && ctx.measureText(`${chars.join('')}…`).width > maxWidth) chars.pop();
  return `${chars.join('').trimEnd()}…`;
}

/** Biggest size from `sizes` whose wrapped text fits in maxLines and maxHeight. */
function fitBlock(ctx: Ctx, text: string, sizes: number[], maxWidth: number, maxLines: number, maxHeight: number, lang: CardLanguage) {
  for (const size of sizes) {
    ctx.font = font(800, size, lang);
    const words = text.split(/\s+/).filter(Boolean);
    let lines = 1;
    let current = '';
    let overflow = false;
    for (const word of words) {
      if (ctx.measureText(word).width > maxWidth) overflow = true;
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines++;
        current = word;
      } else current = candidate;
    }
    if (!overflow && lines <= maxLines && lines * size * 1.12 <= maxHeight) {
      return { size, lines: wrap(ctx, text, maxWidth, maxLines) };
    }
  }
  const size = sizes[sizes.length - 1]!;
  ctx.font = font(800, size, lang);
  return { size, lines: wrap(ctx, text, maxWidth, maxLines) };
}

function drawLines(ctx: Ctx, lines: string[], x: number, y: number, lineHeight: number) {
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

async function drawIllustration(ctx: Ctx, name: Illustration, cx: number, cy: number, size: number, rotateDeg = 0) {
  const img = await illustration(name);
  ctx.save();
  ctx.translate(cx, cy);
  if (rotateDeg) ctx.rotate((rotateDeg * Math.PI) / 180);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = size * 0.12;
  ctx.shadowOffsetY = size * 0.04;
  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/** Person in the middle with a glowing halo, props floating around. */
async function drawScene(ctx: Ctx, recap: Recap, cx: number, cy: number, heroSize: number, accent: string) {
  const scene = sceneFor(recap);
  glow(ctx, cx, cy, heroSize * 0.85, accent, 0.4);
  ctx.beginPath();
  ctx.arc(cx, cy, heroSize * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const spots = [
    { dx: -0.62, dy: -0.34, s: 0.3, r: -12 },
    { dx: 0.62, dy: -0.42, s: 0.26, r: 10 },
    { dx: 0.58, dy: 0.36, s: 0.24, r: 0 },
  ];
  for (const [i, prop] of scene.props.entries()) {
    const spot = spots[i];
    if (spot) await drawIllustration(ctx, prop, cx + spot.dx * heroSize, cy + spot.dy * heroSize, heroSize * spot.s, spot.r);
  }
  await drawIllustration(ctx, scene.hero, cx, cy, heroSize * 0.82);
}

async function background(ctx: Ctx, w: number, h: number, colors: [string, string, string]) {
  const [c0, c1, c2] = colors;
  const g = ctx.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, c0);
  g.addColorStop(0.45, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w + 40, -80, Math.max(w, h) * 0.6, c2, 0.32);
  glow(ctx, -120, h + 120, Math.max(w, h) * 0.6, c1, 0.9);

  // University of Barishal logo as a faint watermark
  const logo = await loadAsset('bu-logo.png');
  const size = Math.min(w, h) * 0.85;
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.drawImage(logo, w - size * 0.72, h - size * 0.78, size, size);
  ctx.restore();
}

function brand(ctx: Ctx, right: number, top: number) {
  ctx.font = font(800, 28, 'en');
  const label = 'BU Stranger';
  const textWidth = ctx.measureText(label).width;
  const markX = right - textWidth - 58;
  const g = ctx.createLinearGradient(markX, top, markX + 44, top + 44);
  g.addColorStop(0, '#ffc533');
  g.addColorStop(1, '#f85a40');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(markX, top, 44, 44, 14);
  ctx.fill();
  box(ctx, markX + 11, top + 12, 22, 16, 5, NAVY);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, right - textWidth, top + 23);
  ctx.textBaseline = 'top';
}

function header(ctx: Ctx, recap: Recap, W: number, P: number) {
  const lang = recap.language;
  const t = CARD_COPY[lang];
  ctx.font = font(800, 26, lang);
  const pill = `${t.myYear} ${localizeNumber(recap.year, lang)}`;
  const pillW = ctx.measureText(pill).width + 52;
  box(ctx, P, P, pillW, 64, 32, 'rgba(255,255,255,0.12)');
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(pill, P + 26, P + 33);
  ctx.textBaseline = 'top';
  brand(ctx, W - P, P + 10);
}

function footer(ctx: Ctx, recap: Recap, host: string, W: number, H: number, P: number) {
  const lang = recap.language;
  ctx.font = font(500, 26, lang);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(`${CARD_COPY[lang].cta} → ${host}`, P, H - P - 32);
  const tag = `#MyYear${recap.year}`;
  ctx.font = font(500, 26, 'en');
  ctx.fillText(tag, W - P - ctx.measureText(tag).width, H - P - 32);
}

function scoreBadge(ctx: Ctx, recap: Recap, cx: number, cy: number, r: number) {
  const lang = recap.language;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 10, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * recap.score) / 100);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = NAVY;
  ctx.font = font(800, r * 0.78, lang);
  ctx.fillText(localizeNumber(recap.score, lang), cx, cy - r * 0.52);
  ctx.font = font(800, r * 0.21, lang);
  ctx.globalAlpha = 0.65;
  ctx.fillText(CARD_COPY[lang].score, cx, cy + r * 0.3);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

const headlineFor = (recap: Recap) => recap.headline?.trim() || HEADLINES[recap.mood][recap.language][0]!;

/* ---------- layouts ---------- */

/** Big headline + mood illustration. The default share post. */
async function drawPoster(ctx: Ctx, recap: Recap, host: string) {
  const { width: W, height: H } = CARD_SIZES.story;
  const P = 72;
  const inner = W - P * 2;
  const lang = recap.language;
  const theme = themeMeta(recap.theme);
  const persona = PERSONAS[recap.persona];

  await background(ctx, W, H, theme.colors);
  header(ctx, recap, W, P);

  // headline
  let y = 182;
  const { size, lines } = fitBlock(ctx, headlineFor(recap), [96, 86, 76, 66, 58], inner, 3, 300, lang);
  ctx.font = font(800, size, lang);
  ctx.fillStyle = '#fff';
  y = drawLines(ctx, lines, P, y, size * 1.12);

  // illustration fills the space between the headline and the bottom panel
  const panelH = 196;
  const panelY = H - P - 56 - panelH;
  const zoneTop = y + 16;
  const zoneH = panelY - 24 - zoneTop;
  const heroSize = Math.min(600, zoneH * 1.05);
  await drawScene(ctx, recap, W / 2, zoneTop + zoneH / 2, heroSize, theme.colors[2]);

  // bottom panel: who + persona + score
  box(ctx, P, panelY, inner, panelH, 40, 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.14)');
  const r = 80;
  scoreBadge(ctx, recap, W - P - 30 - r, panelY + panelH / 2, r);
  const textW = inner - 60 - r * 2 - 30;
  let ty = panelY + 36;
  if (recap.name) {
    ctx.font = font(500, 32, lang);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(fit(ctx, recap.name, textW), P + 32, ty);
    ty += 48;
  } else ty += 16;
  const title = fitBlock(ctx, `${persona.title[lang]}`, [54, 48, 42, 36], textW, 1, 60, lang);
  ctx.font = font(800, title.size, lang);
  ctx.fillStyle = GOLD;
  ctx.fillText(title.lines[0]!, P + 32, ty);
  ty += title.size * 1.15;
  ctx.font = font(500, 26, lang);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(fit(ctx, `${moodMeta(recap.mood).label[lang]} · ${roleMeta(recap.role).label[lang]}`, textW), P + 32, ty);

  footer(ctx, recap, host, W, H, P);
}

/** Illustration-first card with the persona as the hero text. */
async function drawSpotlight(ctx: Ctx, recap: Recap, host: string) {
  const { width: W, height: H } = CARD_SIZES.story;
  const P = 72;
  const inner = W - P * 2;
  const lang = recap.language;
  const theme = themeMeta(recap.theme);
  const persona = PERSONAS[recap.persona];
  const mood = moodMeta(recap.mood);

  await background(ctx, W, H, theme.colors);
  header(ctx, recap, W, P);
  await drawScene(ctx, recap, W / 2, 540, 640, theme.colors[2]);

  let y = 880;
  ctx.textAlign = 'center';
  if (recap.name) {
    ctx.font = font(500, 38, lang);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(fit(ctx, recap.name, inner), W / 2, y);
    y += 58;
  }
  const title = fitBlock(ctx, persona.title[lang], [104, 92, 80, 68], inner, 2, 200, lang);
  ctx.font = font(800, title.size, lang);
  ctx.fillStyle = '#fff';
  y = drawLines(ctx, title.lines, W / 2, y, title.size * 1.1);
  ctx.font = font(500, 32, lang);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  y = drawLines(ctx, wrap(ctx, persona.line[lang], inner - 40, 2), W / 2, y + 6, 46);

  // mood + score chip
  const chip = `${mood.label[lang]}   ·   ${CARD_COPY[lang].score} ${localizeNumber(recap.score, lang)}`;
  ctx.font = font(800, 30, lang);
  const chipW = Math.min(inner, ctx.measureText(chip).width + 64);
  box(ctx, (W - chipW) / 2, y + 18, chipW, 68, 34, GOLD);
  ctx.fillStyle = NAVY;
  ctx.textBaseline = 'middle';
  ctx.fillText(fit(ctx, chip, chipW - 48), W / 2, y + 53);
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  footer(ctx, recap, host, W, H, P);
}

/** Detailed card with every answer. */
async function drawStats(ctx: Ctx, recap: Recap, host: string) {
  const { width: W, height: H } = CARD_SIZES.story;
  const P = 72;
  const inner = W - P * 2;
  const lang = recap.language;
  const t = CARD_COPY[lang];
  const theme = themeMeta(recap.theme);
  const persona = PERSONAS[recap.persona];
  const mood = moodMeta(recap.mood);
  const role = roleMeta(recap.role);

  await background(ctx, W, H, theme.colors);
  header(ctx, recap, W, P);

  const rowH = 204;
  const tileH = 122;
  const extrasLineH = 54;
  const footerY = H - P - 32;
  const extras: [string, string][] = [];
  if (recap.skill) extras.push([t.skill, recap.skill]);
  if (recap.highlight) extras.push([t.highlight, `“${recap.highlight}”`]);
  if (recap.nextGoal) extras.push([`${localizeNumber(recap.year + 1, lang)} ${t.goal}`, recap.nextGoal]);

  ctx.font = font(500, 32, lang);
  const taglineLines = wrap(ctx, persona.line[lang], inner, 2);
  const fixed = (recap.name ? 66 : 0) + 8 + taglineLines.length * 46 + 30 + rowH + 24 + tileH * 2 + 24 + 30 + extras.length * extrasLineH;
  const title = fitBlock(ctx, persona.title[lang], [100, 92, 84, 76, 68, 60, 54], inner, 2, footerY - 20 - 190 - fixed, lang);

  let y = 190;
  if (recap.name) {
    ctx.font = font(500, 44, lang);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(fit(ctx, recap.name, inner), P, y);
    y += 66;
  }
  ctx.font = font(800, title.size, lang);
  ctx.fillStyle = '#fff';
  y = drawLines(ctx, title.lines, P, y, title.size * 1.12) + 8;
  ctx.font = font(500, 32, lang);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  y = drawLines(ctx, taglineLines, P, y, 46) + 30;

  // score + mood (with the mood's person)
  box(ctx, P, y, 400, rowH, 36, '#ffffff');
  ctx.fillStyle = NAVY;
  ctx.font = font(800, 24, lang);
  ctx.fillText(t.score.toUpperCase(), P + 34, y + 34);
  ctx.font = font(800, 124, lang);
  const score = localizeNumber(recap.score, lang);
  ctx.fillText(score, P + 30, y + 66);
  const scoreW = ctx.measureText(score).width;
  ctx.font = font(800, 36, lang);
  ctx.globalAlpha = 0.5;
  ctx.fillText(`/${localizeNumber(100, lang)}`, P + 40 + scoreW, y + 140);
  ctx.globalAlpha = 1;

  const moodX = P + 424;
  const moodW = inner - 424;
  box(ctx, moodX, y, moodW, rowH, 36, 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.16)');
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(moodX, y, moodW, rowH, 36);
  ctx.clip();
  await drawIllustration(ctx, sceneFor(recap).hero, moodX + moodW - 110, y + rowH / 2 + 12, 210);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = font(500, 24, lang);
  ctx.fillText(t.mood.toUpperCase(), moodX + 32, y + 32);
  ctx.fillStyle = '#fff';
  const moodText = fitBlock(ctx, mood.label[lang], [38, 34, 30, 26], moodW - 236, 2, 100, lang);
  ctx.font = font(800, moodText.size, lang);
  drawLines(ctx, moodText.lines, moodX + 32, y + 92, moodText.size * 1.25);
  y += rowH + 24;

  const tileW = (inner - 24) / 2;
  const ratingBars = (x: number, ty: number, value: number) => {
    for (let i = 0; i < 5; i++) box(ctx, x + i * 58, ty, 48, 14, 7, i < value ? GOLD : 'rgba(255,255,255,0.22)');
  };
  const textTile = (text: string) => (x: number, ty: number) => {
    ctx.font = font(800, 34, lang);
    ctx.fillText(fit(ctx, text, tileW - 60), x, ty);
  };
  const tiles: { label: string; draw: (x: number, ty: number) => void }[] = [
    { label: t.role, draw: textTile(`${role.emoji} ${role.label[lang]}`) },
    { label: t.days, draw: textTile(recap.dailyFocus) },
    { label: t.study, draw: (x, ty) => ratingBars(x, ty + 16, recap.studyRating) },
    { label: t.sports, draw: (x, ty) => ratingBars(x, ty + 16, recap.sportsRating) },
  ];
  tiles.forEach((tile, i) => {
    const x = P + (i % 2) * (tileW + 24);
    const ty = y + Math.floor(i / 2) * (tileH + 24);
    box(ctx, x, ty, tileW, tileH, 32, 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.16)');
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = font(500, 24, lang);
    ctx.fillText(tile.label.toUpperCase(), x + 30, ty + 26);
    ctx.fillStyle = '#fff';
    tile.draw(x + 30, ty + 62);
  });
  y += tileH * 2 + 24 + 30;

  for (const [label, value] of extras) {
    ctx.font = font(500, 30, lang);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    const prefix = `${label}:  `;
    ctx.fillText(prefix, P, y);
    const offset = ctx.measureText(prefix).width;
    ctx.font = font(800, 30, lang);
    ctx.fillStyle = '#fff';
    ctx.fillText(fit(ctx, value, inner - offset), P + offset, y);
    y += extrasLineH;
  }

  // fill leftover space (when optional answers were skipped) with the mood scene
  const leftover = footerY - 30 - y;
  if (leftover > 220) {
    const size = Math.min(400, leftover * 0.95);
    await drawScene(ctx, recap, W / 2, y + leftover / 2, size, theme.colors[2]);
  }

  footer(ctx, recap, host, W, H, P);
}

/** 1200×630 link preview for Facebook/WhatsApp. */
async function drawOg(ctx: Ctx, recap: Recap, host: string, style: CardStyle) {
  const { width: W, height: H } = CARD_SIZES.og;
  const P = 60;
  const lang = recap.language;
  const theme = themeMeta(recap.theme);
  const persona = PERSONAS[recap.persona];
  const leftW = 640;

  await background(ctx, W, H, theme.colors);
  await drawScene(ctx, recap, W - 300, H / 2 + 10, 390, theme.colors[2]);
  brand(ctx, P + 210, P);

  const main = style === 'poster' ? headlineFor(recap) : persona.title[lang];
  const kicker = `${recap.name ? `${recap.name} · ` : ''}${CARD_COPY[lang].myYear} ${localizeNumber(recap.year, lang)}`;
  const block = fitBlock(ctx, main, [76, 66, 58, 50], leftW, 3, 270, lang);
  const blockH = 50 + block.lines.length * block.size * 1.1 + 60;
  let y = (H - blockH) / 2 + 20;

  ctx.font = font(800, 30, lang);
  ctx.fillStyle = GOLD;
  ctx.fillText(fit(ctx, kicker, leftW), P, y);
  y += 50;
  ctx.font = font(800, block.size, lang);
  ctx.fillStyle = '#fff';
  y = drawLines(ctx, block.lines, P, y, block.size * 1.1);
  ctx.font = font(500, 28, lang);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  const sub = style === 'poster' ? persona.title[lang] : persona.line[lang];
  ctx.fillText(fit(ctx, `${sub} · ${CARD_COPY[lang].score} ${localizeNumber(recap.score, lang)}`, leftW), P, y + 14);

  ctx.font = font(500, 24, lang);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(`${CARD_COPY[lang].cta} ${host}`, P, H - P - 26);
}

export async function renderRecapCard(recap: Recap, format: CardFormat, host: string, style: CardStyle = 'poster'): Promise<Buffer> {
  const { width, height } = CARD_SIZES[format];
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'top';
  if (format === 'og') await drawOg(ctx, recap, host, style);
  else if (style === 'stats') await drawStats(ctx, recap, host);
  else if (style === 'spotlight') await drawSpotlight(ctx, recap, host);
  else await drawPoster(ctx, recap, host);
  return canvas.encode('png');
}
