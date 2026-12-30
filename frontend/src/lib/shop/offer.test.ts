import { render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flags, type Flags } from "$lib/flags";
import { updateProfile } from "$lib/profile.svelte";
import { openSheet } from "$lib/setup/sheets";
import FullOffer from "./FullOffer.svelte";
import { countDay, countOffer, FIRST_ON, GAPS, isDue, OFFER } from "./offer";
import { pretend, refundAll } from "./pretend";
import { FULL } from "./products";
import { emptyPurse } from "./purse.svelte";
import { till } from "./till.svelte";

const page = vi.hoisted(() => ({
  url: new URL("http://localhost/"),
  state: {} as App.PageState,
}));
vi.mock("$app/state", () => ({ page }));
vi.mock("$lib/setup/sheets", () => ({ openSheet: vi.fn(), closeSheets: vi.fn() }));

/** The nth day since the app was installed. */
const day = (n: number) => new Date(2027, 0, n, 21);
const comeBack = (days: number) => {
  for (let n = 1; n <= days; n++) countDay(day(n));
};

beforeEach(() => localStorage.clear());

describe("when it is due", () => {
  it("isn't on the first days, however many times the app is opened", () => {
    for (let n = 1; n < FIRST_ON; n++) {
      countDay(day(n));
      countDay(day(n));
      expect(isDue(day(n))).toBe(false);
    }
    countDay(day(FIRST_ON));
    expect(isDue(day(FIRST_ON))).toBe(true);
  });

  it("comes back after each gap, and then never again", () => {
    comeBack(FIRST_ON);
    let on = FIRST_ON;
    countOffer(day(on));
    for (const gap of GAPS) {
      expect(isDue(day(on + gap - 1))).toBe(false);
      on += gap;
      expect(isDue(day(on))).toBe(true);
      countOffer(day(on));
    }
    expect(isDue(day(on + 1000))).toBe(false);
  });

  it("isn't counted where nothing can be kept", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(countOffer()).toBe(false);
    vi.restoreAllMocks();
  });
});

describe("as the app opens", () => {
  const switches = flags as Flags;
  const were = { ...switches };
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal ??= function () {
      this.setAttribute("open", "");
    };
    Object.assign(switches, { shop: true, payments: true });
    updateProfile({ name: "Ana" });
    emptyPurse();
    refundAll();
    till.prices = {};
    till.pending = [];
    page.url = new URL("http://localhost/");
    page.state = {};
    vi.mocked(openSheet).mockClear();
    comeBack(FIRST_ON);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Object.assign(switches, were);
    updateProfile({ name: "" });
    refundAll();
  });
  const settle = () => new Promise((done) => setTimeout(done, 20));

  it("is offered once, and not the next time", async () => {
    render(FullOffer);
    await settle();
    expect(openSheet).toHaveBeenCalledExactlyOnceWith(OFFER);
    render(FullOffer);
    await settle();
    expect(openSheet).toHaveBeenCalledTimes(1);
  });

  it.each<[string, () => unknown]>([
    ["who has it", () => pretend.buy(FULL)],
    ["who can't be told its price", () => vi.spyOn(pretend, "prices").mockResolvedValue({})],
    [
      "whom Google Play doesn't answer about",
      () => vi.spyOn(pretend, "owned").mockRejectedValue(new Error("offline")),
    ],
    [
      "who is still paying it",
      () => vi.spyOn(pretend, "owned").mockResolvedValue({ bought: [], pending: [FULL] }),
    ],
    ["who hasn't said their name", () => updateProfile({ name: "" })],
    ["who went on to a table", () => (page.url = new URL("http://localhost/truco/play/1"))],
  ])("isn't to someone %s, and will be another day", async (_, given) => {
    await given();
    render(FullOffer);
    await settle();
    expect(openSheet).not.toHaveBeenCalled();
    expect(isDue()).toBe(true);
  });

  it("says what it brings, its price, and how to leave it", () => {
    page.state = { sheet: OFFER, sheetDepth: 1 };
    till.prices = { [FULL]: "US$ 4,99" };
    render(FullOffer);
    const button = (name: string) => screen.getByRole("button", { name, hidden: true });
    expect(button("Comprar por US$ 4,99")).toBeTruthy();
    expect(button("Ahora no")).toBeTruthy();
  });
});
