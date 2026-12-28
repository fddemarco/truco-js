import { vi } from "vitest";

// A test with `// @vitest-environment node` on top has no window, and none of what follows: it
// starts in a third of the time. It is for every test that renders nothing and reads no storage.
const browser = typeof window !== "undefined";

// Takes down what each test rendered (`svelteTesting` would load it in the node tests too).
if (browser) await import("@testing-library/svelte/vitest");

// jsdom has no matchMedia; svelte/motion reads prefers-reduced-motion through it.
if (browser && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

// jsdom has no PointerEvent: a MouseEvent (with clientX/clientY) that carries a pointerId.
if (browser && !window.PointerEvent) {
  class PointerEvent extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
    }
  }
  window.PointerEvent = PointerEvent as typeof window.PointerEvent;
}

// jsdom has no ResizeObserver (Svelte's bind:clientWidth uses it), and lays nothing out anyway.
if (browser && !window.ResizeObserver) {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof window.ResizeObserver;
}

// jsdom doesn't open modal dialogs: show them, without the focus trap and the backdrop.
if (browser && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
}

// The UI starts in the browser's language (lib/i18n.svelte.ts); jsdom's is English. The tests
// are written against the Spanish copy, so their browser speaks Spanish.
if (browser) {
  Object.defineProperty(navigator, "languages", { value: ["es-AR", "es"], configurable: true });
  Object.defineProperty(navigator, "language", { value: "es-AR", configurable: true });
}

// The switches as the tests know them, not as they were last published ($lib/published.fixture).
vi.mock("$lib/published.json", () => import("$lib/published.fixture"));
