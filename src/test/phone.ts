import { vi } from "vitest";
import { PHONE_QUERY } from "@/hooks/use-media-query";

/** Makes useIsPhone() true until the returned function is called (call it in afterEach). */
export function pretendPhone() {
  const original = window.matchMedia;
  window.matchMedia = vi.fn((query: string) => ({ matches: query === PHONE_QUERY, media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn() })) as unknown as typeof window.matchMedia;
  return () => { window.matchMedia = original; };
}
