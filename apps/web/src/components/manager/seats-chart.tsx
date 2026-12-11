"use client";

import { useEffect, useRef, useState } from "react";
import { useMessages } from "@/lib/i18n";
import { managerMessages } from "@/lib/i18n/messages/manager";
import type { InsightsResponse, SeatsBucket } from "@/shared/contract-insights";

/** Bottle green and brass steps validated as a pair (lightness, chroma, colour-blind separation). */
const SEATED = "#1E7B58";
const AHEAD = "#B27C25";
const HEIGHT = 260;
const MARGIN = { top: 30, right: 16, bottom: 28, left: 34 };
const BUCKET_MIN = 30;

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** A bar with a 4 px rounded data end, square at the baseline. */
function barPath(x: number, top: number, width: number, base: number): string {
  const height = base - top;
  if (height <= 0) return "";
  const r = Math.min(4, height, width / 2);
  return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${base}Z`;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

type Props = { seatsByTime: InsightsResponse["seatsByTime"]; nowTime: string };

export function SeatsChart({ seatsByTime, nowTime }: Props) {
  const t = useMessages(managerMessages);
  const [ref, width] = useWidth();
  const [hovered, setHovered] = useState<number | null>(null);
  const { buckets, totalSeats } = seatsByTime;

  const plotW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const base = MARGIN.top + plotH;
  const yMax = Math.max(totalSeats, ...buckets.map((b) => b.seats), 1);
  const y = (seats: number) => base - (seats / yMax) * plotH;
  const band = buckets.length ? plotW / buckets.length : 0;
  const barW = Math.max(2, Math.min(24, band - 4));
  const labelEvery = band < 24 ? 8 : 4;
  const ticks = Array.from({ length: Math.ceil(totalSeats / 10) }, (_, i) => i * 10).filter((v) => v < totalSeats);

  const nowIndex = buckets.findIndex((b) => b.phase === "now");
  const nowX =
    nowIndex < 0
      ? null
      : MARGIN.left + band * (nowIndex + (toMinutes(nowTime) - toMinutes(buckets[nowIndex].time)) / BUCKET_MIN);
  const active: SeatsBucket | null = hovered === null ? null : (buckets[hovered] ?? null);
  const activeX = hovered === null ? 0 : MARGIN.left + band * (hovered + 0.5);

  return (
    <figure className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-pencil" aria-hidden>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[2px]" style={{ background: SEATED }} />
          {t.legendSoFar}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[2px]" style={{ background: AHEAD }} />
          {t.legendAhead}
        </span>
      </div>

      <div ref={ref} className="relative w-full" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} className="block" aria-hidden onMouseLeave={() => setHovered(null)}>
            {ticks.map((v) => (
              <g key={v}>
                <line x1={MARGIN.left} x2={MARGIN.left + plotW} y1={y(v)} y2={y(v)} stroke="#E3E9E6" strokeWidth="1" />
                <text x={MARGIN.left - 8} y={y(v) + 4} textAnchor="end" className="tabular fill-pencil text-[12px]">
                  {v}
                </text>
              </g>
            ))}

            {buckets.map((b, i) => {
              const x = MARGIN.left + band * i + (band - barW) / 2;
              const dim = hovered !== null && hovered !== i;
              return (
                <path
                  key={b.time}
                  d={barPath(x, y(b.seats), barW, base)}
                  fill={b.phase === "ahead" ? AHEAD : SEATED}
                  opacity={dim ? 0.45 : 1}
                  className="transition-opacity duration-150"
                />
              );
            })}

            <line
              x1={MARGIN.left}
              x2={MARGIN.left + plotW}
              y1={y(totalSeats)}
              y2={y(totalSeats)}
              stroke="#55626C"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text x={MARGIN.left + plotW} y={y(totalSeats) - 6} textAnchor="end" className="tabular fill-pencil text-[12px]">
              {t.seats(totalSeats)}
            </text>

            {nowX !== null && (
              <g>
                <line x1={nowX} x2={nowX} y1={MARGIN.top - 12} y2={base} stroke="#16232D" strokeWidth="1.5" />
                <text
                  x={nowX}
                  y={MARGIN.top - 18}
                  textAnchor={nowX < 60 ? "start" : nowX > width - 60 ? "end" : "middle"}
                  className="tabular fill-ink text-[12px] font-semibold"
                >
                  {`${t.now} ${nowTime}`}
                </text>
              </g>
            )}

            <line x1={MARGIN.left} x2={MARGIN.left + plotW} y1={base} y2={base} stroke="#D3DBD7" strokeWidth="1" />
            {buckets.map((b, i) =>
              i % labelEvery === 0 ? (
                <text
                  key={b.time}
                  x={MARGIN.left + band * i}
                  y={base + 18}
                  textAnchor="middle"
                  className="tabular fill-pencil text-[12px]"
                >
                  {b.time}
                </text>
              ) : null,
            )}

            {buckets.map((b, i) => (
              <rect
                key={b.time}
                x={MARGIN.left + band * i}
                y={MARGIN.top}
                width={band}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHovered(i)}
              />
            ))}
          </svg>
        )}

        {active && (
          <div
            className="pointer-events-none absolute z-10 rounded-md border border-rule bg-card px-2.5 py-1.5 text-[13px] whitespace-nowrap shadow-[0_4px_16px_rgba(22,35,45,0.12)]"
            style={{
              left: activeX,
              top: Math.max(0, y(active.seats) - 10),
              transform: `translate(${activeX < 110 ? "-10%" : activeX > width - 110 ? "-90%" : "-50%"}, -100%)`,
            }}
          >
            <span className="tabular font-semibold text-ink">
              {t.bucket(active.time, active.endTime, active.seats, totalSeats)}
            </span>
            <span className="text-pencil"> · {t.phase[active.phase]}</span>
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>{t.chartSummary(buckets[0]?.time ?? "", buckets.at(-1)?.endTime ?? "")}</caption>
        <thead>
          <tr>
            <th scope="col">{t.columnTime}</th>
            <th scope="col">{t.columnSeats}</th>
            <th scope="col">{t.columnPhase}</th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((b) => (
            <tr key={b.time}>
              <td>{`${b.time}–${b.endTime}`}</td>
              <td>{t.bucket(b.time, b.endTime, b.seats, totalSeats)}</td>
              <td>{t.phase[b.phase]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
