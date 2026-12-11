"use client";

import { minutesOf } from "@/lib/dates";
import { useMessages } from "@/lib/i18n";
import { floorMessages } from "@/lib/i18n/messages/floor";
import type { BookingView, FloorResponse, TableView } from "@/shared/contract";

const WIDTH = 1000;
const LABEL_W = 76;
const HEADER_H = 30;
const ROW_H = 38;
const BAR_H = 26;
const MIN_SPAN = 180;
const CHAR_W = 6.7;

type Bar = {
  key: string;
  from: number;
  to: number;
  label: string;
  kind: "booked" | "late" | "seated" | "over" | "done" | "reset";
  booking?: BookingView;
};

/** The day as a reservation book: one row per table, each booking and seated party as a bar in time. */
export function Timeline({
  floor,
  onBookingClick,
}: {
  floor: FloorResponse;
  onBookingClick: (booking: BookingView) => void;
}) {
  const t = useMessages(floorMessages);
  const now = minutesOf(floor.now.time);
  const open = minutesOf(floor.service.open);
  const close = minutesOf(floor.service.close);
  const inService = now >= open && now <= close;
  const end = close;
  const start = Math.min(inService ? Math.max(open, Math.floor(now / 60) * 60 - 60) : open, end - MIN_SPAN);
  const scale = (WIDTH - LABEL_W - 12) / (end - start);
  const x = (minutes: number) => LABEL_W + (Math.min(Math.max(minutes, start), end) - start) * scale;
  const height = HEADER_H + floor.tables.length * ROW_H + 8;
  const hours: number[] = [];
  for (let h = Math.ceil(start / 60) * 60; h <= end; h += 60) hours.push(h);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} className="h-auto w-full" role="img" aria-label={t.timelineAria(floor.bookings.filter((b) => b.status === "booked").length)}>
      <defs>
        <pattern id="tl-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#ffffff" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--slate)" strokeWidth="2" opacity="0.5" />
        </pattern>
      </defs>
      {hours.map((h) => (
        <g key={h} aria-hidden>
          <line x1={x(h)} x2={x(h)} y1={HEADER_H - 6} y2={height} stroke="var(--rule)" strokeWidth="1" />
          {x(h) + 44 < WIDTH && !(inService && Math.abs(x(h) + 20 - x(now)) < 50) && (
            <text x={x(h) + 4} y={HEADER_H - 12} fontSize="12.5" fill="var(--pencil)" className="tabular">
              {`${String(h / 60).padStart(2, "0")}:00`}
            </text>
          )}
        </g>
      ))}
      {floor.tables.map((table, row) => {
        const y = HEADER_H + row * ROW_H;
        return (
          <g key={table.id}>
            {row % 2 === 0 && <rect x={0} y={y} width={WIDTH} height={ROW_H} fill="#ffffff" opacity="0.55" aria-hidden />}
            <text x={8} y={y + ROW_H / 2 + 5} fontSize="16" fontWeight={700} fill="var(--ink)" className="font-heading">
              {table.label}
            </text>
            <text x={42} y={y + ROW_H / 2 + 5} fontSize="12" fill="var(--pencil)" className="tabular">
              {table.seats}
            </text>
            {barsFor(table, floor.bookings, now, t.resetBar).map((bar) => {
              if (bar.to <= start || bar.from >= end) return null;
              const left = x(bar.from);
              const width = Math.max(x(bar.to) - left, 4);
              const top = y + (ROW_H - BAR_H) / 2;
              const style = BAR_STYLE[bar.kind];
              const clickable = bar.booking !== undefined && bar.booking.status === "booked";
              const fits = bar.label.length * CHAR_W + 12 < width;
              return (
                <g
                  key={bar.key}
                  role={clickable ? "button" : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  aria-label={clickable ? t.seatBar(bar.label) : undefined}
                  className={clickable ? "cursor-pointer outline-none [&:focus-visible>rect]:stroke-[3]" : undefined}
                  onClick={clickable && bar.booking ? () => onBookingClick(bar.booking as BookingView) : undefined}
                  onKeyDown={
                    clickable && bar.booking
                      ? (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onBookingClick(bar.booking as BookingView);
                          }
                        }
                      : undefined
                  }
                >
                  <title>{bar.label}</title>
                  <rect
                    x={left}
                    y={top}
                    width={width}
                    height={BAR_H}
                    rx={5}
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth="1.5"
                    strokeDasharray={bar.kind === "late" ? "5 3" : undefined}
                  />
                  {fits && (
                    <text x={left + 7} y={top + BAR_H / 2 + 4.5} fontSize="12.5" fontWeight={600} fill={style.text}>
                      {bar.label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
      {inService && (
        <g aria-hidden>
          <line x1={x(now)} x2={x(now)} y1={HEADER_H - 4} y2={height} stroke="var(--ink)" strokeWidth="2" />
          <rect x={x(now) - 22} y={2} width={44} height={20} rx={4} fill="var(--ink)" />
          <text x={x(now)} y={16} textAnchor="middle" fontSize="12" fontWeight={600} fill="#ffffff" className="tabular">
            {floor.now.time}
          </text>
        </g>
      )}
    </svg>
  );
}

const BAR_STYLE: Record<Bar["kind"], { fill: string; stroke: string; text: string }> = {
  booked: { fill: "var(--brass-tint)", stroke: "var(--brass)", text: "var(--brass-ink)" },
  late: { fill: "var(--brass-tint)", stroke: "var(--grease)", text: "var(--grease)" },
  seated: { fill: "var(--seated-tint)", stroke: "var(--bottle)", text: "var(--bottle)" },
  over: { fill: "#f7e2df", stroke: "var(--grease)", text: "var(--grease)" },
  done: { fill: "#e4eae7", stroke: "#cfd8d3", text: "var(--pencil)" },
  reset: { fill: "url(#tl-hatch)", stroke: "var(--slate)", text: "var(--ink)" },
};

function barsFor(table: TableView, bookings: BookingView[], now: number, resetLabel: string): Bar[] {
  const bars: Bar[] = bookings
    .filter((b) => b.tableId === table.id && (b.status === "booked" || b.status === "completed"))
    .map((b) => {
      const from = minutesOf(b.time);
      return {
        key: b.id,
        from,
        to: from + b.durationMin,
        label: `${b.guestName}, ${b.partySize}`,
        kind: b.status === "completed" ? "done" : b.late ? "late" : "booked",
        booking: b,
      };
    });
  const party = table.party;
  if (party && (table.state === "seated" || table.state === "running_long")) {
    const seatedMin = now - party.elapsedMin;
    bars.push({
      key: party.seatingId,
      from: seatedMin,
      to: Math.max(seatedMin + party.expectedMin, now),
      label: `${party.name}, ${party.size}`,
      kind: table.state === "running_long" ? "over" : "seated",
    });
  }
  if (table.state === "needs_reset") {
    bars.push({ key: `${table.id}-reset`, from: now, to: now + 10, label: resetLabel, kind: "reset" });
  }
  return bars;
}
