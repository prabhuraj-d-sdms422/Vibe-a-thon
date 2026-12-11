"use client";

import { useState } from "react";
import { Assistant } from "@/components/assistant/assistant";
import { BookingForm, type BookingPreset } from "@/components/book/booking-form";

/**
 * The booking form with the guest assistant beside it. A time the assistant proposes
 * pre-fills the form; the guest still checks it and presses Book (nothing is booked by the AI).
 */
export function BookExperience({ today, nowTime }: { today: string; nowTime: string }) {
  const [preset, setPreset] = useState<{ version: number; value: BookingPreset } | null>(null);

  return (
    <>
      <BookingForm key={preset?.version ?? 0} today={today} nowTime={nowTime} preset={preset?.value} />
      <Assistant
        mode="guest"
        onProposal={(proposal) =>
          setPreset((previous) => ({
            version: (previous?.version ?? 0) + 1,
            value: { partySize: proposal.partySize, date: proposal.date, time: proposal.time },
          }))
        }
      />
    </>
  );
}
