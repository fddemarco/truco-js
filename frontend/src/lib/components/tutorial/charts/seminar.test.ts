import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { i18n } from "$lib/i18n.svelte";
import type { StatKey } from "$lib/tutorial/levels";
import { SEMINAR } from "$lib/tutorial/seminar";
import TutorialStat from "../TutorialStat.svelte";

const show = (stat: StatKey) => render(TutorialStat, { stat });
const slide = (name: string | RegExp, value: number) =>
  fireEvent.input(screen.getByRole("slider", { name }), { target: { value: String(value) } });
const verdict = () => screen.getByTestId("verdict").textContent!.replace(/\s+/g, " ").trim();
const points = () => screen.queryByTestId("critical-points")?.textContent ?? "";

const before = i18n.locale;
beforeEach(() => (i18n.locale = "en"));
afterEach(() => (i18n.locale = before));

describe("the seminar's charts", () => {
  const stats = SEMINAR.flatMap((level) =>
    level.steps.flatMap((step) => (step.kind === "info" && step.stat ? [step.stat] : [])),
  );
  it.each(stats)("%s draws in both languages", (stat) => {
    for (const locale of ["es", "en"] as const) {
      i18n.locale = locale;
      const { container, unmount } = show(stat);
      expect(container.innerHTML).not.toMatch(/NaN|undefined|Infinity|learn\./);
      expect(container.textContent).not.toMatch(/\{\w+\}/);
      unmount();
    }
  });

  it("counts the deals left as cards are shown", async () => {
    show("hiddenDeals");
    expect(verdict()).toContain("7,770 deals");
    await slide(/others have played/, 1);
    expect(verdict()).toContain("630 deals");
    await fireEvent.click(screen.getByRole("button", { name: "3 v 3" }));
    await slide(/others have played/, 0);
    expect(verdict()).toContain("1.6 × 10¹⁸");
  });

  it("asks for more tanto against a weaker rival", async () => {
    show("rivalPrice");
    expect(verdict()).toMatch(/^Falta: quiero from 82%.*tanto of 27/);
    await slide(/win against this rival/, 30);
    expect(verdict()).toMatch(/^Falta: quiero from 2\d%/);
  });

  it("says when it stops being luck", async () => {
    show("sampleSize");
    expect(verdict()).toMatch(/^It may be luck/);
    await slide(/Pairs of partidos/, 1000);
    expect(verdict()).toMatch(/^You play better/);
  });

  it("learns the best answer", async () => {
    show("mirrorStep");
    await slide(/chance of winning/, 5);
    await slide(/refuse the retruco/, 0);
    expect(verdict()).toMatch(/^No quiero/);
    await slide(/chance of winning/, 90);
    expect(verdict()).toMatch(/^Retruco/);
  });

  it("raises with a 20 only if they fold", async () => {
    show("faltaRaise");
    expect(verdict()).toMatch(/^Falta envido/);
    expect(points()).toContain("from 30");
    await slide(/accepts the falta/, 24);
    expect(verdict()).toMatch(/^No quiero/);
  });

  it("finds the mix that nobody beats", async () => {
    show("cycle");
    expect(verdict()).toMatch(/^Beaten by: Hunter/);
    await fireEvent.click(within(screen.getByTestId("critical-points")).getByRole("button"));
    expect(verdict()).toMatch(/^Nobody has an edge/);
  });

  it("changes whose matches it shows", async () => {
    show("matches");
    const row = (name: string) =>
      screen.getAllByRole("listitem").find((li) => li.textContent!.includes(name))!.textContent;
    expect(row("Hunter")).toContain("27%");
    await fireEvent.click(screen.getByRole("button", { name: "Tuned" }));
    expect(row("Hunter")).toContain("58%");
  });
});
