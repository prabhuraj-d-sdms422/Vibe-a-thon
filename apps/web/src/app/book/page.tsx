import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { BookExperience } from "@/components/book/book-experience";
import { BookTitle, RestaurantIntro } from "@/components/book/restaurant-intro";
import { Gallery } from "@/components/restaurant/gallery";
import { ChefsSpecials, Menu } from "@/components/restaurant/menu";
import { Reviews } from "@/components/restaurant/reviews";
import { getNow } from "@/server/core/clock";
import { toHHMM } from "@/server/core/time";

export const metadata: Metadata = { title: "Book a table" };

/** Reads the restaurant's clock per request, so "today" and past times are always current. */
async function LiveBooking() {
  await connection();
  const now = getNow();
  return <BookExperience today={now.date} nowTime={toHHMM(now.minutes)} />;
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

/**
 * The guest's page: the restaurant (intro, photos, chef's specials, menu, reviews) on the left,
 * the booking form on the right. On a phone the form comes right after the intro.
 */
export default function BookPage() {
  return (
    <main className="mx-auto grid w-full max-w-[1120px] flex-1 grid-cols-[minmax(0,1fr)] gap-10 px-5 py-8 pb-24 md:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,600px)] lg:gap-x-16">
      <RestaurantIntro />
      <section className="self-start rounded-2xl border border-rule bg-card p-5 shadow-[0_1px_0_rgba(22,35,45,0.04)] sm:p-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <BookTitle />
        <Suspense fallback={<FormSkeleton />}>
          <LiveBooking />
        </Suspense>
      </section>
      <div className="flex min-w-0 flex-col gap-12 lg:col-start-1 lg:row-start-2">
        <Gallery />
        <ChefsSpecials />
        <Menu />
        <Reviews />
      </div>
    </main>
  );
}
