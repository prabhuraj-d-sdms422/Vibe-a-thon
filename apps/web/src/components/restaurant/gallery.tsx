"use client";

import type { ReactNode } from "react";

import { useMessages } from "@/lib/i18n";
import { restaurantMessages, type PhotoId } from "@/lib/i18n/messages/restaurant";
import { cn } from "@/lib/utils";

function DiningRoom() {
  return (
    <>
      <rect width="320" height="180" fill="var(--laminate)" />
      <rect y="132" width="320" height="48" fill="var(--seated-tint)" />
      {[34, 130, 226].map((x) => (
        <g key={x}>
          <path d={`M${x} 112 V44 a30 30 0 0 1 60 0 V112 Z`} fill="var(--bottle)" />
          <circle cx={x + 44} cy="46" r="7" fill="var(--brass-tint)" opacity="0.9" />
          <path d={`M${x + 30} 14 V112 M${x} 70 H${x + 60}`} stroke="var(--card)" strokeWidth="3" />
          <rect x={x - 4} y="112" width="68" height="5" rx="2" fill="var(--card)" />
        </g>
      ))}
      {[112, 208].map((x) => (
        <g key={x}>
          <path d={`M${x} 0 V30`} stroke="var(--ink)" strokeWidth="1.5" />
          <path d={`M${x - 10} 40 a10 10 0 0 1 20 0 Z`} fill="var(--brass)" />
        </g>
      ))}
      {[64, 160, 256].map((x) => (
        <g key={x}>
          <rect x={x - 32} y="126" width="64" height="6" rx="2" fill="var(--card)" />
          <rect x={x - 2} y="132" width="4" height="26" fill="var(--ink)" />
          <rect x={x - 46} y="120" width="10" height="36" rx="3" fill="var(--brass)" />
          <rect x={x + 36} y="120" width="10" height="36" rx="3" fill="var(--brass)" />
          <circle cx={x - 10} cy="122" r="3" fill="var(--slate)" />
          <circle cx={x + 12} cy="122" r="3" fill="var(--slate)" />
        </g>
      ))}
    </>
  );
}

function WoodOven() {
  return (
    <>
      <rect width="160" height="120" fill="var(--brass-tint)" />
      <rect x="72" y="10" width="16" height="26" fill="var(--slate)" />
      <path d="M22 92 A58 58 0 0 1 138 92 Z" fill="var(--slate)" />
      <path d="M30 92 A50 50 0 0 1 130 92" fill="none" stroke="var(--laminate)" strokeWidth="2" opacity="0.5" />
      <path d="M54 92 A26 26 0 0 1 106 92 Z" fill="var(--ink)" />
      <path d="M66 92 C62 80 72 76 70 66 C80 72 86 80 84 92 Z" fill="var(--brass)" />
      <path d="M78 92 C76 84 84 80 84 74 C92 80 94 86 92 92 Z" fill="var(--brass-tint)" />
      <rect x="10" y="92" width="140" height="28" fill="var(--ink)" />
      <rect x="10" y="92" width="140" height="4" fill="var(--brass)" />
    </>
  );
}

function TandooriPrawns() {
  return (
    <>
      <rect width="160" height="120" fill="var(--bottle)" />
      <circle cx="80" cy="60" r="48" fill="var(--card)" />
      <circle cx="80" cy="60" r="38" fill="none" stroke="var(--laminate)" strokeWidth="2" />
      {[
        "M58 50 a13 13 0 1 0 16 -4",
        "M80 66 a13 13 0 1 0 16 -4",
        "M62 74 a11 11 0 1 1 -4 -14",
      ].map((d) => (
        <path key={d} d={d} fill="none" stroke="var(--brass)" strokeWidth="8" strokeLinecap="round" />
      ))}
      <path d="M100 40 a12 12 0 0 1 12 12 h-12 Z" fill="var(--brass-tint)" stroke="var(--brass)" strokeWidth="1.5" />
      {[
        [70, 44],
        [92, 52],
        [86, 82],
        [58, 62],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.5" fill="var(--bottle)" />
      ))}
    </>
  );
}

function BarAtNight() {
  const bottles: ReadonlyArray<[number, number, string]> = [
    [22, 18, "var(--bottle)"],
    [36, 22, "var(--brass)"],
    [50, 16, "var(--seated-tint)"],
    [64, 20, "var(--slate)"],
    [96, 22, "var(--brass)"],
    [110, 16, "var(--bottle)"],
    [124, 20, "var(--seated-tint)"],
    [138, 18, "var(--brass)"],
  ];
  return (
    <>
      <rect width="160" height="120" fill="var(--ink)" />
      <circle cx="80" cy="22" r="22" fill="var(--brass)" opacity="0.18" />
      <path d="M80 0 V16" stroke="var(--slate)" strokeWidth="1.5" />
      <circle cx="80" cy="20" r="5" fill="var(--brass)" />
      {[38, 62].map((y) => (
        <g key={y}>
          {bottles.map(([x, h, fill]) => (
            <rect key={`${y}-${x}`} x={x - 4} y={y - h} width="8" height={h} rx="3" fill={fill} />
          ))}
          <rect x="12" y={y} width="136" height="2" fill="var(--brass)" />
        </g>
      ))}
      <rect y="84" width="160" height="36" fill="var(--bottle)" />
      <rect y="82" width="160" height="4" fill="var(--brass)" />
      {[48, 72, 112].map((x) => (
        <path key={x} d={`M${x - 6} 66 h12 l-3 16 h-6 Z`} fill="none" stroke="var(--brass-tint)" strokeWidth="1.5" />
      ))}
    </>
  );
}

const PHOTOS: ReadonlyArray<{ id: PhotoId; viewBox: string; art: ReactNode }> = [
  { id: "dining", viewBox: "0 0 320 180", art: <DiningRoom /> },
  { id: "oven", viewBox: "0 0 160 120", art: <WoodOven /> },
  { id: "prawns", viewBox: "0 0 160 120", art: <TandooriPrawns /> },
  { id: "bar", viewBox: "0 0 160 120", art: <BarAtNight /> },
];

export function Gallery() {
  const t = useMessages(restaurantMessages);
  return (
    <section aria-labelledby="gallery-title">
      <h2 id="gallery-title" className="sr-only">
        {t.galleryTitle}
      </h2>
      <div className="grid grid-cols-3 gap-x-3 gap-y-4">
        {PHOTOS.map((photo, index) => (
          <figure key={photo.id} className={cn("min-w-0", index === 0 && "col-span-3")}>
            <svg
              role="img"
              aria-label={t.photoAlt[photo.id]}
              viewBox={photo.viewBox}
              preserveAspectRatio="xMidYMid slice"
              className={cn(
                "block w-full overflow-hidden rounded-[10px]",
                index === 0 ? "aspect-[16/9]" : "aspect-[4/3]",
              )}
            >
              {photo.art}
            </svg>
            <figcaption
              className={cn(
                "mt-1.5 leading-snug text-muted-foreground",
                index === 0 ? "text-[15px]" : "text-[13px]",
              )}
            >
              {t.photoCaption[photo.id]}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
