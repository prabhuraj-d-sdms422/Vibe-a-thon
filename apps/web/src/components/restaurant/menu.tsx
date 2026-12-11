"use client";

import { useMessages } from "@/lib/i18n";
import {
  restaurantMessages,
  type MenuItemId,
  type MenuSectionId,
  type SpecialId,
} from "@/lib/i18n/messages/restaurant";

const VEG_GREEN = "#1e7b3a";
const NON_VEG_BROWN = "#8b2b1a";

type Priced = { price: number; veg: boolean };

const SPECIALS: ReadonlyArray<Priced & { id: SpecialId }> = [
  { id: "bombil", price: 520, veg: false },
  { id: "prawns", price: 780, veg: false },
  { id: "jackfruit", price: 480, veg: true },
];

const MENU: ReadonlyArray<{
  id: MenuSectionId;
  items: ReadonlyArray<Priced & { id: MenuItemId }>;
}> = [
  {
    id: "small",
    items: [
      { id: "koliwada", price: 560, veg: false },
      { id: "paneer", price: 420, veg: true },
      { id: "crabToast", price: 620, veg: false },
      { id: "cornBhel", price: 280, veg: true },
    ],
  },
  {
    id: "fire",
    items: [
      { id: "gheeRoast", price: 590, veg: false },
      { id: "kulcha", price: 340, veg: true },
      { id: "pomfret", price: 890, veg: false },
      { id: "garlicNaan", price: 160, veg: true },
    ],
  },
  {
    id: "sweet",
    items: [
      { id: "pannaCotta", price: 360, veg: true },
      { id: "solKadhi", price: 180, veg: true },
      { id: "kokumSoda", price: 160, veg: true },
      { id: "tiramisu", price: 380, veg: true },
    ],
  },
];

function formatPrice(price: number): string {
  return `₹ ${price.toLocaleString("en-IN")}`;
}

/** The Indian food-label convention: a square outline with a dot, green for veg, brown for non-veg. */
function DietMark({ veg }: { veg: boolean }) {
  const t = useMessages(restaurantMessages);
  const color = veg ? VEG_GREEN : NON_VEG_BROWN;
  const label = veg ? t.veg : t.nonVeg;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="inline-flex size-3.5 shrink-0 items-center justify-center rounded-[2px] border-[1.5px]"
      style={{ borderColor: color }}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
    </span>
  );
}

export function ChefsSpecials() {
  const t = useMessages(restaurantMessages);
  return (
    <section
      aria-labelledby="chefs-specials-title"
      className="rounded-[10px] bg-[var(--brass-tint)] px-5 py-5 sm:px-6"
    >
      <h2 id="chefs-specials-title" className="font-heading text-xl font-semibold text-[var(--ink)]">
        {t.specialsTitle}
      </h2>
      <p className="mt-1 text-[15px] text-[var(--brass-ink)]">{t.specialsNote}</p>
      <ul className="mt-4 divide-y divide-[color:var(--brass)]/25">
        {SPECIALS.map((dish) => (
          <li key={dish.id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
            <span className="mt-1.5">
              <DietMark veg={dish.veg} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-[var(--ink)]">{t.specials[dish.id].name}</p>
              <p className="mt-0.5 text-[15px] leading-snug text-muted-foreground">
                {t.specials[dish.id].note}
              </p>
            </div>
            <span className="shrink-0 text-base font-semibold tabular-nums text-[var(--ink)]">
              {formatPrice(dish.price)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Menu() {
  const t = useMessages(restaurantMessages);
  return (
    <section aria-labelledby="menu-title">
      <h2 id="menu-title" className="font-heading text-xl font-semibold text-[var(--ink)]">
        {t.menuTitle}
      </h2>
      <p className="mt-1 text-[15px] text-muted-foreground">{t.menuNote}</p>
      <div className="mt-5 space-y-7">
        {MENU.map((section) => (
          <div key={section.id}>
            <h3 className="font-heading border-b border-rule pb-2 text-base font-semibold text-[var(--bottle)]">
              {t.sections[section.id]}
            </h3>
            <ul>
              {section.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-baseline gap-3 border-b border-rule py-2.5 text-[15px]"
                >
                  <span className="self-center">
                    <DietMark veg={item.veg} />
                  </span>
                  <span className="min-w-0 flex-1 text-[var(--ink)]">{t.items[item.id]}</span>
                  <span className="shrink-0 tabular-nums text-[var(--ink)]">
                    {formatPrice(item.price)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
