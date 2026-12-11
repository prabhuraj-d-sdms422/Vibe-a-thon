"use client";

import { Star } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { type Locale, useLocale, useMessages } from "@/lib/i18n";
import { localizedError } from "@/lib/i18n/errors";
import { reviewsMessages } from "@/lib/i18n/messages/reviews";
import {
  type CreateReviewResponse,
  MAX_COMMENT,
  MAX_RATING,
  type ReviewsResponse,
  type ReviewView,
} from "@/shared/contract-reviews";

const STEPS = Array.from({ length: MAX_RATING }, (_, i) => i + 1);

type LoadState = { kind: "loading" } | { kind: "error"; error: unknown } | { kind: "ready"; data: ReviewsResponse };

function formatDate(ms: number, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(ms));
}

function Stars({ value, size = 16, label }: { value: number; size?: number; label: string }) {
  return (
    <span role="img" aria-label={label} className="inline-flex items-center gap-0.5">
      {STEPS.map((step) => (
        <Star
          key={step}
          aria-hidden
          width={size}
          height={size}
          strokeWidth={1.5}
          style={{
            color: step <= Math.round(value) ? "var(--brass)" : "var(--rule)",
            fill: step <= Math.round(value) ? "var(--brass)" : "transparent",
          }}
        />
      ))}
    </span>
  );
}

function withReview(data: ReviewsResponse, review: ReviewView): ReviewsResponse {
  const count = data.count + 1;
  const average = Math.round(((data.average * data.count + review.rating) / count) * 10) / 10;
  return { average, count, reviews: [review, ...data.reviews].slice(0, 8) };
}

export function Reviews() {
  const t = useMessages(reviewsMessages);
  const locale = useLocale();
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  useEffect(() => {
    let active = true;
    api<ReviewsResponse>("/api/reviews").then(
      (data) => active && setState({ kind: "ready", data }),
      (error: unknown) => active && setState({ kind: "error", error }),
    );
    return () => {
      active = false;
    };
  }, []);

  function retry() {
    setState({ kind: "loading" });
    api<ReviewsResponse>("/api/reviews").then(
      (data) => setState({ kind: "ready", data }),
      (error: unknown) => setState({ kind: "error", error }),
    );
  }

  return (
    <section aria-labelledby="reviews-title" className="flex flex-col gap-8">
      <h2 id="reviews-title" className="font-heading text-2xl">
        {t.title}
      </h2>

      {state.kind === "loading" && (
        <div aria-busy="true" aria-label={t.loading} className="flex flex-col gap-4">
          <Skeleton className="h-12 w-40" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}

      {state.kind === "error" && (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm">{localizedError(state.error, locale)}</p>
          <Button variant="outline" onClick={retry}>
            {t.retry}
          </Button>
        </div>
      )}

      {state.kind === "ready" && (
        <>
          {state.data.count > 0 ? (
            <div className="flex items-end gap-4">
              <span className="font-heading text-5xl leading-none tabular-nums">
                {state.data.average.toFixed(1)}
              </span>
              <div className="flex flex-col gap-1">
                <Stars value={state.data.average} size={20} label={t.averageAria(state.data.average.toFixed(1))} />
                <span className="text-muted-foreground text-sm">{t.fromReviews(state.data.count)}</span>
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground">{t.empty}</p>
          )}

          {state.data.reviews.length > 0 && (
            <ul className="flex flex-col">
              {state.data.reviews.map((review) => (
                <li key={review.id} className="flex flex-col gap-1.5 border-t py-4" style={{ borderColor: "var(--rule)" }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{review.guestName}</span>
                    <time dateTime={new Date(review.createdAt).toISOString()} className="text-muted-foreground text-sm">
                      {formatDate(review.createdAt, locale)}
                    </time>
                  </div>
                  <Stars value={review.rating} label={t.starsAria(review.rating)} />
                  {review.comment && <p className="text-sm leading-relaxed">{review.comment}</p>}
                </li>
              ))}
            </ul>
          )}

          <ReviewForm
            onAdded={(review) => setState((s) => (s.kind === "ready" ? { kind: "ready", data: withReview(s.data, review) } : s))}
          />
        </>
      )}
    </section>
  );
}

function ReviewForm({ onAdded }: { onAdded: (review: ReviewView) => void }) {
  const t = useMessages(reviewsMessages);
  const locale = useLocale();
  const [rating, setRating] = useState(0);
  const [guestName, setGuestName] = useState("");
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating < 1) {
      setMessage({ tone: "error", text: t.pickRating });
      return;
    }
    setPending(true);
    setMessage(null);
    try {
      const { review } = await api<CreateReviewResponse>("/api/reviews", {
        method: "POST",
        body: { guestName, rating, comment },
      });
      onAdded(review);
      setRating(0);
      setGuestName("");
      setComment("");
      setMessage({ tone: "ok", text: t.thanks });
    } catch (error) {
      setMessage({ tone: "error", text: localizedError(error, locale) });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-5 border-t pt-6" style={{ borderColor: "var(--rule)" }}>
      <h3 className="font-heading text-xl">{t.writeTitle}</h3>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t.ratingLabel}</legend>
        <div role="radiogroup" aria-label={t.ratingLabel} className="flex gap-1">
          {STEPS.map((step) => (
            <label
              key={step}
              className="cursor-pointer rounded-sm p-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <input
                type="radio"
                name="rating"
                value={step}
                checked={rating === step}
                onChange={() => setRating(step)}
                aria-label={t.starsAria(step)}
                className="sr-only"
              />
              <Star
                aria-hidden
                width={28}
                height={28}
                strokeWidth={1.5}
                style={{
                  color: step <= rating ? "var(--brass)" : "var(--rule)",
                  fill: step <= rating ? "var(--brass)" : "transparent",
                }}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-2 text-sm font-medium">
        {t.nameLabel}
        <Input
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          required
          maxLength={60}
          autoComplete="name"
        />
      </label>

      <label className="flex flex-col gap-2 text-sm font-medium">
        {t.commentLabel}
        <Textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={MAX_COMMENT} rows={3} />
        <span className="text-muted-foreground text-xs font-normal">{t.commentHint(MAX_COMMENT - comment.length)}</span>
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? t.submitting : t.submit}
        </Button>
        {message && (
          <p role={message.tone === "error" ? "alert" : "status"} className="text-sm">
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
