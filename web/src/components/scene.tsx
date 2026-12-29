"use client";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import data from "@/content/faces.json";
import { designBySlug } from "@/content/designs";
import { sceneFile } from "@/content/images";
import { useNames } from "@/lib/api";
import type { Design } from "@/lib/api/types";
import { fitNames } from "@/lib/names";

type Zone = { x: number; y: number; w: number; h: number; ink: string; accent: string };
type Face = { name: string; cx: number; cy: number; w: number; h: number; rot: number };
type Shape = "phone" | "card";
const zones = data.zones as unknown as Record<string, Record<Shape, Zone>>;
const scenes = data.scenes as unknown as Record<string, { size: [number, number]; faces: Face[] }>;
export const zoneOf = (design: string, shape: Shape) => zones[design][shape];

/** The names to show: given ones (an order or a shared list), then what the visitor typed, then the sample couple. */
export function useCouple(design: Design, given?: [string, string]): [string, string] {
  const typed = useNames();
  const [a, b] = given ?? typed;
  return a.trim() || b.trim() ? [a.trim() || "…", b.trim() || "…"] : design.names;
}

/** Live text for one invitation face. All sizes are a share of the face's width, so it scales with the picture. */
export function FaceText({ design, shape, aspect, couple, top, bottom, className = "" }: { design: Design; shape: Shape; aspect: number; couple: [string, string]; top?: string; bottom?: string[]; className?: string }) {
  const zone = zoneOf(design.slug, shape);
  const height = zone.h * aspect;
  const small = height < 50;
  const heading = top ?? design.greeting;
  const isGreeting = !top && !!design.greeting;
  const headSize = !heading ? 0 : isGreeting ? (small ? 6.4 : 8.4) : small ? 5 : 6;
  const lines = bottom ?? ["12 February 2027", design.city];
  const lineSize = small ? 3.4 : 4.1;
  const gap = small ? 1.6 : 3;
  const used = (heading ? headSize * 1.45 + gap : 0) + lines.length * lineSize * 1.6 + gap;
  const { size } = fitNames(couple, zone.w * 0.96, height - used, small ? 11 : 15);
  return (
    <div className={`absolute flex flex-col items-center justify-center text-center font-invitation ${className}`} style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%`, color: zone.ink }}>
      {heading && <p className={isGreeting ? "greeting" : "italic"} lang={isGreeting ? design.lang : undefined} style={{ fontSize: `${headSize}cqw`, lineHeight: 1.45, marginBottom: `${gap}cqw`, color: zone.accent }}>{heading}</p>}
      <p key={couple.join("|")} className="w-full font-medium motion-safe:animate-[appear_200ms_ease-out]" style={{ fontSize: `${size}cqw`, lineHeight: 1.06, letterSpacing: "-0.01em" }}>
        <span className="block">{couple[0]}</span>
        <span className="block italic" style={{ fontSize: "0.56em", lineHeight: 1.3, color: zone.accent }}>and</span>
        <span className="block">{couple[1]}</span>
      </p>
      {lines.length > 0 && <p className="font-medium" style={{ fontSize: `${lineSize}cqw`, lineHeight: 1.6, marginTop: `${gap}cqw` }}>{lines.map((l) => <span key={l} className="block">{l}</span>)}</p>}
    </div>
  );
}

const corners = (f: Face, W: number, H: number, grow: number) => {
  const a = (f.rot * Math.PI) / 180, hw = (f.w * W * grow) / 200, hh = (f.h * H * grow) / 200;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => `${(f.cx + ((x * Math.cos(a) - y * Math.sin(a)) / W) * 100).toFixed(2)}% ${(f.cy + ((x * Math.sin(a) + y * Math.cos(a)) / H) * 100).toFixed(2)}%`);
};
/** Hides text where a nearer card lies on top of it. */
const cutOut = (f: Face, W: number, H: number): CSSProperties => { const c = corners(f, W, H, f.name === "phone" ? 1.08 : 1.01); return { clipPath: `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${c.join(", ")}, ${c[0]}, 0% 0%)` }; };

const FUNCTION: Record<string, string> = { first: "Haldi", second: "Mehndi", main: "The wedding of", haldi: "Haldi", mehndi: "Mehndi", sangeet: "Sangeet", wedding: "The wedding of", reception: "Reception", sign: "Welcome to the wedding of" };
const DATE: Record<string, string[]> = { first: ["10 February"], second: ["11 February"], haldi: ["10 February"], mehndi: ["11 February"], sangeet: ["11 February"], reception: ["13 February"] };
/** Which design lies where, in the two pictures that show more than one. */
const MIXED: Record<string, Record<string, string>> = { "hero-wide": { left: "kesar", right: "bagicha", phone: "gulshan" }, "hero-mobile": { left: "kesar", right: "bagicha", phone: "gulshan" }, table: { phone: "bundi" } };

type SceneProps = { name: string; design: Design; alt: string; given?: [string, string]; date?: string; sizes: string; priority?: boolean; className?: string; children?: ReactNode };
/** A studio picture with live names on every screen, card and sign in it. */
export function Scene({ name, design, alt, given, date, sizes, priority, className = "", children }: SceneProps) {
  const scene = scenes[name];
  const couple = useCouple(design, given);
  if (!scene) return <div className={`aspect-[4/5] bg-ivory-deep ${className}`} role="img" aria-label={alt} />;
  const [W, H] = scene.size;
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: `${W} / ${H}` }}>
      <Image src={sceneFile(name)} alt={alt} fill sizes={sizes} preload={priority} quality={82} className="object-cover" />
      <div aria-hidden="true">
        {scene.faces.map((face, i) => {
          const phone = face.name === "phone" || face.name === "website" || face.name === "video";
          const on = MIXED[name]?.[face.name] ? designBySlug(MIXED[name][face.name])! : design;
          const text = (
            <div className="absolute" style={{ left: `${face.cx - face.w / 2}%`, top: `${face.cy - face.h / 2}%`, width: `${face.w}%`, height: `${face.h}%`, transform: `rotate(${face.rot}deg)`, containerType: "size" }}>
              <FaceText design={on} shape={phone ? "phone" : "card"} aspect={(face.h * H) / (face.w * W)} couple={couple} top={FUNCTION[face.name]} bottom={DATE[face.name] ?? (date ? [date] : undefined)} />
            </div>
          );
          return <div key={face.name} className="absolute inset-0">{scene.faces.slice(i + 1).reduce<ReactNode>((inner, above) => <div className="absolute inset-0" style={cutOut(above, W, H)}>{inner}</div>, text)}</div>;
        })}
      </div>
      {children}
    </div>
  );
}
