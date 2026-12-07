/**
 * Plays an overlay's closing animation on a copy of it: React removes the real dialog at once (its state,
 * focus and tests stay simple) while the copy, inert and hidden from screen readers, slides out and is
 * removed. Nothing happens where the user asked for reduced motion (or in tests, which have no matchMedia).
 */
export function playClosing(node: HTMLElement, scrollTop = 0, ms = 200) {
  if (typeof window === "undefined" || !window.matchMedia?.("(prefers-reduced-motion: no-preference)")?.matches) return;
  // Checked once React has finished the commit (still before the next paint): a node still in the page was not
  // removed (React's development StrictMode runs effect cleanups once on mount without removing anything).
  queueMicrotask(() => {
    if (node.isConnected) return;
    const copy = node.cloneNode(true) as HTMLElement;
    copy.removeAttribute("id");
    copy.setAttribute("aria-hidden", "true");
    copy.inert = true;
    copy.style.pointerEvents = "none";
    copy.dataset.closing = "";
    const panel = copy.querySelector<HTMLElement>(".overlay-panel");
    if (panel) panel.dataset.closing = "";
    document.body.append(copy);
    if (panel) panel.scrollTop = scrollTop;
    window.setTimeout(() => copy.remove(), ms);
  });
}
