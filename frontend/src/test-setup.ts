// jsdom has no matchMedia; svelte/motion reads prefers-reduced-motion through it.
// Node-environment tests (`// @vitest-environment node`, the bots' lab) have no window.
const browser = typeof window !== "undefined";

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
