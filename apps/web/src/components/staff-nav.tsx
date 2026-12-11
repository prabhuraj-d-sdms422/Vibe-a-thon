"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LanguageToggle } from "@/components/language-toggle";
import { useMessages } from "@/lib/i18n";
import { commonMessages } from "@/lib/i18n/messages/common";
import { cn } from "@/lib/utils";

/** Top bar shared by the staff screens: brand, Host stand / Manager switch, page actions, language. */
export function StaffNav({ children }: { children?: ReactNode }) {
  const pathname = usePathname();
  const t = useMessages(commonMessages);
  const links = [
    { href: "/", label: t.hostStand },
    { href: "/manager", label: t.manager },
  ];

  return (
    <header className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-rule bg-card px-4 py-3 md:px-6">
      <span className="font-heading text-[22px] font-bold text-bottle">Floorbook</span>
      <nav aria-label={t.staffNav} className="flex gap-1">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-[15px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                active ? "bg-seated-tint text-bottle" : "text-pencil hover:text-ink",
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {children}
        <LanguageToggle />
      </div>
    </header>
  );
}
