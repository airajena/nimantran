import data from "@/content/faces.json";
import { faceFile } from "@/content/images";
import type { Design } from "@/lib/api/types";
import { fitNames } from "./names";

type Zone = { x: number; y: number; w: number; h: number; ink: string; accent: string };
export type CardWords = { heading: string; names: [string, string]; lines: string[] };
export type CardShape = "card" | "phone";
export const cardSize: Record<CardShape, [number, number]> = { card: [1080, 1512], phone: [1080, 2340] };

const loadImage = (src: string) => new Promise<HTMLImageElement>((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => fail(new Error("The picture did not load.")); i.src = src; });
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []; let line = "";
  for (const word of text.split(" ")) { const next = line ? `${line} ${word}` : word; if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next; }
  return [...lines, line];
}
/** Draws a design with live words into a canvas, so that it can be saved as a picture. Nothing is sent anywhere. */
export async function drawCard(canvas: HTMLCanvasElement, design: Design, colour: string | undefined, shape: CardShape, words: CardWords, stillWanted: () => boolean) {
  const [W, H] = cardSize[shape], zone = (data.zones as unknown as Record<string, Record<CardShape, Zone>>)[design.slug][shape];
  const face = getComputedStyle(document.documentElement).getPropertyValue("--font-invitation");
  const pen = (size: number, italic = false) => `${italic ? "italic " : ""}500 ${size}px ${face}`;
  const all = [words.heading, ...words.names, ...words.lines].join(" ");
  const [picture] = await Promise.all([loadImage(`/_next/image?url=${encodeURIComponent(faceFile(design.slug, shape, colour))}&w=${W}&q=82`), document.fonts.load(pen(60), all), document.fonts.load(pen(60, true), all)]);
  if (!stillWanted()) return;
  const ctx = canvas.getContext("2d")!;
  canvas.width = W; canvas.height = H; ctx.drawImage(picture, 0, 0, W, H);
  const unit = W / 100, height = (zone.h * H) / W, small = height < 50, gap = small ? 1.8 : 3.4;
  const head = small ? 5.4 : 7, line = small ? 3.8 : 4.4, lines = words.lines.filter(Boolean);
  const { size } = fitNames(words.names, zone.w * 0.94, height - head * 1.4 - gap * 2 - lines.length * line * 1.55, small ? 11 : 15);
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  const rows: { text: string; size: number; italic: boolean; colour: string; lead: number; after?: number }[] = [{ text: words.heading, size: head, italic: true, colour: zone.accent, lead: 1.4, after: gap }];
  ctx.font = pen(size * unit);
  words.names.forEach((name, i) => {
    if (i) rows.push({ text: "and", size: size * 0.56, italic: true, colour: zone.accent, lead: 1.3 });
    for (const text of wrap(ctx, name, zone.w * 0.96 * unit)) rows.push({ text, size, italic: false, colour: zone.ink, lead: 1.06 });
  });
  rows[rows.length - 1].after = gap;
  for (const text of lines) rows.push({ text, size: line, italic: false, colour: zone.ink, lead: 1.55 });
  const total = rows.reduce((a, r) => a + r.size * r.lead + (r.after ?? 0), 0);
  const x = ((zone.x + zone.w / 2) / 100) * W;
  let y = ((zone.y + zone.h / 2) / 100) * H - (total * unit) / 2;
  for (const r of rows) {
    ctx.font = pen(r.size * unit, r.italic); ctx.fillStyle = r.colour;
    ctx.fillText(r.text, x, y + (r.size * r.lead * 0.5 + r.size * 0.3) * unit, zone.w * unit); y += (r.size * r.lead + (r.after ?? 0)) * unit;
  }
}
