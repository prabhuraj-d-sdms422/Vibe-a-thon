"use client";

import { SeatsChart } from "@/components/manager/seats-chart";
import { useInsights } from "@/components/manager/use-insights";
import { StaffNav } from "@/components/staff-nav";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale, useMessages, type Locale } from "@/lib/i18n";
import { managerMessages } from "@/lib/i18n/messages/manager";
import { cn } from "@/lib/utils";
import type { InsightsResponse } from "@/shared/contract-insights";

/** Hairlines between the four figures: a 2 × 2 grid on phones, one row on wide screens. */
const DIVIDERS = ["", "border-l", "border-t lg:border-t-0 lg:border-l", "border-l border-t lg:border-t-0"];

/** "Friday 11 Dec, 19:42" in the reader's language; the date and time are already the restaurant's. */
function todayLabel(date: string, time: string, locale: Locale): string {
  const day = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
  return `${day}, ${time}`;
}

export function ManagerDashboard() {
  const t = useMessages(managerMessages);
  const locale = useLocale();
  const { insights, error, refresh } = useInsights();

  return (
    <div className="flex min-h-dvh flex-col">
      <StaffNav />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h1 className="text-[30px] leading-[1.1] font-bold">{t.heading}</h1>
          {insights && (
            <p className="tabular text-[15px] text-pencil">{todayLabel(insights.now.date, insights.now.time, locale)}</p>
          )}
        </div>

        {!insights && error && (
          <div role="alert" className="flex max-w-md flex-col items-start gap-3">
            <h2 className="text-[22px] font-bold">{t.loadError}</h2>
            <p className="text-pencil">{error}</p>
            <Button onClick={() => void refresh()}>{t.retry}</Button>
          </div>
        )}
        {!insights && !error && <DashboardSkeleton label={t.loading} />}

        {insights && (
          <>
            {error && (
              <p role="status" className="-mt-4 text-[13px] text-grease">
                {t.offline}
              </p>
            )}
            <StatFigures insights={insights} />
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <SeatsSection insights={insights} />
              <TableUse tables={insights.tables} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function StatFigures({ insights }: { insights: InsightsResponse }) {
  const t = useMessages(managerMessages);
  const { covers, bookings, waitlist } = insights;
  const figures = [
    { label: t.coversToday, value: covers.booked + covers.walkIns, detail: t.coversDetail(covers.booked, covers.walkIns) },
    { label: t.seatedNow, value: covers.seatedNow, detail: t.seatedDetail(covers.totalSeats, covers.occupancyPct) },
    {
      label: t.toArrive,
      value: bookings.toArrive + bookings.lateNow,
      detail: t.toArriveDetail(bookings.lateNow, bookings.noShows, bookings.cancelled),
    },
    {
      label: t.waiting,
      value: waitlist.parties,
      detail: waitlist.parties === 0 ? t.nobodyWaiting : t.waitingDetail(waitlist.covers, waitlist.longestQuoteMin),
    },
  ];

  return (
    <dl aria-label={t.stats} className="grid grid-cols-2 border-y border-rule lg:grid-cols-4">
      {figures.map((figure, i) => (
        <div key={figure.label} className={cn("flex flex-col gap-1 border-rule px-4 py-5 md:px-6", DIVIDERS[i])}>
          <dt className="mt-2 text-[15px] font-semibold text-ink">{figure.label}</dt>
          <dd className="order-first font-heading text-[44px] leading-none font-bold text-ink md:text-[52px]">
            {figure.value}
          </dd>
          <dd className="text-[13px] leading-snug text-pencil">{figure.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

function SeatsSection({ insights }: { insights: InsightsResponse }) {
  const t = useMessages(managerMessages);
  const { busiest, totalSeats } = insights.seatsByTime;
  return (
    <section aria-labelledby="seats-title" className="flex flex-col gap-4 rounded-[10px] border border-rule bg-card p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="seats-title" className="text-[22px] leading-[1.2] font-bold">
          {t.chartTitle}
        </h2>
        <p className="tabular text-[15px] text-pencil">
          {busiest ? t.busiest(busiest.time, busiest.seats, totalSeats) : t.emptyDay}
        </p>
      </div>
      <SeatsChart seatsByTime={insights.seatsByTime} nowTime={insights.now.time} />
    </section>
  );
}

function TableUse({ tables }: { tables: InsightsResponse["tables"] }) {
  const t = useMessages(managerMessages);
  return (
    <section aria-labelledby="tables-title" className="flex flex-col gap-3 rounded-[10px] border border-rule bg-card p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="tables-title" className="text-[22px] leading-[1.2] font-bold">
          {t.tablesTitle}
        </h2>
        <p className="text-[13px] text-pencil">{t.tablesHint}</p>
      </div>
      {tables.length === 0 ? (
        <p className="text-pencil">{t.noTables}</p>
      ) : (
        <ol className="flex flex-col">
          {tables.map((row) => (
            <li
              key={row.tableId}
              aria-label={t.tableShare(row.label, row.sharePct, row.busyMin)}
              className="grid grid-cols-[52px_minmax(0,1fr)_44px] items-center gap-3 border-b border-rule py-2 last:border-b-0"
            >
              <span className="flex items-baseline gap-1.5" aria-hidden>
                <span className="font-heading text-[17px] font-semibold text-ink">{row.label}</span>
                <span className="tabular text-[13px] text-pencil">{row.seats}</span>
              </span>
              <span className="h-1.5 overflow-hidden rounded-full bg-seated-tint" aria-hidden>
                <span className="block h-full rounded-full bg-bottle" style={{ width: `${row.sharePct}%` }} />
              </span>
              <span className="tabular text-right text-[15px] text-ink" aria-hidden>
                {row.sharePct}%
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function DashboardSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-[360px] w-full rounded-[10px]" />
        <Skeleton className="h-[360px] w-full rounded-[10px]" />
      </div>
    </div>
  );
}
