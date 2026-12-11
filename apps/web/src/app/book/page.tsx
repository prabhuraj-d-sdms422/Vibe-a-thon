import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingForm } from "@/components/book/booking-form";
import { getNow } from "@/server/core/clock";
import { toHHMM } from "@/server/core/time";

export const metadata: Metadata = { title: "Book a table" };

/** Reads the restaurant's clock per request, so "today" and past times are always current. */
async function LiveBookingForm() {
  await connection();
  const now = getNow();
  return <BookingForm today={now.date} nowTime={toHHMM(now.minutes)} />;
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export default function BookPage() {
  return (
    <main className="mx-auto grid w-full max-w-[1080px] flex-1 grid-cols-[minmax(0,1fr)] gap-10 px-5 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:gap-16 md:py-12">
      <section className="flex flex-col gap-5 lg:sticky lg:top-12 lg:self-start">
        <Link href="/book" className="font-heading text-[30px] leading-[1.05] font-bold text-bottle lg:text-[44px]">
          Juniper Table
        </Link>
        <p className="max-w-[40ch] text-[17px] leading-relaxed text-ink/90">
          Coastal small plates and wood-fired breads on Chapel Road, Bandra. Book online and we
          hold a table that fits your party.
        </p>
        <dl className="grid max-w-[40ch] grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-pencil">
          <dt>Open</dt>
          <dd className="tabular text-ink">Every day, 11:00 to 23:00</dd>
          <dt>Phone</dt>
          <dd className="tabular text-ink">+91 22 4000 1234</dd>
          <dt>Address</dt>
          <dd className="text-ink">14 Chapel Road, Bandra West, Mumbai</dd>
        </dl>
        <p className="mt-auto hidden text-[13px] text-pencil lg:block">
          Reservations by Floorbook
        </p>
      </section>
      <section className="rounded-2xl border border-rule bg-card p-5 shadow-[0_1px_0_rgba(22,35,45,0.04)] sm:p-8">
        <h1 className="mb-6 text-[26px] font-bold">Book a table</h1>
        <Suspense fallback={<FormSkeleton />}>
          <LiveBookingForm />
        </Suspense>
      </section>
    </main>
  );
}
