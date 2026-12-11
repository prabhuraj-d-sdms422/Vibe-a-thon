"use client";

import Link from "next/link";
import { LanguageToggle } from "@/components/language-toggle";
import { useMessages } from "@/lib/i18n";
import { bookMessages } from "@/lib/i18n/messages/book";

/** The restaurant's name, a line about it, hours and contact; follows the chosen language. */
export function RestaurantIntro() {
  const t = useMessages(bookMessages);
  return (
    <section className="flex flex-col gap-5 lg:sticky lg:top-12 lg:self-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/book" className="font-heading text-[32px] leading-[1.05] font-bold text-bottle lg:text-[46px]">
          Juniper Table
        </Link>
        <LanguageToggle />
      </div>
      <p className="max-w-[40ch] text-[18px] leading-relaxed text-ink/90">{t.blurb}</p>
      <dl className="grid max-w-[44ch] grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-base text-pencil">
        <dt>{t.open}</dt>
        <dd className="tabular text-ink">{t.openHours}</dd>
        <dt>{t.phone}</dt>
        <dd className="tabular text-ink">
          <a href="tel:+912240001234" className="font-semibold text-bottle underline-offset-2 hover:underline">
            +91 22 4000 1234
          </a>
        </dd>
        <dt>{t.address}</dt>
        <dd className="text-ink">{t.addressValue}</dd>
      </dl>
      <p className="mt-auto hidden text-[14px] text-pencil lg:block">{t.byline}</p>
    </section>
  );
}

export function BookTitle() {
  const t = useMessages(bookMessages);
  return <h1 className="mb-6 text-[28px] font-bold">{t.title}</h1>;
}
