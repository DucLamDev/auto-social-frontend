"use client";
import { useSyncExternalStore } from "react";

/** Phones (Tailwind's `md` is 768px): lists show as rows of two lines instead of wide tables. */
export const PHONE_QUERY = "(max-width: 767.98px)";

/** True while the media query matches; false on the server and where matchMedia is missing (tests). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia?.(query);
      list?.addEventListener("change", onChange);
      return () => list?.removeEventListener("change", onChange);
    },
    () => window.matchMedia?.(query)?.matches ?? false,
    () => false,
  );
}

export function useIsPhone() { return useMediaQuery(PHONE_QUERY); }
