"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarPlus, ExternalLink, UserRoundPlus } from "lucide-react";
import { BookingForm } from "@/components/book/booking-form";
import { FloorPlan, LEGEND, stateLabel, type SeatingHighlight } from "@/components/floor/floor-plan";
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
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { api, errorMessage, RequestError } from "@/lib/api";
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

export function HostStand() {
  const { floor, error, refresh } = useFloor();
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

  const loadRecommendation = useCallback(async (party: PendingParty, preferTableId?: number) => {
    setRecommendation({ kind: "loading" });
    setConflict(null);
    const query = new URLSearchParams({ party: String(party.size) });
    if (party.kind === "reservation") query.set("reservationId", party.reservationId);
    try {
      const data = await api<RecommendationResponse>(`/api/recommendation?${query}`);
      setRecommendation({ kind: "ready", data });
      const preferred = data.options.find((o) => o.tableId === preferTableId);
      setChosenId(preferred?.tableId ?? data.best?.tableId ?? null);
    } catch (caught) {
      setRecommendation({ kind: "error", message: errorMessage(caught) });
      setChosenId(null);
    }
  }, []);

  function startSeating(party: PendingParty, preferTableId?: number) {
    setView("floor");
    setPending(party);
    setSelectedId(null);
    setChosenId(null);
    void loadRecommendation(party, preferTableId);
    railRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function stopSeating() {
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
      toast.add({ title: errorMessage(caught), type: "error" });
      await refresh();
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function seat(force: boolean) {
    if (!pending || chosenId === null || !floor) return;
    const table = floor.tables.find((t) => t.id === chosenId);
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
      toast.add({ title: `Seated ${pending.kind === "walk_in" ? "walk-in" : pending.name} at ${table?.label ?? "the table"}`, type: "success" });
      stopSeating();
      await refresh();
    } catch (caught) {
      if (caught instanceof RequestError && caught.code === "upcoming_booking") {
        setConflict(caught.message);
      } else {
        toast.add({ title: errorMessage(caught), type: "error" });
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
    return error ? <LoadError message={error} onRetry={refresh} /> : <FloorSkeleton />;
  }

  const selected = floor.tables.find((t) => t.id === selectedId) ?? null;
  const waiting = floor.waitlist.length;
  const bookingsLeft = floor.stats.bookingsLeft;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-rule bg-card px-4 py-3 md:px-6">
        <div className="flex items-baseline gap-3">
          <span className="font-heading text-[22px] font-bold text-bottle">Floorbook</span>
          <span className="hidden text-pencil sm:inline">Juniper Table</span>
        </div>
        <div className="tabular flex items-baseline gap-4 text-[15px] max-sm:order-last max-sm:w-full">
          <span className="font-semibold">{floor.now.label}</span>
          <span className="text-pencil">
            <span className="font-semibold text-ink">{floor.stats.seatedCovers}</span> of {floor.stats.totalSeats} seats filled
          </span>
        </div>
        {error && (
          <span role="status" className="text-[13px] text-grease">
            Offline: showing the floor from the last update.
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/book"
            target="_blank"
            className="hidden items-center gap-1.5 rounded-md px-2 text-[13px] text-pencil underline-offset-4 hover:text-ink hover:underline lg:inline-flex"
          >
            Guest booking page <ExternalLink className="size-3.5" aria-hidden />
          </Link>
          <Button variant="outline" onClick={() => setBookingOpen(true)}>
            <CalendarPlus /> <span className="max-sm:sr-only">New booking</span>
          </Button>
          <Button onClick={() => startSeating({ kind: "walk_in", name: "Walk-in", size: 2 })}>
            <UserRoundPlus /> <span className="max-sm:sr-only">Seat a walk-in</span>
          </Button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-label="Floor" className="floor-grid flex flex-col gap-3 p-3 md:p-6">
          <div role="radiogroup" aria-label="View" className="flex gap-1 self-start rounded-md border border-rule bg-card p-0.5">
            {(["floor", "timeline"] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={view === option}
                onClick={() => setView(option)}
                className={cn(
                  "h-8 rounded-[5px] px-3 text-[13px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                  view === option ? "bg-ink text-white" : "text-pencil hover:text-ink",
                )}
              >
                {option === "floor" ? "Floor" : "Timeline"}
              </button>
            ))}
          </div>
          <div className="-mx-3 overflow-x-auto px-3 md:mx-0 md:px-0">
            <div className={cn("md:min-w-0", view === "floor" ? "min-w-[620px]" : "min-w-[760px]")}>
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
          <ul className="flex flex-wrap gap-x-5 gap-y-2 px-1 text-[13px] text-pencil" aria-label="Legend">
            {LEGEND.map((state) => (
              <li key={state} className="flex items-center gap-2">
                <span className={cn("size-3.5 rounded-[4px] border-2", SWATCH[state])} aria-hidden />
                {stateLabel(state)}
              </li>
            ))}
            <li className="flex items-center gap-2">
              <span className="h-3.5 w-6 rounded-[4px] border-[1.5px] border-brass bg-brass" aria-hidden />
              Booking tag
            </li>
          </ul>
        </section>

        <aside
          ref={railRef}
          aria-label="Bookings and waitlist"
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
                      `${table.label} is ready to reset`,
                    )
                  }
                  onReset={(table) =>
                    act(() => api(`/api/tables/${table.id}/reset`, { method: "POST" }), `${table.label} is free`)
                  }
                  onSeatHere={(table) => startSeating({ kind: "walk_in", name: "Walk-in", size: Math.min(table.seats, 2) }, table.id)}
                />
              )}
              <Tabs value={tab} onValueChange={(value) => setTab(value as "tonight" | "waitlist")} className="gap-3">
                <TabsList className="h-10 w-full bg-secondary">
                  <TabsTrigger value="tonight" className="text-[15px]">
                    Today <span className="tabular text-pencil">{bookingsLeft}</span>
                  </TabsTrigger>
                  <TabsTrigger value="waitlist" className="text-[15px]">
                    Waitlist <span className="tabular text-pencil">{waiting}</span>
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="tonight">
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
                        `Cancelled ${booking.guestName} at ${booking.time}`,
                      )
                    }
                    onNoShow={(booking) =>
                      act(
                        () => api(`/api/reservations/${booking.id}`, { method: "PATCH", body: { status: "no_show" } }),
                        `${booking.guestName} marked as no-show; ${booking.tableLabel} is released`,
                      )
                    }
                  />
                </TabsContent>
                <TabsContent value="waitlist">
                  <WaitlistPanel
                    entries={floor.waitlist}
                    onAdd={async (entry) => {
                      setBusy(true);
                      try {
                        const result = await api<CreateWaitlistResponse>("/api/waitlist", { method: "POST", body: entry });
                        toast.add({
                          title: `${entry.guestName} added to the waitlist`,
                          description: `${quoteLabel(result.entry.quotedMin)}. Position ${result.entry.position} in line.`,
                          type: "success",
                        });
                        await refresh();
                        return true;
                      } catch (caught) {
                        toast.add({ title: errorMessage(caught), type: "error" });
                        return false;
                      } finally {
                        setBusy(false);
                      }
                    }}
                    onSeat={(entry: WaitlistView) =>
                      startSeating({ kind: "waitlist", waitlistId: entry.id, name: entry.guestName, size: entry.partySize })
                    }
                    onRemove={(entry) =>
                      act(() => api(`/api/waitlist/${entry.id}`, { method: "DELETE" }), `${entry.guestName} removed from the waitlist`)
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
            <SheetTitle className="text-[22px] font-bold">New booking</SheetTitle>
          </SheetHeader>
          <div className="px-6 pb-8">
            <BookingForm today={floor.now.date} nowTime={floor.now.time} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function FloorSkeleton() {
  return (
    <div className="grid min-h-dvh grid-cols-1 gap-4 p-6 lg:grid-cols-[1fr_400px]" aria-busy="true" aria-label="Loading the floor">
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

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 p-6">
      <h1 className="text-[22px] font-bold">The floor didn&apos;t load</h1>
      <p className="text-pencil">{message}</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
