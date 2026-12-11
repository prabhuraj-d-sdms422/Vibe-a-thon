"use client";

import type { KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { minutesOf } from "@/lib/dates";
import { useMessages, type Locale } from "@/lib/i18n";
import { floorMessages } from "@/lib/i18n/messages/floor";
import type { TableShape, TableState, TableView } from "@/shared/contract";

export const VIEW_W = 1000;
export const VIEW_H = 620;
const TAG_LOOKAHEAD_MIN = 90;

const STATE_STYLE: Record<TableState, { fill: string; stroke: string; text: string }> = {
  free: { fill: "#ffffff", stroke: "var(--ink)", text: "var(--ink)" },
  reserved_soon: { fill: "var(--brass-tint)", stroke: "var(--brass)", text: "var(--brass-ink)" },
  seated: { fill: "var(--seated-tint)", stroke: "var(--bottle)", text: "var(--bottle)" },
  running_long: { fill: "#f7e2df", stroke: "var(--grease)", text: "var(--grease)" },
  needs_reset: { fill: "url(#reset-hatch)", stroke: "var(--slate)", text: "var(--ink)" },
};

export const LEGEND: TableState[] = ["free", "reserved_soon", "seated", "running_long", "needs_reset"];
export const stateLabel = (state: TableState, locale: Locale = "en") => floorMessages[locale].state[state];

export type SeatingHighlight = {
  /** Tables the party could be seated at; all others fade back. */
  candidates: Set<number>;
  recommendedId: number | null;
  chosenId: number | null;
};

type Props = {
  tables: TableView[];
  nowTime: string;
  selectedId: number | null;
  highlight: SeatingHighlight | null;
  onTableClick: (table: TableView) => void;
};

export function FloorPlan({ tables, nowTime, selectedId, highlight, onTableClick }: Props) {
  const t = useMessages(floorMessages);
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="h-auto w-full select-none"
      role="group"
      aria-label={t.floorPlan}
    >
      <defs>
        <pattern id="reset-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#ffffff" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="var(--slate)" strokeWidth="2.2" opacity="0.45" />
        </pattern>
        <pattern id="kitchen-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="9" height="9" fill="var(--laminate)" />
          <line x1="0" y1="0" x2="0" y2="9" stroke="var(--rule)" strokeWidth="1.5" />
        </pattern>
      </defs>
      <Room t={t} />
      {tables.map((table) => (
        <TableMark
          key={table.id}
          table={table}
          nowTime={nowTime}
          selected={selectedId === table.id}
          t={t}
          availability={
            highlight === null
              ? null
              : highlight.recommendedId === table.id
                ? t.ourPick
                : highlight.candidates.has(table.id)
                  ? t.available
                  : t.notAvailable
          }
          dimmed={highlight !== null && !highlight.candidates.has(table.id)}
          recommended={highlight?.recommendedId === table.id}
          chosen={highlight?.chosenId === table.id}
          onActivate={() => onTableClick(table)}
        />
      ))}
    </svg>
  );
}

type FloorText = (typeof floorMessages)["en"];

/** Architectural marks: walls, windows, doors, kitchen, washrooms, reception. Decorative; tables carry the meaning. */
function Room({ t }: { t: FloorText }) {
  const mark = { fill: "none", stroke: "var(--slate)", strokeWidth: 1.25 };
  const swing = { fill: "none", stroke: "var(--slate)", strokeWidth: 1, strokeDasharray: "3 3" };
  const label = { fontSize: 14, fill: "var(--pencil)", textAnchor: "middle" as const };
  return (
    <g aria-hidden>
      {/* Kitchen: hatched back-of-house block in the top-right corner */}
      <path d="M 876 14 H 964 A 16 16 0 0 1 980 30 V 150 H 876 Z" {...mark} fill="url(#kitchen-hatch)" />
      <rect x="894" y="70" width="68" height="22" rx="4" fill="var(--laminate)" />
      <text x="928" y="86" {...label}>{t.kitchen}</text>
      {/* Washrooms beside the kitchen, with their own door */}
      <rect x="778" y="14" width="88" height="80" {...mark} fill="var(--laminate)" />
      <line x1="790" y1="94" x2="812" y2="94" stroke="var(--laminate)" strokeWidth="3" />
      <line x1="790" y1="94" x2="790" y2="116" {...mark} />
      <path d="M 790 116 A 22 22 0 0 0 812 94" {...swing} />
      <text x="822" y="59" {...label}>{t.washrooms}</text>
      {/* Walls and the window strip */}
      <rect x="20" y="14" width="960" height="592" rx="16" fill="none" stroke="var(--rule)" strokeWidth="2" />
      <line x1="60" y1="14" x2="700" y2="14" stroke="var(--pencil)" strokeWidth="5" strokeLinecap="round" opacity="0.5" />
      <text x="706" y="37" fontSize="14" fill="var(--pencil)">{t.windows}</text>
      {/* Entry: main door in the bottom wall, swinging in */}
      <line x1="880" y1="606" x2="944" y2="606" stroke="var(--laminate)" strokeWidth="6" />
      <line x1="880" y1="600" x2="880" y2="612" {...mark} strokeWidth={1.5} />
      <line x1="944" y1="600" x2="944" y2="612" {...mark} strokeWidth={1.5} />
      <line x1="880" y1="606" x2="880" y2="542" {...mark} strokeWidth={1.5} />
      <path d="M 880 542 A 64 64 0 0 1 944 606" {...swing} />
      <text x="914" y="531" {...label}>{t.entrance}</text>
      {/* Reception: host desk just inside the entry */}
      <rect x="768" y="548" width="96" height="32" rx="8" {...mark} fill="var(--laminate)" />
      <text x="816" y="569" {...label}>{t.reception}</text>
      {/* Exit: fire door in the left wall */}
      <line x1="20" y1="520" x2="20" y2="568" stroke="var(--laminate)" strokeWidth="6" />
      <line x1="14" y1="520" x2="26" y2="520" {...mark} strokeWidth={1.5} />
      <line x1="14" y1="568" x2="26" y2="568" {...mark} strokeWidth={1.5} />
      <line x1="20" y1="568" x2="68" y2="568" {...mark} strokeWidth={1.5} />
      <path d="M 68 568 A 48 48 0 0 0 20 520" {...swing} />
      <text x="30" y="508" fontSize="14" fill="var(--pencil)">{t.exit}</text>
    </g>
  );
}

function TableMark({
  table,
  t,
  availability,
  nowTime,
  selected,
  dimmed,
  recommended,
  chosen,
  onActivate,
}: {
  table: TableView;
  t: FloorText;
  /** "available", "not available" or "our pick" while a party is being seated; null otherwise. */
  availability: string | null;
  nowTime: string;
  selected: boolean;
  dimmed: boolean;
  recommended: boolean;
  chosen: boolean;
  onActivate: () => void;
}) {
  const style = STATE_STYLE[table.state];
  const { x, y, w, h } = table;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const occupied = table.state === "seated" || table.state === "running_long";
  const progress = occupied && table.party ? Math.min(table.party.elapsedMin / table.party.expectedMin, 1) : 0;
  const showTag = table.next && minutesOf(table.next.time) - minutesOf(nowTime) <= TAG_LOOKAHEAD_MIN;

  function onKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onActivate();
    }
  }

  return (
    <g
      role="button"
      tabIndex={dimmed ? -1 : 0}
      aria-label={[describe(table, t), availability].filter(Boolean).join(", ")}
      aria-pressed={selected || chosen}
      onClick={dimmed ? undefined : onActivate}
      onKeyDown={dimmed ? undefined : onKeyDown}
      className={cn(
        "group outline-none transition-opacity duration-200 ease-out",
        dimmed ? "cursor-not-allowed opacity-30" : "cursor-pointer",
      )}
    >
      <Chairs shape={table.shape} x={x} y={y} w={w} h={h} seats={table.seats} />
      <ShapeOutline
        shape={table.shape}
        x={x}
        y={y}
        w={w}
        h={h}
        offset={18}
        stroke="var(--ink)"
        strokeWidth={2.5}
        className="opacity-0 group-focus-visible:opacity-100"
      />
      {(recommended || chosen) && (
        <ShapeOutline
          shape={table.shape}
          x={x}
          y={y}
          w={w}
          h={h}
          offset={12}
          stroke="var(--brass)"
          strokeWidth={4}
          className={recommended && !chosen ? "animate-halo" : undefined}
        />
      )}
      {selected && !chosen && (
        <ShapeOutline shape={table.shape} x={x} y={y} w={w} h={h} offset={12} stroke="var(--ink)" strokeWidth={2.5} />
      )}
      <ShapeOutline
        shape={table.shape}
        x={x}
        y={y}
        w={w}
        h={h}
        offset={0}
        fill={style.fill}
        stroke={style.stroke}
        strokeWidth={2}
        dashed={table.state === "needs_reset"}
        className="transition-[fill,stroke] duration-200 group-hover:[stroke-width:3] group-focus-visible:[stroke-width:3.5]"
      />
      {occupied && (
        <>
          <ShapeOutline shape={table.shape} x={x} y={y} w={w} h={h} offset={6} stroke="var(--rule)" strokeWidth={4} track />
          <ShapeOutline
            key={table.party?.seatingId}
            shape={table.shape}
            x={x}
            y={y}
            w={w}
            h={h}
            offset={6}
            stroke={style.stroke}
            strokeWidth={4}
            progress={progress}
            className="animate-ring-draw"
          />
        </>
      )}
      <text
        x={cx}
        y={cy + (table.shape === "round" ? 2 : -2)}
        textAnchor="middle"
        className="font-heading"
        fontSize={table.shape === "round" ? 20 : 22}
        fontWeight={700}
        fill={style.text}
      >
        {table.label}
      </text>
      <text x={cx} y={cy + (table.shape === "round" ? 20 : 18)} textAnchor="middle" fontSize="12.5" fill="var(--pencil)" className="tabular">
        {subLabel(table, t)}
      </text>
      {showTag && table.next && <BookingTag table={table} soon={table.state === "reserved_soon"} />}
    </g>
  );
}

/** Under the table label: time left (or over) for a seated party, else the seat count. Short form on small tables. */
function subLabel(table: TableView, t: FloorText): string {
  if ((table.state === "seated" || table.state === "running_long") && table.party) {
    const left = table.party.expectedMin - table.party.elapsedMin;
    const short = table.shape === "round" || table.w < 100;
    if (left >= 0) return short ? t.shortLeft(left) : t.minLeft(left);
    return short ? t.shortOver(-left) : t.minOver(-left);
  }
  if (table.state === "needs_reset") return t.resetShort;
  return t.seats(table.seats);
}

function describe(table: TableView, t: FloorText): string {
  const parts = [t.describeTable(table.label, table.seats, t.state[table.state])];
  if (table.party && table.state !== "needs_reset") {
    parts.push(t.describeParty(table.party.name, table.party.size, table.party.elapsedMin, table.party.expectedMin));
  }
  if (table.next) parts.push(t.describeNext(table.next.time, table.next.name, table.next.size));
  return parts.join(", ");
}

function BookingTag({ table, soon }: { table: TableView; soon: boolean }) {
  if (!table.next) return null;
  const text = `${table.next.time} ${table.next.name}, ${table.next.size}`;
  const width = Math.max(64, text.length * 7.4 + 18);
  const cx = table.x + table.w / 2;
  const tagY = table.y - 34;
  return (
    <g aria-hidden>
      <line x1={cx} y1={tagY + 24} x2={cx} y2={table.y - 2} stroke="var(--brass)" strokeWidth="1.5" />
      <rect
        x={cx - width / 2}
        y={tagY}
        width={width}
        height={24}
        rx={5}
        fill={soon ? "var(--brass-ink)" : "#ffffff"}
        stroke={soon ? "var(--brass-ink)" : "var(--brass)"}
        strokeWidth="1.5"
      />
      <text x={cx} y={tagY + 16.5} textAnchor="middle" fontSize="13" fontWeight={600} fill={soon ? "#ffffff" : "var(--brass-ink)"} className="tabular">
        {text}
      </text>
    </g>
  );
}

/**
 * The outline of a table, optionally grown by `offset`. With `progress`, only that share of the
 * outline is drawn, clockwise from 12 o'clock: the turn ring.
 */
function ShapeOutline({
  shape,
  x,
  y,
  w,
  h,
  offset,
  fill = "none",
  stroke,
  strokeWidth,
  dashed,
  progress,
  track,
  className,
}: {
  shape: TableShape;
  x: number;
  y: number;
  w: number;
  h: number;
  offset: number;
  fill?: string;
  stroke: string;
  strokeWidth: number;
  dashed?: boolean;
  progress?: number;
  track?: boolean;
  className?: string;
}) {
  const left = x - offset;
  const top = y - offset;
  const width = w + offset * 2;
  const height = h + offset * 2;
  const radius = shape === "round" ? width / 2 : Math.min((shape === "booth" ? 16 : 9) + offset, height / 2);
  const d = roundedRectPath(left, top, width, height, radius);
  const ringProps =
    progress !== undefined
      ? {
          pathLength: 100,
          strokeDasharray: `${Math.max(progress * 100, 0.01)} 100`,
          strokeLinecap: "round" as const,
          style: { "--ring": `${progress * 100}` } as React.CSSProperties,
        }
      : {};
  return (
    <path
      d={d}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={dashed ? "6 5" : undefined}
      opacity={track ? 0.9 : 1}
      className={className}
      {...ringProps}
    />
  );
}

/** Rounded rectangle path starting at top-centre, drawn clockwise (so a dash fills like a clock). */
function roundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const mid = x + w / 2;
  return [
    `M ${mid} ${y}`,
    `H ${x + w - r}`,
    `A ${r} ${r} 0 0 1 ${x + w} ${y + r}`,
    `V ${y + h - r}`,
    `A ${r} ${r} 0 0 1 ${x + w - r} ${y + h}`,
    `H ${x + r}`,
    `A ${r} ${r} 0 0 1 ${x} ${y + h - r}`,
    `V ${y + r}`,
    `A ${r} ${r} 0 0 1 ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

function Chairs({ shape, x, y, w, h, seats }: { shape: TableShape; x: number; y: number; w: number; h: number; seats: number }) {
  const chairs: { cx: number; cy: number; rotate: number }[] = [];
  const gap = 17;
  if (shape === "booth") {
    return (
      <path
        aria-hidden
        d={`M ${x - 8} ${y + h + 4} V ${y - 8} H ${x + w + 8} V ${y + h + 4}`}
        fill="none"
        stroke="#c7d1cc"
        strokeWidth="9"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    );
  }
  if (shape === "round") {
    chairs.push({ cx: x - gap, cy: y + h / 2, rotate: 90 }, { cx: x + w + gap, cy: y + h / 2, rotate: 90 });
  } else {
    const perSide = Math.ceil(seats / 2);
    const across = shape === "square" ? 1 : perSide;
    for (let i = 0; i < across; i++) {
      const cx = x + (w / (across + 1)) * (i + 1);
      chairs.push({ cx, cy: y - gap, rotate: 0 }, { cx, cy: y + h + gap, rotate: 0 });
    }
    if (shape === "square") {
      chairs.push({ cx: x - gap, cy: y + h / 2, rotate: 90 }, { cx: x + w + gap, cy: y + h / 2, rotate: 90 });
    }
  }
  return (
    <g aria-hidden>
      {chairs.map((chair, i) => (
        <rect
          key={i}
          x={chair.cx - 13}
          y={chair.cy - 5}
          width={26}
          height={10}
          rx={5}
          fill="#dbe2de"
          transform={`rotate(${chair.rotate} ${chair.cx} ${chair.cy})`}
        />
      ))}
    </g>
  );
}
