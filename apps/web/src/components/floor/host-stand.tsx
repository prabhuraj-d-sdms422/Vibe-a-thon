"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarPlus, ExternalLink, UserRoundPlus } from "lucide-react";
import { BookingForm } from "@/components/book/booking-form";
import { FloorPlan, LEGEND, type SeatingHighlight } from "@/components/floor/floor-plan";
import { Timeline } from "@/components/floor/timeline";
import {
  BookingsList,
  quoteLabel,
  SeatPanel,
  TablePanel,
  WaitlistPanel,
  type PendingParty,
  type RecommendationState,
} from "@/components/floor/rail-panels";
import { StaffNav } from "@/components/staff-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { api, RequestError } from "@/lib/api";
import { useLocale, useMessages } from "@/lib/i18n";
import { localizedError } from "@/lib/i18n/errors";
import { floorMessages } from "@/lib/i18n/messages/floor";
import { useFloor } from "@/lib/use-floor";
import { cn } from "@/lib/utils";
import type {
  BookingView,
  CreateSeatingResponse,
  CreateWaitlistResponse,
  RecommendationResponse,
  TableState,
  TableView,
  WaitlistView,
} from "@/shared/contract";

const SWATCH: Record<TableState, string> = {
  free: "bg-white border-ink",
  reserved_soon: "bg-brass-tint border-brass",
  seated: "bg-seated-tint border-bottle",
  running_long: "bg-[#f7e2df] border-grease",
  needs_reset: "bg-white border-slate border-dashed",
};

/** Name sent to the server for a walk-in party (data, not UI copy). */
const WALK_IN_NAME = "Walk-in";

export function HostStand() {
  const { floor, error, refresh } = useFloor();
  const locale = useLocale();
  const t = useMessages(floorMessages);
  const [tab, setTab] = useState<"tonight" | "waitlist">("tonight");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pending, setPending] = useState<PendingParty | null>(null);
  const [recommendation, setRecommendation] = useState<RecommendationState>({ kind: "loading" });
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [view, setView] = useState<"floor" | "timeline">("floor");
  const railRef = useRef<HTMLDivElement>(null);
  const recommendationSeq = useRef(0);

  const loadRecommendation = useCallback(
    async (party: PendingParty, preferTableId?: number) => {
      const seq = ++recommendationSeq.current;
      setRecommendation({ kind: "loading" });
      setConflict(null);
      const query = new URLSearchParams({ party: String(party.size) });
      if (party.kind === "reservation") query.set("reservationId", party.reservationId);
      try {
        const data = await api<RecommendationResponse>(`/api/recommendation?${query}`);
        if (seq !== recommendationSeq.current) return;
        setRecommendation({ kind: "ready", data });
        const preferred = data.options.find((o) => o.tableId === preferTableId && o.fits);
        setChosenId(preferred?.tableId ?? data.best?.tableId ?? null);
      } catch (caught) {
        if (seq !== recommendationSeq.current) return;
        setRecommendation({ kind: "error", message: localizedError(caught, locale) });
        setChosenId(null);
      }
    },
    [locale],
  );

  function startSeating(party: PendingParty, preferTableId?: number) {
    setView("floor");
    setPending(party);
    setSelectedId(null);
    setChosenId(null);
    void loadRecommendation(party, preferTableId);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    railRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
  }

  function stopSeating() {
    recommendationSeq.current++;
    setPending(null);
    setChosenId(null);
    setConflict(null);
  }

  /** Runs one host action, then refreshes the floor and reports the outcome. */
  async function act(run: () => Promise<unknown>, success: string): Promise<boolean> {
    setBusy(true);
    try {
      await run();
      toast.add({ title: success, type: "success" });
      await refresh();
      return true;
    } catch (caught) {
      toast.add({ title: localizedError(caught, locale), type: "error" });
      await refresh();
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function seat(force: boolean) {
    if (!pending || chosenId === null || !floor || recommendation.kind === "loading") return;
    const table = floor.tables.find((tbl) => tbl.id === chosenId);
    setBusy(true);
    try {
      await api<CreateSeatingResponse>("/api/seatings", {
        method: "POST",
        body: {
          tableId: chosenId,
          partySize: pending.size,
          guestName: pending.name,
          reservationId: pending.kind === "reservation" ? pending.reservationId : undefined,
          waitlistId: pending.kind === "waitlist" ? pending.waitlistId : undefined,
          force,
        },
      });
      toast.add({
        title: t.seatedToast(pending.kind === "walk_in" ? t.theWalkIn : pending.name, table?.label ?? ""),
        type: "success",
      });
      stopSeating();
      await refresh();
    } catch (caught) {
      if (caught instanceof RequestError && caught.code === "upcoming_booking") {
        setConflict(localizedError(caught, locale));
      } else {
        toast.add({ title: localizedError(caught, locale), type: "error" });
        void loadRecommendation(pending);
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function onTableClick(table: TableView) {
    if (pending) {
      setChosenId(table.id);
      setConflict(null);
      return;
    }
    setSelectedId((current) => (current === table.id ? null : table.id));
  }

  const highlight: SeatingHighlight | null = useMemo(() => {
    if (!pending) return null;
    const options = recommendation.kind === "ready" ? recommendation.data.options : [];
    return {
      candidates: new Set(options.map((o) => o.tableId)),
      recommendedId: recommendation.kind === "ready" ? (recommendation.data.best?.tableId ?? null) : null,
      chosenId,
    };
  }, [pending, recommendation, chosenId]);

  if (!floor) {
    return error ? (
      <LoadError title={t.loadError} retry={t.retry} message={localizedError(error.cause, locale)} onRetry={refresh} />
    ) : (
      <FloorSkeleton label={t.loadingFloor} />
    );
  }

  const selected = floor.tables.find((tbl) => tbl.id === selectedId) ?? null;
  const waiting = floor.waitlist.length;
  const bookingsLeft = floor.stats.bookingsLeft;

  return (
    <div className="flex min-h-dvh flex-col">
      <StaffNav>
        <div className="tabular flex items-baseline gap-3 text-[13px] text-pencil max-sm:w-full">
          <span className="text-[15px] font-semibold text-ink">{floor.now.label}</span>
          <span>{t.seatsFilled(floor.stats.seatedCovers, floor.stats.totalSeats)}</span>
        </div>
        {error && (
          <span role="status" className="text-[13px] text-grease max-sm:w-full">
            {t.offline}
          </span>
        )}
        <Link
          href="/book"
          target="_blank"
          className="hidden items-center gap-1.5 rounded-md px-2 text-[13px] text-pencil underline-offset-4 hover:text-ink hover:underline xl:inline-flex"
        >
          {t.guestPage} <ExternalLink className="size-3.5" aria-hidden />
        </Link>
        <Button variant="outline" onClick={() => setBookingOpen(true)} aria-label={t.newBooking}>
          <CalendarPlus /> <span className="max-sm:sr-only">{t.newBooking}</span>
        </Button>
        <Button
          onClick={() => startSeating({ kind: "walk_in", name: WALK_IN_NAME, size: 2 })}
          aria-label={t.seatWalkIn}
        >
          <UserRoundPlus /> <span className="max-sm:sr-only">{t.seatWalkIn}</span>
        </Button>
      </StaffNav>

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-label={t.floor} className="floor-grid flex flex-col gap-3 p-3 md:p-6">
          <div role="radiogroup" aria-label={t.view} className="flex gap-1 self-start rounded-md border border-rule bg-card p-0.5">
            {(["floor", "timeline"] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={view === option}
                onClick={() => setView(option)}
                className={cn(
                  "h-10 rounded-[5px] px-3 text-[13px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                  view === option ? "bg-ink text-white" : "text-pencil hover:text-ink",
                )}
              >
                {option === "floor" ? t.floor : t.timeline}
              </button>
            ))}
          </div>
          <div className="-mx-3 overflow-x-auto px-3 md:mx-0 md:px-0">
            <div className={cn("md:min-w-0", view === "floor" ? "min-w-[560px]" : "min-w-[760px]")}>
              {view === "floor" ? (
                <FloorPlan
                  tables={floor.tables}
                  nowTime={floor.now.time}
                  selectedId={selectedId}
                  highlight={highlight}
                  onTableClick={onTableClick}
                />
              ) : (
                <Timeline
                  floor={floor}
                  onBookingClick={(booking) =>
                    startSeating(
                      { kind: "reservation", reservationId: booking.id, name: booking.guestName, size: booking.partySize },
                      booking.tableId,
                    )
                  }
                />
              )}
            </div>
          </div>
          {view === "floor" && (
            <>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 px-1 text-[13px] text-pencil" aria-label={t.legend}>
                {LEGEND.map((state) => (
                  <li key={state} className="flex items-center gap-2">
                    <span className={cn("size-3.5 rounded-[4px] border-2", SWATCH[state])} aria-hidden />
                    {t.state[state]}
                  </li>
                ))}
                <li className="flex items-center gap-2">
                  <span className="h-3.5 w-6 rounded-[4px] border-[1.5px] border-brass-ink bg-brass-ink" aria-hidden />
                  {t.bookingTag}
                </li>
              </ul>
              <p className="px-1 text-[13px] text-pencil md:hidden">{t.swipeHint}</p>
            </>
          )}
        </section>

        <aside
          ref={railRef}
          aria-label={t.rail}
          className="flex flex-col gap-4 border-rule bg-laminate p-4 max-lg:border-t lg:border-l md:p-5"
        >
          {pending ? (
            <SeatPanel
              party={pending}
              recommendation={recommendation}
              chosenId={chosenId}
              tables={floor.tables}
              conflict={conflict}
              submitting={busy}
              onChangeSize={(size) => {
                const next = { ...pending, size };
                setPending(next);
                setChosenId(null);
                void loadRecommendation(next);
              }}
              onChoose={(id) => {
                setChosenId(id);
                setConflict(null);
              }}
              onSeat={seat}
              onCancel={stopSeating}
              onWaitlist={() => {
                stopSeating();
                setTab("waitlist");
              }}
            />
          ) : (
            <>
              {selected && (
                <TablePanel
                  table={selected}
                  busy={busy}
                  onClose={() => setSelectedId(null)}
                  onPartyLeft={(table) =>
                    act(
                      () => api(`/api/seatings/${table.party?.seatingId}/leave`, { method: "POST" }),
                      t.readyToReset(table.label),
                    )
                  }
                  onReset={(table) =>
                    act(() => api(`/api/tables/${table.id}/reset`, { method: "POST" }), t.tableFree(table.label))
                  }
                  onSeatHere={(table) =>
                    startSeating({ kind: "walk_in", name: WALK_IN_NAME, size: Math.min(table.seats, 2) }, table.id)
                  }
                />
              )}
              <Tabs value={tab} onValueChange={(value) => setTab(value as "tonight" | "waitlist")} className="gap-3">
                <TabsList variant="line" className="h-10! w-full justify-start gap-6 border-b border-rule">
                  <TabsTrigger
                    value="tonight"
                    className="flex-none px-0 text-[15px] font-semibold text-pencil data-active:text-ink after:bg-bottle"
                  >
                    {t.today} <span className="tabular text-pencil">{bookingsLeft}</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="waitlist"
                    className="flex-none px-0 text-[15px] font-semibold text-pencil data-active:text-ink after:bg-bottle"
                  >
                    {t.waitlist} <span className="tabular text-pencil">{waiting}</span>
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="tonight" className="text-[15px]">
                  <BookingsList
                    bookings={floor.bookings}
                    nowTime={floor.now.time}
                    onSeat={(booking: BookingView) =>
                      startSeating(
                        { kind: "reservation", reservationId: booking.id, name: booking.guestName, size: booking.partySize },
                        booking.tableId,
                      )
                    }
                    onCancel={(booking) =>
                      act(
                        () => api(`/api/reservations/${booking.id}`, { method: "PATCH", body: { status: "cancelled" } }),
                        t.cancelledToast(booking.guestName, booking.time),
                      )
                    }
                    onNoShow={(booking) =>
                      act(
                        () => api(`/api/reservations/${booking.id}`, { method: "PATCH", body: { status: "no_show" } }),
                        t.noShowToast(booking.guestName, booking.tableLabel),
                      )
                    }
                  />
                </TabsContent>
                <TabsContent value="waitlist" className="text-[15px]">
                  <WaitlistPanel
                    entries={floor.waitlist}
                    onAdd={async (entry) => {
                      setBusy(true);
                      try {
                        const result = await api<CreateWaitlistResponse>("/api/waitlist", { method: "POST", body: entry });
                        toast.add({
                          title: t.addedToWaitlist(entry.guestName),
                          description: t.addedDetail(quoteLabel(result.entry.quotedMin, locale), result.entry.position),
                          type: "success",
                        });
                        await refresh();
                        return true;
                      } catch (caught) {
                        toast.add({ title: localizedError(caught, locale), type: "error" });
                        return false;
                      } finally {
                        setBusy(false);
                      }
                    }}
                    onSeat={(entry: WaitlistView) =>
                      startSeating({ kind: "waitlist", waitlistId: entry.id, name: entry.guestName, size: entry.partySize })
                    }
                    onRemove={(entry) =>
                      act(() => api(`/api/waitlist/${entry.id}`, { method: "DELETE" }), t.removedFromWaitlist(entry.guestName))
                    }
                  />
                </TabsContent>
              </Tabs>
            </>
          )}
        </aside>
      </div>

      <Sheet
        open={bookingOpen}
        onOpenChange={(open) => {
          setBookingOpen(open);
          if (!open) void refresh();
        }}
      >
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-[560px]">
          <SheetHeader className="px-6 pt-6">
            <SheetTitle className="text-[22px] font-bold">{t.newBooking}</SheetTitle>
          </SheetHeader>
          <div className="px-6 pb-8">
            <BookingForm today={floor.now.date} nowTime={floor.now.time} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function FloorSkeleton({ label }: { label: string }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 gap-4 p-6 lg:grid-cols-[1fr_400px]" aria-busy="true" aria-label={label}>
      <Skeleton className="aspect-[1000/620] w-full rounded-[10px]" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    </div>
  );
}

function LoadError({
  title,
  retry,
  message,
  onRetry,
}: {
  title: string;
  retry: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 p-6">
      <h1 className="text-[22px] font-bold">{title}</h1>
      <p className="text-pencil">{message}</p>
      <Button onClick={onRetry}>{retry}</Button>
    </div>
  );
}
