import type { CreateWaitlistResponse } from "@/shared/contract";
import { createWaitlistBody } from "@/shared/contract";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { conflict, notFound } from "../core/errors";
import { log } from "../core/logger";
import { waitlist } from "../db/schema";
import type { Ctx } from "./context";
import { loadDay } from "./day";
import { quoteQueue, waitingQueue } from "./floor";

export type CreateWaitlistInput = z.output<typeof createWaitlistBody>;

const MAX_WAITING = 50;
const digits = (phone: string) => phone.replace(/\D/g, "");

export function addToWaitlist(input: CreateWaitlistInput, ctx: Ctx): CreateWaitlistResponse {
  return ctx.db.transaction(
    (tx) => {
      const waiting = waitingQueue(tx, ctx.now);
      if (waiting.length >= MAX_WAITING) {
        throw conflict("waitlist_full", "The waitlist is full right now. Try again when a few parties have been seated.");
      }
      if (waiting.some((e) => digits(e.phone) === digits(input.phone))) {
        throw conflict("already_waiting", "That phone number is already on the waitlist.");
      }
      const id = randomUUID();
      tx.insert(waitlist)
        .values({ id, ...input, joinedAt: ctx.now.ms, quotedMin: null, status: "waiting" })
        .run();
      const queue = waitingQueue(tx, ctx.now);
      const quotedMin = quoteQueue(loadDay(tx, ctx.now.date, ctx.now), queue, ctx).get(id) ?? null;
      tx.update(waitlist).set({ quotedMin }).where(eq(waitlist.id, id)).run();
      const position = queue.findIndex((e) => e.id === id) + 1;
      log.info("waitlist joined", { entryId: id, party: input.partySize, quotedMin, position, phone: input.phone });
      return { entry: { id, quotedMin, position } };
    },
    { behavior: "immediate" },
  );
}

export function removeFromWaitlist(id: string, ctx: Ctx): void {
  ctx.db.transaction(
    (tx) => {
      const entry = tx.select().from(waitlist).where(eq(waitlist.id, id)).get();
      if (!entry || entry.status !== "waiting") throw notFound("That party is no longer on the waitlist.");
      tx.update(waitlist).set({ status: "removed" }).where(eq(waitlist.id, id)).run();
      log.info("waitlist removed", { entryId: id });
    },
    { behavior: "immediate" },
  );
}
