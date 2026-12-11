"use client";

import { useState } from "react";
import { EllipsisVertical, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { durationLabel, minutesOf } from "@/lib/dates";
import { useLocale, useMessages, type Locale } from "@/lib/i18n";
import { floorMessages } from "@/lib/i18n/messages/floor";
import {
  createWaitlistBody,
  MAX_PARTY,
  type BookingView,
  type RecommendationResponse,
  type TableView,
  type WaitlistView,
} from "@/shared/contract";

export type PendingParty =
  | { kind: "reservation"; reservationId: string; name: string; size: number }
  | { kind: "waitlist"; waitlistId: string; name: string; size: number }
  | { kind: "walk_in"; name: string; size: number };

const PARTY_SIZES = Array.from({ length: MAX_PARTY }, (_, i) => i + 1);

export function PartySizePicker({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (size: number) => void;
  label?: string;
}) {
  const t = useMessages(floorMessages);
  return (
    <div role="radiogroup" aria-label={label ?? t.partySize} className="grid grid-cols-8 gap-1">
      {PARTY_SIZES.map((size) => (
        <button
          key={size}
          type="button"
          role="radio"
          aria-checked={value === size}
          onClick={() => onChange(size)}
          className={cn(
            "tabular h-10 rounded-md border text-[15px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
            value === size
              ? "border-bottle bg-bottle text-white"
              : "border-rule bg-card hover:border-bottle/60",
          )}
        >
          {size}
        </button>
      ))}
    </div>
  );
}

/* ---------- Tonight ---------- */

export function BookingsList({
  bookings,
  nowTime,
  onSeat,
  onCancel,
  onNoShow,
}: {
  bookings: BookingView[];
  nowTime: string;
  onSeat: (booking: BookingView) => void;
  onCancel: (booking: BookingView) => void;
  onNoShow: (booking: BookingView) => void;
}) {
  const t = useMessages(floorMessages);
  if (bookings.length === 0) {
    return <p className="px-1 py-8 text-pencil">{t.noBookings}</p>;
  }
  const upcoming = bookings.filter((b) => b.status === "booked").length;
  return (
    <div className="flex flex-col">
      {upcoming === 0 && (
        <p className="px-1 pb-3 text-pencil">{t.noMoreBookings}</p>
      )}
      <ul className="divide-y divide-rule">
        {bookings.map((booking) => (
          <BookingRow
            key={booking.id}
            booking={booking}
            nowTime={nowTime}
            onSeat={onSeat}
            onCancel={onCancel}
            onNoShow={onNoShow}
          />
        ))}
      </ul>
    </div>
  );
}

function BookingRow({
  booking,
  nowTime,
  onSeat,
  onCancel,
  onNoShow,
}: {
  booking: BookingView;
  nowTime: string;
  onSeat: (booking: BookingView) => void;
  onCancel: (booking: BookingView) => void;
  onNoShow: (booking: BookingView) => void;
}) {
  const active = booking.status === "booked";
  const closed = booking.status === "cancelled" || booking.status === "no_show";
  const t = useMessages(floorMessages);
  const lateBy = minutesOf(nowTime) - minutesOf(booking.time);
  const dueSoon = booking.late || -lateBy <= 30;
  return (
    <li className="flex gap-3 py-3">
      <span className="tabular w-12 shrink-0 pt-0.5 text-[17px] font-semibold">{booking.time}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("truncate text-[15px] font-semibold", !active && "text-pencil", closed && "line-through")}>
          {booking.guestName}, {booking.partySize}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-pencil">
          <span className="rounded border border-rule bg-card px-1.5 font-semibold text-ink">
            {booking.tableLabel}
          </span>
          <BookingStatus booking={booking} lateBy={lateBy} />
        </span>
        {booking.notes && <span className="truncate text-[13px] text-pencil italic">{booking.notes}</span>}
      </div>
      {active && (
        <div className="flex shrink-0 items-start gap-1">
          <Button variant={dueSoon ? "default" : "outline"} onClick={() => onSeat(booking)}>
            {t.seat}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button size="icon" variant="ghost" aria-label={t.moreFor(booking.guestName)} />}
            >
              <EllipsisVertical />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              {booking.late && <DropdownMenuItem onClick={() => onNoShow(booking)}>{t.markNoShow}</DropdownMenuItem>}
              <DropdownMenuItem variant="destructive" onClick={() => onCancel(booking)}>
                {t.cancelBooking}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </li>
  );
}

function BookingStatus({ booking, lateBy }: { booking: BookingView; lateBy: number }) {
  const locale = useLocale();
  const t = floorMessages[locale];
  switch (booking.status) {
    case "booked":
      return booking.late ? (
        <span className="font-semibold text-grease">{t.late(durationLabel(lateBy, locale))}</span>
      ) : null;
    case "seated":
      return <span className="font-semibold text-bottle">{t.statusSeated}</span>;
    case "completed":
      return <span>{t.statusFinished}</span>;
    case "cancelled":
      return <span>{t.statusCancelled}</span>;
    case "no_show":
      return <span>{t.statusNoShow}</span>;
  }
}

/* ---------- Waitlist ---------- */

export function quoteLabel(quotedMin: number | null, locale: Locale = "en"): string {
  const t = floorMessages[locale];
  if (quotedMin === null) return t.quoteNone;
  if (quotedMin === 0) return t.quoteNow;
  return t.quoteAbout(durationLabel(quotedMin, locale));
}

export function WaitlistPanel({
  entries,
  onAdd,
  onSeat,
  onRemove,
}: {
  entries: WaitlistView[];
  onAdd: (entry: { guestName: string; phone: string; partySize: number }) => Promise<boolean>;
  onSeat: (entry: WaitlistView) => void;
  onRemove: (entry: WaitlistView) => void;
}) {
  const locale = useLocale();
  const t = floorMessages[locale];
  const [form, setForm] = useState({ guestName: "", phone: "", partySize: 2 });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createWaitlistBody.safeParse(form);
    if (!parsed.success) {
      setError(locale === "en" ? (parsed.error.issues[0]?.message ?? t.checkDetails) : t.checkDetails);
      return;
    }
    setError(null);
    setSaving(true);
    const ok = await onAdd(form);
    setSaving(false);
    if (ok) setForm({ guestName: "", phone: "", partySize: 2 });
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={submit} noValidate className="flex flex-col gap-3 rounded-[10px] border border-rule bg-card p-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <Label htmlFor="wl-name">{t.name}</Label>
            <Input
              id="wl-name"
              maxLength={60}
              value={form.guestName}
              onChange={(e) => setForm({ ...form, guestName: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="wl-phone">{t.phone}</Label>
            <Input
              id="wl-phone"
              type="tel"
              inputMode="tel"
              maxLength={20}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
        </div>
        <PartySizePicker value={form.partySize} onChange={(partySize) => setForm({ ...form, partySize })} />
        {error && (
          <p role="alert" className="text-[13px] text-grease">
            {error}
          </p>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? <Spinner /> : <UserPlus />}
          {t.addToWaitlist}
        </Button>
      </form>

      {entries.length === 0 ? (
        <p className="px-1 text-pencil">{t.nobodyWaiting}</p>
      ) : (
        <ol className="divide-y divide-rule">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 py-3">
              <span className="tabular w-9 shrink-0 text-[13px] font-semibold text-pencil">
                {t.position(entry.position)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[15px] font-semibold">
                  {entry.guestName}, {entry.partySize}
                </span>
                <span className="tabular text-[13px] text-pencil">
                  <span className={cn("font-semibold", entry.quotedMin === 0 ? "text-bottle" : "text-brass-ink")}>
                    {quoteLabel(entry.quotedMin, locale)}
                  </span>
                  , {t.waitingFor(durationLabel(entry.waitedMin, locale))}
                </span>
              </div>
              <Button variant={entry.quotedMin === 0 ? "default" : "outline"} onClick={() => onSeat(entry)}>
                {t.seat}
              </Button>
              <Button size="icon" variant="ghost" aria-label={t.removeFromWaitlist(entry.guestName)} onClick={() => onRemove(entry)}>
                <X />
              </Button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* ---------- Seating flow ---------- */

export type RecommendationState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: RecommendationResponse };

export function SeatPanel({
  party,
  recommendation,
  chosenId,
  tables,
  conflict,
  submitting,
  onChangeSize,
  onChoose,
  onSeat,
  onCancel,
  onWaitlist,
}: {
  party: PendingParty;
  recommendation: RecommendationState;
  chosenId: number | null;
  tables: TableView[];
  conflict: string | null;
  submitting: boolean;
  onChangeSize: (size: number) => void;
  onChoose: (tableId: number) => void;
  onSeat: (force: boolean) => void;
  onCancel: () => void;
  onWaitlist: () => void;
}) {
  const t = useMessages(floorMessages);
  const chosen = tables.find((table) => table.id === chosenId) ?? null;
  const data = recommendation.kind === "ready" ? recommendation.data : null;
  const chosenOption = data?.options.find((o) => o.tableId === chosenId);
  const title = party.kind === "walk_in" ? t.seatWalkInTitle(party.size) : t.seatPartyTitle(party.name, party.size);

  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[22px] leading-tight font-bold">{title}</h2>
        <Button variant="ghost" onClick={onCancel}>
          {t.back}
        </Button>
      </div>

      {party.kind === "walk_in" && <PartySizePicker value={party.size} onChange={onChangeSize} label={t.walkInPartySize} />}

      {recommendation.kind === "loading" && (
        <p className="flex items-center gap-2 text-pencil">
          <Spinner /> {t.finding}
        </p>
      )}
      {recommendation.kind === "error" && <p className="text-grease">{recommendation.message}</p>}

      {data && data.best && (
        <div className="flex gap-3 rounded-[10px] border border-brass/50 bg-brass-tint/60 p-3">
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{t.bestTable(data.best.label)}</span>
            <span className="text-[13px] text-brass-ink">{data.best.reason}</span>
          </div>
        </div>
      )}
      {data && !data.best && data.options.length === 0 && (
        <div className="flex flex-col gap-3 rounded-[10px] border border-rule bg-card p-3">
          <p>{t.noTableFits(party.size)}</p>
          {party.kind === "walk_in" && (
            <Button variant="outline" onClick={onWaitlist}>
              {t.addThemToWaitlist}
            </Button>
          )}
        </div>
      )}
      {data && !data.best && data.options.length > 0 && (
        <p className="text-pencil">{t.noneForWholeMeal}</p>
      )}

      {data && data.options.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] text-pencil">{t.orTapAnother}</span>
          <div className="flex flex-wrap gap-1.5">
            {data.options.map((option) => (
              <button
                key={option.tableId}
                type="button"
                onClick={() => onChoose(option.tableId)}
                aria-pressed={chosenId === option.tableId}
                className={cn(
                  "h-10 min-w-12 rounded-md border px-2.5 font-heading text-[15px] font-bold transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                  chosenId === option.tableId
                    ? "border-brass-ink bg-brass-ink text-white"
                    : option.fits
                      ? "border-rule bg-card hover:border-brass"
                      : "border-dashed border-brass/70 bg-card text-brass-ink hover:border-brass",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {chosenOption?.warning && !conflict && (
        <p className="rounded-md bg-brass-tint px-3 py-2 text-[13px] text-brass-ink">{chosenOption.warning}</p>
      )}
      {conflict && (
        <p role="alert" className="rounded-md bg-grease/8 px-3 py-2 text-grease">
          {conflict}
        </p>
      )}

      {chosen && (
        <Button
          size="lg"
          disabled={submitting || recommendation.kind === "loading"}
          onClick={() => onSeat(conflict !== null)}
          className="w-full"
        >
          {submitting && <Spinner />}
          {conflict
            ? t.seatAnywayAt(chosen.label)
            : party.kind === "walk_in"
              ? t.seatThemAt(chosen.label)
              : t.seatNameAt(party.name, chosen.label)}
        </Button>
      )}
    </section>
  );
}

/* ---------- Selected table ---------- */

export function TablePanel({
  table,
  busy,
  onClose,
  onPartyLeft,
  onReset,
  onSeatHere,
}: {
  table: TableView;
  busy: boolean;
  onClose: () => void;
  onPartyLeft: (table: TableView) => void;
  onReset: (table: TableView) => void;
  onSeatHere: (table: TableView) => void;
}) {
  const locale = useLocale();
  const t = floorMessages[locale];
  const occupied = table.state === "seated" || table.state === "running_long";
  const over = occupied && table.party ? table.party.elapsedMin - table.party.expectedMin : 0;
  return (
    <section aria-label={t.tableAria(table.label)} className="flex flex-col gap-3 rounded-[10px] border border-rule bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col">
          <h2 className="text-[22px] leading-tight font-bold">
            {table.label} <span className="font-sans text-[15px] font-medium text-pencil">{t.seats(table.seats)}</span>
          </h2>
          <span className={cn("text-[13px] font-semibold", over > 0 ? "text-grease" : "text-pencil")}>
            {t.state[table.state]}
          </span>
        </div>
        <Button variant="ghost" size="icon" aria-label={t.closeTable} onClick={onClose}>
          <X />
        </Button>
      </div>
      {occupied && table.party && (
        <p className="tabular">
          {t.seatedFor(
            table.party.name,
            table.party.size,
            durationLabel(table.party.elapsedMin, locale),
            durationLabel(table.party.expectedMin, locale),
          )}
          {over > 0 && <span className="text-grease">, {t.over(durationLabel(over, locale))}</span>}
        </p>
      )}
      {table.state === "needs_reset" && <p>{t.needsResetText}</p>}
      {table.next && (
        <p className="tabular text-[13px] text-brass-ink">
          {t.nextBooking(table.next.time, table.next.name, table.next.size)}
        </p>
      )}
      {occupied && table.party && (
        <Button variant="outline" disabled={busy} onClick={() => onPartyLeft(table)}>
          {t.partyLeft}
        </Button>
      )}
      {table.state === "needs_reset" && (
        <Button disabled={busy} onClick={() => onReset(table)}>
          {t.markReset}
        </Button>
      )}
      {(table.state === "free" || table.state === "reserved_soon") && (
        <Button disabled={busy} onClick={() => onSeatHere(table)}>
          {t.seatWalkInHere}
        </Button>
      )}
    </section>
  );
}
