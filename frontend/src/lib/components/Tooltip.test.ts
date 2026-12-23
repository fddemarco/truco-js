import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Tooltip from "./Tooltip.svelte";

// jsdom has no popovers: the tooltip is up between these two.
const showPopover = vi.fn();
const hidePopover = vi.fn();
const proto = HTMLElement.prototype as unknown as Record<string, unknown>;

let page: HTMLElement;
const el = (id: string) => page.querySelector<HTMLElement>(`#${id}`)!;
const tip = () => screen.getByTestId("tooltip");
const up = () => showPopover.mock.calls.length > hidePopover.mock.calls.length;

beforeEach(() => {
  showPopover.mockReset();
  hidePopover.mockReset();
  Object.assign(proto, { showPopover, hidePopover });
  page = document.createElement("div");
  page.innerHTML = `
    <div id="outer" title="La mesa">
      <button id="icon" title="Ajustes"><svg id="drawing"></svg></button>
      <button id="named" title="No quiero" aria-label="No quiero"></button>
    </div>
    <p id="plain">Nada</p>`;
  document.body.append(page);
});

afterEach(() => {
  cleanup(); // while there are popovers to close
  page.remove();
  delete proto.showPopover;
  delete proto.hidePopover;
});

/** The pointer goes from one element to another, as the browser tells it. */
async function move(from: Element | null, to: Element, pointerType = "mouse") {
  const event = (type: string, relatedTarget: Element | null) =>
    Object.assign(new MouseEvent(type, { bubbles: true, relatedTarget }), { pointerType });
  if (from) from.dispatchEvent(event("pointerout", to));
  to.dispatchEvent(event("pointerover", from));
  await tick();
}

describe("Tooltip", () => {
  it("says the title at once, and gives it back when the pointer leaves", async () => {
    render(Tooltip);
    await move(null, el("drawing"));
    expect(up()).toBe(true);
    expect(tip().textContent?.trim()).toBe("Ajustes");
    // Empty, so neither the browser's own tooltip nor the outer element's shows.
    expect(el("icon").getAttribute("title")).toBe("");
    expect(el("icon").getAttribute("aria-label")).toBe("Ajustes");

    await move(el("drawing"), el("plain"));
    expect(up()).toBe(false);
    expect(el("icon").getAttribute("title")).toBe("Ajustes");
    expect(el("icon").hasAttribute("aria-label")).toBe(false);
  });

  it("goes from an element to the one around it, and leaves a name of its own alone", async () => {
    render(Tooltip);
    await move(null, el("named"));
    await move(el("named"), el("outer"));
    expect(up()).toBe(true);
    expect(tip().textContent?.trim()).toBe("La mesa");
    expect(el("named").getAttribute("title")).toBe("No quiero");
    expect(el("named").getAttribute("aria-label")).toBe("No quiero");
  });

  it("follows a title that changes under the pointer, and keeps the new one", async () => {
    render(Tooltip);
    await move(null, el("icon"));
    el("icon").setAttribute("title", "Cerrar");
    await vi.waitFor(() => expect(tip().textContent?.trim()).toBe("Cerrar"));
    expect(el("icon").getAttribute("title")).toBe("");
    await move(el("icon"), el("plain"));
    expect(el("icon").getAttribute("title")).toBe("Cerrar");
  });

  it("goes away when the title does", async () => {
    render(Tooltip);
    await move(null, el("icon"));
    el("icon").removeAttribute("title");
    await vi.waitFor(() => expect(up()).toBe(false));
    await move(el("icon"), el("plain"));
    expect(el("icon").hasAttribute("title")).toBe(false);
  });

  it("goes away with a click, Escape or a scroll", async () => {
    render(Tooltip);
    for (const leave of [
      () => fireEvent.pointerDown(el("icon")),
      () => fireEvent.keyDown(document, { key: "Escape" }),
      () => fireEvent.scroll(page),
    ]) {
      await move(null, el("icon"));
      expect(up()).toBe(true);
      await leave();
      expect(up()).toBe(false);
      await move(el("icon"), el("plain"));
    }
  });

  it("leaves the titles to the browser for fingers and without popovers", async () => {
    render(Tooltip);
    await move(null, el("icon"), "touch");
    expect(up()).toBe(false);
    delete proto.showPopover;
    await move(null, el("icon"));
    expect(el("icon").getAttribute("title")).toBe("Ajustes");
  });
});
