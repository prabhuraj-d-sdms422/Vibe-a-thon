"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { FloorPlan, type SeatingHighlight } from "@/components/floor/floor-plan";
import { downloadReceipt } from "@/components/book/receipt";
import { api, RequestError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { addDays, dayChipLabel, longDateLabel } from "@/lib/dates";
import { useLocale, useMessages } from "@/lib/i18n";
import { localizedError } from "@/lib/i18n/errors";
import { bookMessages } from "@/lib/i18n/messages/book";
import {
  createReservationBody,
  MAX_PARTY,
  type AvailabilityResponse,
  type CreateReservationResponse,
  type ReservationView,
  type Slot,
  type TableChoice,
  type TableChoicesResponse,
  type TableView,
} from "@/shared/contract";

const DAYS_FIRST = 7;
const DAYS_MORE = 14;
const PARTY_SIZES = Array.from({ length: MAX_PARTY }, (_, i) => i + 1);
const SERVICES = [
  { key: "lunch", from: "00:00", to: "14:59" },
  { key: "afternoon", from: "15:00", to: "17:59" },
  { key: "dinner", from: "18:00", to: "23:59" },
] as const;
type ServiceKey = (typeof SERVICES)[number]["key"];
const RESTAURANT_PHONE = "+91 22 4000 1234";
const RESTAURANT_TEL = "tel:+912240001234";
const TOTAL_STEPS = 5;

type Step = 1 | 2 | 3 | 4 | 5;
type Load<T> = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; data: T };
type SeatMode = "best" | "map";

/** A booking the assistant proposed; the guest still checks it and presses Book. */
export type BookingPreset = { partySize: number; date: string; time: string };

/** Ignores responses that arrive after a newer request of the same kind was sent. */
function useLatest() {
  const counter = useRef(0);
  return useCallback(() => {
    const id = ++counter.current;
    return () => id === counter.current;
  }, []);
}

/**
 * The guest's booking, one question per screen: guests, day, time, where to sit, details.
 * Answers so far stay visible as a row of chips; tapping one goes back to that question.
 */
export function BookingForm({ today, nowTime, preset }: { today: string; nowTime: string; preset?: BookingPreset }) {
  const t = useMessages(bookMessages);
  const locale = useLocale();
  const [step, setStep] = useState<Step>(preset ? 4 : 1);
  const [party, setParty] = useState(preset?.partySize ?? 2);
  const [date, setDate] = useState(preset?.date ?? today);
  const [time, setTime] = useState<string | null>(preset?.time ?? null);
  const [showMoreDays, setShowMoreDays] = useState(false);
  const [service, setService] = useState<ServiceKey | null>(null);
  const [slots, setSlots] = useState<Load<Slot[]>>({ kind: "loading" });
  const [seatMode, setSeatMode] = useState<SeatMode>("best");
  const [choices, setChoices] = useState<Load<TableChoicesResponse>>({ kind: "idle" });
  const [tableId, setTableId] = useState<number | null>(null);
  const [details, setDetails] = useState({ guestName: "", phone: "", notes: "" });
  const [noteOpen, setNoteOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState<ReservationView | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextSlotsRequest = useLatest();
  const nextChoicesRequest = useLatest();

  const days = useMemo(() => {
    const list = Array.from({ length: showMoreDays ? DAYS_MORE : DAYS_FIRST }, (_, i) => addDays(today, i));
    return list.includes(date) ? list : [...list, date];
  }, [today, date, showMoreDays]);

  const loadSlots = useCallback(
    async (forDate: string, forParty: number) => {
      const isCurrent = nextSlotsRequest();
      setSlots({ kind: "loading" });
      try {
        const data = await api<AvailabilityResponse>(`/api/availability?date=${forDate}&party=${forParty}`);
        if (isCurrent()) setSlots({ kind: "ready", data: data.slots });
      } catch (caught) {
        if (isCurrent()) setSlots({ kind: "error", message: localizedError(caught, locale) });
      }
    },
    [nextSlotsRequest, locale],
  );

  const loadChoices = useCallback(
    async (forDate: string, forTime: string, forParty: number) => {
      const isCurrent = nextChoicesRequest();
      setChoices({ kind: "loading" });
      try {
        const data = await api<TableChoicesResponse>(
          `/api/availability/tables?date=${forDate}&time=${forTime}&party=${forParty}`,
        );
        if (isCurrent()) setChoices({ kind: "ready", data });
      } catch (caught) {
        if (isCurrent()) setChoices({ kind: "error", message: localizedError(caught, locale) });
      }
    },
    [nextChoicesRequest, locale],
  );

  useEffect(() => {
    // Fetch the times whenever party size or date changes; state is set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadSlots(date, party);
  }, [date, party, loadSlots]);

  function goTo(next: Step) {
    setStep(next);
    setFormError(null);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function resetTable() {
    setTableId(null);
    setChoices({ kind: "idle" });
  }

  function chooseParty(size: number) {
    setParty(size);
    setTime(null);
    resetTable();
    goTo(2);
  }

  function chooseDay(day: string) {
    setDate(day);
    setTime(null);
    setService(null);
    resetTable();
    goTo(3);
  }

  function chooseTime(slotTime: string) {
    setTime(slotTime);
    resetTable();
    if (seatMode === "map") void loadChoices(date, slotTime, party);
    goTo(4);
  }

  function chooseSeatMode(mode: SeatMode) {
    setSeatMode(mode);
    setFormError(null);
    if (mode === "best") resetTable();
    else if (time) void loadChoices(date, time, party);
  }

  function confirmSeat() {
    if (seatMode === "map" && tableId === null) {
      setFormError(t.pickTableFirst);
      return;
    }
    goTo(5);
  }

  function fieldMessage(field: PropertyKey | undefined): string {
    if (field === "guestName") return t.nameInvalid;
    if (field === "phone") return t.phoneInvalid;
    if (field === "notes") return t.notesInvalid;
    return t.checkDetails;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!time) {
      goTo(3);
      return;
    }
    const body = {
      ...details,
      partySize: party,
      date,
      time,
      ...(seatMode === "map" && tableId !== null ? { tableId } : {}),
    };
    const parsed = createReservationBody.safeParse(body);
    if (!parsed.success) {
      setFormError(fieldMessage(parsed.error.issues[0]?.path[0]));
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await api<CreateReservationResponse>("/api/reservations", { method: "POST", body });
      setBooked(result.reservation);
    } catch (caught) {
      const code = caught instanceof RequestError ? caught.code : null;
      if (code === "slot_taken") {
        setTime(null);
        resetTable();
        void loadSlots(date, party);
        goTo(3);
      } else if (code === "table_taken" || code === "table_unsuitable") {
        setTableId(null);
        void loadChoices(date, time, party);
        goTo(4);
      }
      setFormError(localizedError(caught, locale));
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
          resetTable();
          setDetails({ guestName: "", phone: "", notes: "" });
          void loadSlots(date, party);
          goTo(1);
        }}
      />
    );
  }

  const openSlots =
    slots.kind === "ready"
      ? slots.data.filter((slot) => slot.available && (date !== today || slot.time > nowTime))
      : [];
  const services = SERVICES.map((s) => ({
    ...s,
    slots: openSlots.filter((slot) => slot.time >= s.from && slot.time <= s.to),
  })).filter((s) => s.slots.length > 0);
  const activeService = services.find((s) => s.key === service) ?? services[0];
  const chosenTable =
    choices.kind === "ready" && tableId !== null ? choices.data.tables.find((c) => c.id === tableId) : undefined;
  const dayLabel = dayChipLabel(date, today, locale);

  const trail: { step: Step; label: string }[] = [];
  if (step > 1) trail.push({ step: 1, label: t.guests(party) });
  if (step > 2) trail.push({ step: 2, label: `${dayLabel.top}, ${dayLabel.bottom}` });
  if (step > 3 && time) trail.push({ step: 3, label: time });
  if (step > 4) trail.push({ step: 4, label: chosenTable ? t.tableShort(chosenTable.label) : t.bestTableShort });

  const titles: Record<Step, string> = {
    1: t.guestsQuestion,
    2: t.dayQuestion,
    3: t.timeQuestion,
    4: t.seatQuestion,
    5: t.detailsTitle,
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      {trail.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {trail.map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={() => goTo(item.step)}
              aria-label={t.changeAria(item.label)}
              className="tabular rounded-full border border-bottle/30 bg-seated-tint/60 px-3.5 py-1.5 text-[15px] font-semibold text-bottle transition-colors duration-150 outline-none hover:border-bottle focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <p className="text-[14px] text-pencil">{t.stepOf(step, TOTAL_STEPS)}</p>
        <h2 ref={headingRef} tabIndex={-1} className="text-[22px] font-bold outline-none">
          {titles[step]}
        </h2>
      </div>

      {step === 1 && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-4 gap-2.5">
            {PARTY_SIZES.map((size) => (
              <ChipButton
                key={size}
                selected={party === size}
                onClick={() => chooseParty(size)}
                aria-label={t.guestsAria(size)}
                className="tabular h-14 text-xl"
              >
                {size}
              </ChipButton>
            ))}
          </div>
          <p className="text-[15px] text-pencil">
            {t.bigParty}{" "}
            <a
              href={RESTAURANT_TEL}
              className="tabular font-semibold whitespace-nowrap text-bottle underline-offset-2 hover:underline"
            >
              {RESTAURANT_PHONE}
            </a>
          </p>
          <StepNav backLabel={t.back} next={<NextButton label={t.next} onClick={() => goTo(2)} />} />
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {days.map((day) => {
              const label = dayChipLabel(day, today, locale);
              return (
                <ChipButton
                  key={day}
                  selected={date === day}
                  onClick={() => chooseDay(day)}
                  className="h-16 flex-col gap-0.5 px-2"
                >
                  <span className="text-[15px] font-medium opacity-80">{label.top}</span>
                  <span className="tabular text-[17px] font-semibold">{label.bottom}</span>
                </ChipButton>
              );
            })}
          </div>
          {!showMoreDays && (
            <Button type="button" variant="ghost" className="self-start text-bottle" onClick={() => setShowMoreDays(true)}>
              {t.moreDates}
            </Button>
          )}
          <StepNav backLabel={t.back} onBack={() => goTo(1)} next={<NextButton label={t.next} onClick={() => chooseDay(date)} />} />
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-4">
          {slots.kind === "loading" && (
            <div className="flex h-24 items-center gap-2 text-pencil">
              <Spinner /> {t.checking(party)}
            </div>
          )}
          {slots.kind === "error" && (
            <ErrorRow message={slots.message} retry={t.tryAgain} onRetry={() => loadSlots(date, party)} />
          )}
          {slots.kind === "ready" && !activeService && (
            <div className="flex flex-col items-start gap-3 rounded-[10px] border border-rule bg-laminate/60 p-4">
              <p className="text-pencil">{t.noTables(party, longDateLabel(date, locale))}</p>
              <Button type="button" variant="outline" onClick={() => goTo(2)}>
                {t.otherDay}
              </Button>
            </div>
          )}
          {slots.kind === "ready" && activeService && (
            <>
              {services.length > 1 && (
                <div role="radiogroup" aria-label={t.timeQuestion} className="flex gap-1 rounded-lg bg-laminate p-1">
                  {services.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      role="radio"
                      aria-checked={activeService.key === s.key}
                      onClick={() => setService(s.key)}
                      className={cn(
                        "h-10 flex-1 rounded-md text-[15px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                        activeService.key === s.key ? "bg-card text-ink shadow-sm" : "text-pencil hover:text-ink",
                      )}
                    >
                      {t[s.key]}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {activeService.slots.map((slot) => (
                  <ChipButton
                    key={slot.time}
                    selected={time === slot.time}
                    onClick={() => chooseTime(slot.time)}
                    className="tabular h-12 text-[17px]"
                  >
                    {slot.time}
                  </ChipButton>
                ))}
              </div>
            </>
          )}
          <StepNav
            backLabel={t.back}
            onBack={() => goTo(2)}
            next={<NextButton label={t.next} disabled={!time} onClick={() => time && chooseTime(time)} />}
          />
        </div>
      )}

      {step === 4 && time && (
        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label={t.seatQuestion} className="grid gap-2.5 sm:grid-cols-2">
            <SeatModeOption
              selected={seatMode === "best"}
              title={t.bestTable}
              hint={t.bestTableHint}
              onSelect={() => chooseSeatMode("best")}
            />
            <SeatModeOption
              selected={seatMode === "map"}
              title={t.chooseOnMap}
              hint={t.chooseOnMapHint}
              onSelect={() => chooseSeatMode("map")}
            />
          </div>
          {seatMode === "map" && (
            <TablePicker
              state={choices}
              tableId={tableId}
              onPick={(id) => {
                setTableId(id);
                setFormError(null);
              }}
              onRetry={() => loadChoices(date, time, party)}
            />
          )}
          {formError && <FormError message={formError} />}
          <StepNav backLabel={t.back} onBack={() => goTo(3)} next={<NextButton label={t.next} onClick={confirmSeat} />} />
        </div>
      )}

      {step === 5 && time && (
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="guestName" className="text-[15px]">
                {t.name}
              </Label>
              <Input
                id="guestName"
                autoComplete="name"
                maxLength={60}
                required
                className="h-12 text-base"
                value={details.guestName}
                onChange={(e) => setDetails({ ...details, guestName: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="phone" className="text-[15px]">
                {t.phoneField}
              </Label>
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                maxLength={20}
                required
                placeholder="+91 98200 12345"
                className="h-12 text-base"
                value={details.phone}
                onChange={(e) => setDetails({ ...details, phone: e.target.value })}
              />
            </div>
          </div>
          {noteOpen ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="notes" className="text-[15px]">
                {t.notes} <span className="font-normal text-pencil">{t.optional}</span>
              </Label>
              <Textarea
                id="notes"
                maxLength={280}
                placeholder={t.notesPlaceholder}
                className="text-base"
                value={details.notes}
                onChange={(e) => setDetails({ ...details, notes: e.target.value })}
              />
            </div>
          ) : (
            <Button type="button" variant="ghost" className="self-start text-bottle" onClick={() => setNoteOpen(true)}>
              {t.addNote}
            </Button>
          )}
          {formError && <FormError message={formError} />}
          <StepNav
            backLabel={t.back}
            onBack={() => goTo(4)}
            next={
              <Button type="submit" size="lg" disabled={submitting} className="h-14 flex-1 text-[17px]">
                {submitting && <Spinner />}
                {chosenTable && seatMode === "map"
                  ? t.bookTableButton(party, time, chosenTable.label)
                  : t.bookButton(party, time)}
              </Button>
            }
          />
        </div>
      )}
    </form>
  );
}

/** Back and Next under every question, for guests who prefer buttons to tapping an answer. */
function StepNav({
  backLabel,
  onBack,
  next,
}: {
  backLabel: string;
  onBack?: () => void;
  next?: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      {onBack && (
        <Button type="button" variant="outline" size="lg" className="h-14 min-w-28 text-[17px]" onClick={onBack}>
          <ChevronLeft className="size-5" aria-hidden />
          {backLabel}
        </Button>
      )}
      {next}
    </div>
  );
}

function NextButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Button type="button" size="lg" disabled={disabled} className="h-14 flex-1 text-[17px]" onClick={onClick}>
      {label}
      <ChevronRight className="size-5" aria-hidden />
    </Button>
  );
}

function FormError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-md bg-grease/8 px-3 py-2 text-grease">
      {message}
    </p>
  );
}

function ErrorRow({ message, retry, onRetry }: { message: string; retry: string; onRetry: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[10px] border border-grease/30 bg-card p-3 text-grease">
      <span>{message}</span>
      <Button type="button" variant="outline" onClick={onRetry}>
        {retry}
      </Button>
    </div>
  );
}

function SeatModeOption({
  selected,
  title,
  hint,
  onSelect,
}: {
  selected: boolean;
  title: string;
  hint: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex flex-col items-start gap-0.5 rounded-[10px] border px-4 py-3.5 text-left transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        selected ? "border-bottle bg-seated-tint/60 ring-1 ring-bottle" : "border-rule bg-card hover:border-bottle/60",
      )}
    >
      <span className="text-[17px] font-semibold text-ink">{title}</span>
      <span className="text-[14px] text-pencil">{hint}</span>
    </button>
  );
}

/** The guest's view of the room: free tables in green, our pick haloed, the chosen one filled. */
function TablePicker({
  state,
  tableId,
  onPick,
  onRetry,
}: {
  state: Load<TableChoicesResponse>;
  tableId: number | null;
  onPick: (id: number) => void;
  onRetry: () => void;
}) {
  const t = useMessages(bookMessages);
  if (state.kind === "idle" || state.kind === "loading") {
    return (
      <div className="flex h-24 items-center gap-2 text-pencil">
        <Spinner /> {t.loadingMap}
      </div>
    );
  }
  if (state.kind === "error") return <ErrorRow message={state.message} retry={t.tryAgain} onRetry={onRetry} />;

  const { tables, bestTableId, time } = state.data;
  const free = tables.filter((c) => c.available);
  if (free.length === 0) {
    return <p className="rounded-[10px] border border-rule bg-card p-4 text-pencil">{t.noFreeTables}</p>;
  }
  const highlight: SeatingHighlight = {
    candidates: new Set(free.map((c) => c.id)),
    recommendedId: bestTableId,
    chosenId: tableId,
  };
  const ordered = [...free].sort((a, b) => Number(b.id === bestTableId) - Number(a.id === bestTableId));

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] text-pencil">{t.mapHelp}</p>
      <div className="-mx-1 overflow-x-auto rounded-[10px] border border-rule bg-laminate px-1">
        <div className="min-w-[560px]">
          <FloorPlan
            tables={tables.map(toMapTable)}
            nowTime={time}
            selectedId={tableId}
            highlight={highlight}
            onTableClick={(table) => {
              if (highlight.candidates.has(table.id)) onPick(table.id);
            }}
          />
        </div>
      </div>
      <p className="text-[13px] text-pencil sm:hidden">{t.swipeHint}</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.chooseOnMap}>
        {ordered.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={tableId === c.id}
            onClick={() => onPick(c.id)}
            className={cn(
              "flex min-h-12 flex-col items-start rounded-md border px-3 py-1.5 text-left transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
              tableId === c.id ? "border-bottle bg-bottle text-white" : "border-rule bg-card text-ink hover:border-bottle/60",
            )}
          >
            <span className="text-[15px] font-semibold">
              {c.label}
              {c.id === bestTableId && (
                <span
                  className={cn("ml-1.5 text-[13px] font-medium", tableId === c.id ? "text-white/85" : "text-brass-ink")}
                >
                  {t.ourPick}
                </span>
              )}
            </span>
            <span className={cn("text-[13px]", tableId === c.id ? "text-white/85" : "text-pencil")}>
              {t.zone[c.zone]}, {t.seatsCount(c.seats)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** A table on the guest map carries no party details: just where it is and how many it seats. */
function toMapTable(choice: TableChoice): TableView {
  return {
    id: choice.id,
    label: choice.label,
    seats: choice.seats,
    shape: choice.shape,
    x: choice.x,
    y: choice.y,
    w: choice.w,
    h: choice.h,
    state: "free",
  };
}

function ChipButton({ selected, className, ...props }: React.ComponentProps<"button"> & { selected: boolean }) {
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

function Confirmation({ reservation, onAgain }: { reservation: ReservationView; onAgain: () => void }) {
  const t = useMessages(bookMessages);
  const locale = useLocale();
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const when = longDateLabel(reservation.date, locale);

  async function saveReceipt() {
    setReceiptError(null);
    try {
      await downloadReceipt({
        restaurant: "Juniper Table",
        title: t.receiptTitle,
        confirmed: t.confirmedLabel,
        code: reservation.code,
        rows: [
          [t.nameLabel, reservation.guestName],
          [t.partyLabel, t.guests(reservation.partySize)],
          [t.dateLabel, when],
          [t.timeLabel, reservation.time],
          [t.tableLabel, reservation.tableLabel],
        ],
        address: t.addressValue,
        phone: RESTAURANT_PHONE,
        policy: t.holdPolicy,
        footer: t.receiptFooter,
        filename: `Juniper-Table-${reservation.code}.png`,
      });
    } catch {
      setReceiptError(t.receiptFailed);
    }
  }

  return (
    <div className="flex flex-col gap-6" role="status">
      <div className="flex flex-col gap-2">
        <p className="text-[17px] text-pencil">{t.booked}</p>
        <p className="font-heading text-[48px] leading-none font-bold tracking-tight text-bottle">{reservation.code}</p>
        <p className="text-[15px] text-pencil">{t.showCode}</p>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y border-rule py-4 text-base">
        <dt className="text-pencil">{t.nameLabel}</dt>
        <dd className="font-semibold">{reservation.guestName}</dd>
        <dt className="text-pencil">{t.partyLabel}</dt>
        <dd className="font-semibold">{t.guests(reservation.partySize)}</dd>
        <dt className="text-pencil">{t.whenLabel}</dt>
        <dd className="tabular font-semibold">{t.dateAt(when, reservation.time)}</dd>
        <dt className="text-pencil">{t.tableLabel}</dt>
        <dd className="font-semibold">{reservation.tableLabel}</dd>
      </dl>
      <p className="text-pencil">{t.holdPolicy}</p>
      {receiptError && <FormError message={receiptError} />}
      <div className="flex flex-wrap gap-3">
        <Button size="lg" className="h-12" onClick={saveReceipt}>
          <Download className="size-[18px]" aria-hidden />
          {t.downloadReceipt}
        </Button>
        <Button variant="outline" size="lg" className="h-12" onClick={onAgain}>
          {t.bookAnother}
        </Button>
      </div>
    </div>
  );
}
