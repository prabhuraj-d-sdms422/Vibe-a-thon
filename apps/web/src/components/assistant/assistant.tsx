"use client";

import { CalendarCheck, ConciergeBell, RotateCcw, SendHorizontal, XIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { api, RequestError } from "@/lib/api";
import { useLocale, useMessages, type Locale } from "@/lib/i18n";
import { assistantMessages, type AssistantErrorReason } from "@/lib/i18n/messages/assistant";
import {
  MAX_ASSISTANT_CHARS,
  MAX_ASSISTANT_TURNS,
  type AssistantMode,
  type AssistantProposal,
  type AssistantResponse,
} from "@/shared/contract-assistant";

type Turn = { id: number; role: "user" | "assistant"; content: string; proposal?: AssistantProposal };
type Status = { kind: "idle" | "thinking" | "off" } | { kind: "error"; reason: AssistantErrorReason };

const FOCUS_RING = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function statusFor(error: unknown): Status {
  if (!(error instanceof RequestError) || error.code === "network") return { kind: "error", reason: "network" };
  if (error.code === "ai_not_configured") return { kind: "off" };
  if (error.code === "rate_limited") return { kind: "error", reason: "busy" };
  return { kind: "error", reason: "unavailable" };
}

function dayLabel(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** The conversation as the API takes it: the latest turns, each within the length limit. */
function toWire(history: Turn[]) {
  return history
    .slice(-MAX_ASSISTANT_TURNS)
    .map((turn) => ({ role: turn.role, content: turn.content.slice(0, MAX_ASSISTANT_CHARS) }));
}

export function Assistant({
  mode,
  onProposal,
}: {
  mode: AssistantMode;
  onProposal?: (proposal: AssistantProposal) => void;
}) {
  const m = useMessages(assistantMessages);
  const locale = useLocale();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const configChecked = useRef(false);

  const busy = status.kind === "thinking";
  const off = status.kind === "off";
  const suggestions = mode === "guest" ? m.guestSuggestions : m.managerSuggestions;

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [turns, status]);

  async function checkConfigured() {
    try {
      const health = await api<{ ai_configured?: boolean }>("/api/health");
      if (health.ai_configured === false) setStatus({ kind: "off" });
    } catch {
      // Best effort only: a failed check is retried on the next open, and sending reports real errors.
      configChecked.current = false;
    }
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next && !configChecked.current) {
      configChecked.current = true;
      void checkConfigured();
    }
  }

  async function ask(history: Turn[]) {
    setStatus({ kind: "thinking" });
    try {
      const response = await api<AssistantResponse>("/api/assistant", {
        method: "POST",
        body: { mode, locale, messages: toWire(history) },
      });
      setTurns([...history, { id: nextId.current++, role: "assistant", content: response.reply, proposal: response.proposal }]);
      setStatus({ kind: "idle" });
    } catch (error) {
      setStatus(statusFor(error));
    }
  }

  function send(text: string) {
    const content = text.trim().slice(0, MAX_ASSISTANT_CHARS);
    if (!content || busy || off) return;
    const history: Turn[] = [...turns, { id: nextId.current++, role: "user", content }];
    setTurns(history);
    setDraft("");
    inputRef.current?.focus();
    void ask(history);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(draft);
  }

  function startOver() {
    setTurns([]);
    setStatus((current) => (current.kind === "off" ? current : { kind: "idle" }));
    inputRef.current?.focus();
  }

  function applyProposal(proposal: AssistantProposal) {
    onProposal?.(proposal);
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger
        aria-label={m.open}
        className={`fixed right-4 bottom-4 z-40 inline-flex size-14 items-center justify-center gap-2 rounded-full bg-bottle text-white shadow-[0_12px_28px_-10px_rgb(22_35_45/0.55)] ring-1 ring-black/5 transition-[background-color,transform] duration-150 ease-out hover:bg-[var(--bottle-hover)] active:translate-y-px sm:right-6 sm:bottom-6 sm:h-12 sm:w-auto sm:pr-5 sm:pl-4 ${FOCUS_RING}`}
      >
        <ConciergeBell aria-hidden className="size-5" />
        <span className="hidden text-[15px] font-semibold sm:inline">{m.open}</span>
      </SheetTrigger>

      <SheetContent
        side="right"
        showCloseButton={false}
        initialFocus={() => (inputRef.current && !inputRef.current.disabled ? inputRef.current : true)}
        className="gap-0 border-rule bg-laminate p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[420px] sm:rounded-l-2xl"
      >
        <SheetHeader className="gap-1.5 border-b border-rule px-5 pt-5 pb-4">
          <div className="flex items-center gap-2.5">
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-bottle text-white">
              <ConciergeBell className="size-4" />
            </span>
            <SheetTitle className="flex-1 font-heading text-lg font-semibold tracking-tight text-ink">{m.title}</SheetTitle>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={startOver}
                className={`rounded-md px-2 py-1 text-[13px] font-semibold text-pencil transition-colors hover:bg-rule/50 hover:text-ink ${FOCUS_RING}`}
              >
                {m.startOver}
              </button>
            )}
            <SheetClose
              aria-label={m.close}
              className={`grid size-8 place-items-center rounded-md text-pencil transition-colors hover:bg-rule/50 hover:text-ink ${FOCUS_RING}`}
            >
              <XIcon aria-hidden className="size-4" />
            </SheetClose>
          </div>
          <SheetDescription className="text-[13px] leading-snug text-pencil">
            {mode === "guest" ? m.introGuest : m.introManager}
          </SheetDescription>
        </SheetHeader>

        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          aria-busy={busy}
          aria-label={m.conversation}
          className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-4"
        >
          {turns.length === 0 && !off && (
            <div>
              <p className="mb-2 text-[13px] font-semibold text-pencil">{m.suggestionsLabel}</p>
              <ul className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <li key={suggestion}>
                    <button
                      type="button"
                      onClick={() => send(suggestion)}
                      className={`rounded-full border border-rule bg-card px-3 py-1.5 text-left text-[13px] font-medium text-ink transition-colors duration-150 hover:border-bottle/40 hover:bg-seated-tint ${FOCUS_RING}`}
                    >
                      {suggestion}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {turns.map((turn) =>
            turn.role === "user" ? (
              <p
                key={turn.id}
                className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-bottle px-3.5 py-2 text-[14px] leading-snug wrap-break-word whitespace-pre-wrap text-white"
              >
                <span className="sr-only">{m.you}: </span>
                {turn.content}
              </p>
            ) : (
              <div key={turn.id} className="flex max-w-[88%] flex-col gap-2 self-start">
                <p className="rounded-2xl rounded-bl-md border border-rule bg-card px-3.5 py-2 text-[14px] leading-snug wrap-break-word whitespace-pre-wrap text-ink">
                  <span className="sr-only">Floorbook: </span>
                  {turn.content}
                </p>
                {turn.proposal && (
                  <div className="rounded-[10px] border border-brass/45 bg-brass-tint px-3.5 py-3">
                    <p className="flex items-center gap-2 font-heading text-[15px] font-semibold text-brass-ink tabular-nums">
                      <CalendarCheck aria-hidden className="size-4 shrink-0" />
                      {m.proposalLine(turn.proposal.partySize, dayLabel(turn.proposal.date, locale), turn.proposal.time)}
                    </p>
                    {onProposal && (
                      <button
                        type="button"
                        onClick={() => turn.proposal && applyProposal(turn.proposal)}
                        className={`mt-2.5 inline-flex h-9 items-center rounded-md bg-bottle px-3.5 text-[14px] font-semibold text-white transition-colors hover:bg-[var(--bottle-hover)] ${FOCUS_RING}`}
                      >
                        {m.useTime}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ),
          )}

          {busy && (
            <p className="inline-flex items-center gap-2 self-start rounded-2xl rounded-bl-md border border-rule bg-card px-3.5 py-2 text-[13px] text-pencil">
              <span aria-hidden className="flex gap-1">
                <span className="size-1.5 animate-pulse rounded-full bg-brass motion-reduce:animate-none" />
                <span className="size-1.5 animate-pulse rounded-full bg-brass [animation-delay:150ms] motion-reduce:animate-none" />
                <span className="size-1.5 animate-pulse rounded-full bg-brass [animation-delay:300ms] motion-reduce:animate-none" />
              </span>
              {m.thinking}
            </p>
          )}

          {status.kind === "error" && (
            <div role="alert" className="flex items-start gap-3 rounded-[10px] border border-grease/30 bg-card px-3.5 py-3 text-[13px] leading-snug text-ink">
              <p className="flex-1">{m.errors[status.reason]}</p>
              <button
                type="button"
                onClick={() => void ask(turns)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md font-semibold text-grease hover:underline ${FOCUS_RING}`}
              >
                <RotateCcw aria-hidden className="size-3.5" />
                {m.retry}
              </button>
            </div>
          )}

          {off && (
            <div className="rounded-[10px] border border-dashed border-slate/60 bg-card px-4 py-3.5">
              <p className="font-heading text-[15px] font-semibold text-ink">{m.offTitle}</p>
              <p className="mt-1 text-[13px] leading-snug text-pencil">{m.offBody}</p>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-rule bg-card px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <label htmlFor={inputId} className="sr-only">
            {m.inputLabel}
          </label>
          <input
            id={inputId}
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_ASSISTANT_CHARS}
            disabled={off}
            autoComplete="off"
            enterKeyHint="send"
            placeholder={mode === "guest" ? m.placeholderGuest : m.placeholderManager}
            className="h-11 min-w-0 flex-1 rounded-md border border-rule bg-laminate/60 px-3 text-base text-ink transition-colors placeholder:text-pencil/80 focus-visible:border-bottle focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            aria-label={m.send}
            disabled={busy || off || !draft.trim()}
            className={`grid size-11 shrink-0 place-items-center rounded-md bg-bottle text-white transition-colors hover:bg-[var(--bottle-hover)] disabled:opacity-40 ${FOCUS_RING}`}
          >
            <SendHorizontal aria-hidden className="size-[18px]" />
          </button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
