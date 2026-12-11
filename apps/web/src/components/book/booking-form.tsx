"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api, errorMessage, RequestError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { addDays, dayChipLabel, longDateLabel } from "@/lib/dates";
import {
  createReservationBody,
  MAX_PARTY,
  type AvailabilityResponse,
  type CreateReservationResponse,
  type ReservationView,
  type Slot,
} from "@/shared/contract";

const DAYS_SHOWN = 14;
const PARTY_SIZES = Array.from({ length: MAX_PARTY }, (_, i) => i + 1);
const SERVICES = [
  { name: "Lunch", from: "00:00", to: "14:59" },
  { name: "Afternoon", from: "15:00", to: "17:59" },
  { name: "Dinner", from: "18:00", to: "23:59" },
];

type SlotsState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; slots: Slot[] };

export function BookingForm({ today, nowTime }: { today: string; nowTime: string }) {
  const [party, setParty] = useState(2);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotsState>({ kind: "loading" });
  const [details, setDetails] = useState({ guestName: "", phone: "", notes: "" });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState<ReservationView | null>(null);

  const days = useMemo(
    () => Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(today, i)),
    [today],
  );

  const loadSlots = useCallback(async (forDate: string, forParty: number) => {
    setSlots({ kind: "loading" });
    try {
      const data = await api<AvailabilityResponse>(
        `/api/availability?date=${forDate}&party=${forParty}`,
      );
      setSlots({ kind: "ready", slots: data.slots });
    } catch (caught) {
      setSlots({ kind: "error", message: errorMessage(caught) });
    }
  }, []);

  useEffect(() => {
    // Fetch the times whenever party size or date changes; state is set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadSlots(date, party);
  }, [date, party, loadSlots]);

  function choose(next: { party?: number; date?: string }) {
    if (next.party !== undefined) setParty(next.party);
    if (next.date !== undefined) setDate(next.date);
    setTime(null);
    setFormError(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!time) {
      setFormError("Pick a time first.");
      return;
    }
    const body = { ...details, partySize: party, date, time };
    const parsed = createReservationBody.safeParse(body);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check the details and try again.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await api<CreateReservationResponse>("/api/reservations", {
        method: "POST",
        body,
      });
      setBooked(result.reservation);
    } catch (caught) {
      setFormError(errorMessage(caught));
      if (caught instanceof RequestError && caught.code === "slot_taken") {
        setTime(null);
        void loadSlots(date, party);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (booked) {
    return (
      <Confirmation
        reservation={booked}
        onAgain={() => {
          setBooked(null);
          setTime(null);
          setDetails({ guestName: "", phone: "", notes: "" });
          void loadSlots(date, party);
        }}
      />
    );
  }

  const visibleSlots =
    slots.kind === "ready"
      ? slots.slots.filter((slot) => date !== today || slot.time > nowTime)
      : [];
  const anyOpen = visibleSlots.some((slot) => slot.available);

  return (
    <form onSubmit={submit} className="flex flex-col gap-7" noValidate>
      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="mb-3 flex items-center gap-2 text-[17px] font-semibold">
          <Users className="size-[18px] text-pencil" aria-hidden />
          How many guests?
        </legend>
        <div className="grid grid-cols-8 gap-1.5">
          {PARTY_SIZES.map((size) => (
            <ChipButton
              key={size}
              selected={party === size}
              onClick={() => choose({ party: size })}
              aria-label={`${size} ${size === 1 ? "guest" : "guests"}`}
              className="tabular h-11 text-base"
            >
              {size}
            </ChipButton>
          ))}
        </div>
        <p className="text-[13px] text-pencil">
          For 9 or more guests, call us on +91 22 4000 1234.
        </p>
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="mb-3 flex items-center gap-2 text-[17px] font-semibold">
          <CalendarCheck className="size-[18px] text-pencil" aria-hidden />
          Which day?
        </legend>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {days.map((day) => {
            const label = dayChipLabel(day, today);
            return (
              <ChipButton
                key={day}
                selected={date === day}
                onClick={() => choose({ date: day })}
                className="h-14 min-w-[72px] shrink-0 flex-col gap-0 px-3 whitespace-nowrap"
              >
                <span className="text-[13px] font-medium opacity-80">{label.top}</span>
                <span className="tabular text-base font-semibold">{label.bottom}</span>
              </ChipButton>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="mb-3 text-[17px] font-semibold">What time?</legend>
        {slots.kind === "loading" && (
          <div className="flex h-24 items-center gap-2 text-pencil">
            <Spinner /> Checking tables for {party}…
          </div>
        )}
        {slots.kind === "error" && (
          <div className="flex items-center justify-between gap-3 rounded-[10px] border border-grease/30 bg-card p-3 text-grease">
            <span>{slots.message}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => loadSlots(date, party)}>
              Try again
            </Button>
          </div>
        )}
        {slots.kind === "ready" && !anyOpen && (
          <p className="rounded-[10px] border border-rule bg-card p-4 text-pencil">
            No tables for {party} left on {longDateLabel(date)}. Try another day, or a smaller party.
          </p>
        )}
        {slots.kind === "ready" && anyOpen && (
          <div className="flex flex-col gap-4">
            {SERVICES.map((service) => {
              const inService = visibleSlots.filter(
                (slot) => slot.time >= service.from && slot.time <= service.to,
              );
              if (inService.length === 0) return null;
              return (
                <div key={service.name} className="flex flex-col gap-2">
                  <h3 className="text-[13px] font-medium text-pencil">{service.name}</h3>
                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                    {inService.map((slot) => (
                      <ChipButton
                        key={slot.time}
                        selected={time === slot.time}
                        disabled={!slot.available}
                        onClick={() => {
                          setTime(slot.time);
                          setFormError(null);
                        }}
                        aria-label={slot.available ? slot.time : `${slot.time}, fully booked`}
                        className="tabular h-10 text-[15px] disabled:line-through disabled:opacity-40"
                      >
                        {slot.time}
                      </ChipButton>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-4" disabled={!time}>
        <legend className="mb-3 text-[17px] font-semibold">Your details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="guestName">Name</Label>
            <Input
              id="guestName"
              autoComplete="name"
              maxLength={60}
              required
              value={details.guestName}
              onChange={(e) => setDetails({ ...details, guestName: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              maxLength={20}
              required
              placeholder="+91 98200 12345"
              value={details.phone}
              onChange={(e) => setDetails({ ...details, phone: e.target.value })}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="notes">
            Anything we should know? <span className="font-normal text-pencil">Optional</span>
          </Label>
          <Textarea
            id="notes"
            maxLength={280}
            placeholder="Allergies, a high chair, a birthday"
            value={details.notes}
            onChange={(e) => setDetails({ ...details, notes: e.target.value })}
          />
        </div>
      </fieldset>

      <div className="flex flex-col gap-3">
        {formError && (
          <p role="alert" className="rounded-md bg-grease/8 px-3 py-2 text-grease">
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" disabled={!time || submitting} className="w-full">
          {submitting && <Spinner />}
          {time
            ? `Book a table for ${party} at ${time}`
            : "Pick a time to book"}
        </Button>
      </div>
    </form>
  );
}

function ChipButton({
  selected,
  className,
  ...props
}: React.ComponentProps<"button"> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center justify-center rounded-md border font-semibold transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        selected
          ? "border-bottle bg-bottle text-white"
          : "border-rule bg-card text-ink hover:border-bottle/60 enabled:hover:bg-seated-tint/50",
        "disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    />
  );
}

function Confirmation({
  reservation,
  onAgain,
}: {
  reservation: ReservationView;
  onAgain: () => void;
}) {
  return (
    <div className="flex flex-col gap-6" role="status">
      <div className="flex flex-col gap-2">
        <p className="text-pencil">Your table is booked</p>
        <p className="font-heading text-[44px] leading-none font-bold tracking-tight text-bottle">
          {reservation.code}
        </p>
        <p className="text-[13px] text-pencil">Show this code at the host stand.</p>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y border-rule py-4">
        <dt className="text-pencil">Name</dt>
        <dd className="font-semibold">{reservation.guestName}</dd>
        <dt className="text-pencil">Party</dt>
        <dd className="font-semibold">
          {reservation.partySize} {reservation.partySize === 1 ? "guest" : "guests"}
        </dd>
        <dt className="text-pencil">When</dt>
        <dd className="tabular font-semibold">
          {longDateLabel(reservation.date)} at {reservation.time}
        </dd>
      </dl>
      <p className="text-pencil">
        We hold tables for 15 minutes after the booking time. To change or cancel, call +91 22 4000
        1234 with your code.
      </p>
      <Button variant="outline" onClick={onAgain} className="self-start">
        Book another table
      </Button>
    </div>
  );
}
