"use client";

import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { LOCALES, setLocale, useLocale, useMessages, type Locale } from "@/lib/i18n";
import { commonMessages } from "@/lib/i18n/messages/common";

const LABELS: Record<Locale, string> = { en: "English", hi: "हिंदी" };

/** English / Hindi switch; the choice is remembered on this device. */
export function LanguageToggle({ className }: { className?: string }) {
  const locale = useLocale();
  const t = useMessages(commonMessages);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <div role="radiogroup" aria-label={t.language} className={cn("flex rounded-md border border-rule bg-card p-0.5", className)}>
      {LOCALES.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={locale === option}
          lang={option}
          onClick={() => setLocale(option)}
          className={cn(
            "h-8 rounded-[5px] px-2.5 text-[13px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
            locale === option ? "bg-ink text-white" : "text-pencil hover:text-ink",
          )}
        >
          {LABELS[option]}
        </button>
      ))}
    </div>
  );
}
