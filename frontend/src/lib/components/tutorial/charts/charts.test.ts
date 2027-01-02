import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { i18n } from "$lib/i18n.svelte";
import type { StatKey } from "$lib/tutorial/levels";
import TutorialStat from "../TutorialStat.svelte";

const show = (stat: StatKey) => render(TutorialStat, { stat });
const slide = (name: string | RegExp, value: number) =>
  fireEvent.input(screen.getByRole("slider", { name }), { target: { value: String(value) } });
const verdict = () => screen.getByTestId("verdict").textContent!.replace(/\s+/g, " ");
const points = () =>
  within(screen.getByTestId("critical-points"))
    .getAllByRole("listitem")
    .map((li) => li.textContent!.replace(/\s+/g, " ").trim());

const before = i18n.locale;
beforeEach(() => (i18n.locale = "en"));
afterEach(() => (i18n.locale = before));

describe("the formulas' charts", () => {
  it("accepts from the break-even on, whatever the call", async () => {
    show("breakEven");
    await slide(/chance of winning/, 26);
    expect(verdict()).toMatch(/^Quiero Accepting is worth −1 points and refusing −1/);
    await slide(/chance of winning/, 24);
    expect(verdict()).toMatch(/^No quiero/);
    // A vale cuatro asks for half of that.
    await fireEvent.click(screen.getByRole("button", { name: "Vale cuatro" }));
    expect(verdict()).toMatch(/^Quiero/);
    expect(points()[0]).toContain("12.5%");
  });

  it("bluffs past the bar", async () => {
    show("bluff");
    await slide(/refuses/, 34);
    expect(verdict()).toMatch(/^Bluff /);
    await slide(/refuses/, 33);
    expect(verdict()).toMatch(/^Don't bluff/);
  });

  it("sings only as the favourite when the rival always accepts", async () => {
    show("singValue");
    await slide(/chance of winning/, 51);
    expect(verdict()).toMatch(/^Sing /);
    await slide(/chance of winning/, 40);
    expect(verdict()).toMatch(/^Stay quiet Singing is worth −0.4 points and staying quiet −0.2/);
    await fireEvent.click(screen.getByRole("button", { name: "Vale cuatro" }));
    expect(points()[0]).toContain("50%");
  });

  it("joins the hand and the refusals", async () => {
    show("singMap");
    await slide(/refuses/, 0);
    await slide(/chance of winning/, 40);
    expect(verdict()).toMatch(/^Stay quiet/);
    await slide(/refuses/, 25);
    expect(verdict()).toMatch(/^Sing/);
    await slide(/chance of winning/, 0);
    expect(verdict()).toMatch(/^Stay quiet/);
    await slide(/refuses/, 40);
    expect(verdict()).toMatch(/^Sing/);
  });

  it("asks for more tally against someone who never bluffs", async () => {
    show("envidoOdds");
    await fireEvent.click(screen.getByRole("button", { name: "Last" }));
    await slide(/bluffs below/, 0);
    await slide(/tally/, 27);
    expect(verdict()).toMatch(/^No quiero/);
    await slide(/bluffs below/, 60);
    expect(verdict()).toMatch(/^Quiero/);
  });

  it("asks for nothing when refusing loses the match", async () => {
    show("score");
    await slide(/rival's points/, 29);
    expect(verdict()).toMatch(/^Quiero from 0%/);
    await slide(/rival's points/, 5);
    expect(verdict()).toMatch(/^Quiero from 30%/);
  });

  it("says who gains by changing, and nobody at the equilibrium", async () => {
    show("equilibrium");
    expect(verdict()).toMatch(/^Bluff more The rival should accept less/);
    await fireEvent.click(within(screen.getByTestId("critical-points")).getAllByRole("button")[0]);
    expect(verdict()).toMatch(/^Bluffing changes nothing Accepting or not is the same/);
  });

  it("stands on a critical point when it is tapped", async () => {
    show("bluff");
    await fireEvent.click(within(screen.getByTestId("critical-points")).getByRole("button"));
    expect((screen.getByRole("slider") as HTMLInputElement).value).toBe("33");
    expect(verdict()).toMatch(/^Don't bluff/);
  });

  it.each<[StatKey, number]>([
    ["tallyChart", 3],
    ["tallyRivals", 1],
    ["openerLast", 1],
    ["breakEven", 1],
    ["bluff", 1],
    ["singValue", 1],
    ["singMap", 2],
    ["envidoOdds", 1],
    ["score", 2],
    ["equilibrium", 4],
    ["habits", 2],
    ["habitsStrong", 2],
    ["rivals", 3],
  ])("numbers and explains %s's critical points", (stat, count) => {
    show(stat);
    expect(points()).toHaveLength(count);
    for (const text of points()) expect(text).not.toMatch(/\{|NaN|undefined/);
  });
});

describe("the bars", () => {
  const rows = () =>
    screen.getAllByRole("listitem").map((li) => li.textContent!.replace(/\s+/g, " ").trim());

  it("draws what each call pays, accepted and not accepted", () => {
    show("trucoPoints");
    expect(rows()).toEqual(
      expect.arrayContaining([expect.stringMatching(/^Truco Accepted: ?2 Not accepted: ?1$/)]),
    );
    expect(document.querySelector("table")).toBeNull();
  });

  it("adds an envido up call by call", () => {
    show("envidoPoints");
    expect(rows().at(-1)).toMatch(
      /^Envido \+ envido \+ real envido Accepted: ?7 Not accepted: ?4$/,
    );
  });

  it("asks for less chance the more it costs to refuse", () => {
    show("needed");
    expect(rows().find((r) => r.startsWith("Truco"))).toContain("25%");
    expect(rows().find((r) => r.startsWith("Vale cuatro"))).toContain("13%");
  });

  it("counts what is dealt", () => {
    show("cardOdds");
    expect(rows()[0]).toContain("60%");
    expect(rows().at(-1)).toContain("2.2%");
  });

  it("gives the hand one more point", async () => {
    show("openerLast");
    await slide(/tally/, 28);
    expect(verdict()).toContain("With 28 you win 87% leading and 83% playing last");
    await slide(/tally/, 27);
    expect(verdict()).toContain("With 27 you win 83% leading");
    expect(screen.getByTestId("thumb").textContent).toContain("6%");
  });

  it("tells one rival from three", async () => {
    show("tallyRivals");
    expect(verdict()).toContain("25% with one rival, 58% with three");
    await slide(/tally/, 30);
    expect(verdict()).toContain("9% with one rival, 24% with three");
  });
});

describe("the champion's charts", () => {
  it("orders the habits by what they are worth against each group", async () => {
    show("habits");
    const first = () => screen.getByTestId("chart-habits").querySelector("[data-habit]")!;
    expect(first().getAttribute("data-habit")).toBe("bluff");
    expect(first().textContent).toContain("4.4");
    expect(points()[0]).toContain("Copy this one first");
    const lost = () => document.querySelector('[data-habit="real"]')!.textContent;
    expect(lost()).toContain("0.5");
    await fireEvent.click(screen.getByRole("button", { name: "Stronger bots" }));
    const real = document.querySelector('[data-habit="real"]')!;
    expect(real.textContent).toContain("−1.2");
  });

  it("says when a rival gave too little to go by", () => {
    show("rivals");
    const row = document.querySelector('[data-rival="maniac"]')!;
    expect(row.textContent).toContain("hardly ever comes up");
    expect(document.querySelector('[data-rival="sheriff"]')!.textContent).toContain("100%");
  });
});
