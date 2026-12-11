"use client";

import { useSyncExternalStore } from "react";

/**
 * Minimal, dependency-free i18n. Each feature keeps its strings in `messages/<feature>.ts` as
 * `{ en, hi }`; Hindi is typed against English, so a missing translation fails the build.
 * The chosen language lives in localStorage and every component re-renders when it changes.
 */
export const LOCALES = ["en", "hi"] as const;
export type Locale = (typeof LOCALES)[number];
export type Messages<T> = { en: T; hi: T };

const STORAGE_KEY = "floorbook.locale";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readLocale(): Locale {
  return window.localStorage.getItem(STORAGE_KEY) === "hi" ? "hi" : "en";
}

export function setLocale(locale: Locale): void {
  window.localStorage.setItem(STORAGE_KEY, locale);
  document.documentElement.lang = locale;
  listeners.forEach((notify) => notify());
}

/** The current language; English during server rendering. */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, readLocale, () => "en");
}

/** The strings of one feature in the current language. */
export function useMessages<T>(messages: Messages<T>): T {
  return messages[useLocale()];
}
