import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BOLITA_GUIDE } from "$lib/bolita/guide";
import { CANASTA_GUIDE } from "$lib/canasta/guide";
import { trucoRank } from "$lib/cards";
import { CASITA_GUIDE } from "$lib/casita/guide";
import { CHANCHO_GUIDE } from "$lib/chancho/guide";
import { CHINCHON_GUIDE } from "$lib/chinchon/guide";
import HowToPlay from "$lib/components/HowToPlay.svelte";
import { CONGA_GUIDE } from "$lib/conga/guide";
import { DOMINO_GUIDE } from "$lib/domino/guide";
import { ESCOBA_GUIDE } from "$lib/escoba/guide";
import { GENERALA_GUIDE } from "$lib/generala/guide";
import { i18n } from "$lib/i18n.svelte";
import { MAHJONG_GUIDE } from "$lib/mahjong/guide";
import { NAVAL_GUIDE } from "$lib/naval/guide";
import { PALABRAS_GUIDE } from "$lib/palabras/guide";
import { POKER_GUIDE } from "$lib/poker/guide";
import { SOLITARIO_GUIDE } from "$lib/solitario/guide";
import { LADDER, TRUCO_EXAMPLES } from "$lib/tutorial/guide";
import { guideProblems, only, type Guide } from "./guide";
import GuideView from "./GuideView.svelte";

// Each guide also checks its own examples as it loads: a hand that can't cut, a tile that
// doesn't fit or a sum that is wrong throws, and this file fails.
const GUIDES: Record<string, Guide> = {
  escoba: ESCOBA_GUIDE,
  chinchon: CHINCHON_GUIDE,
  conga: CONGA_GUIDE,
  chancho: CHANCHO_GUIDE,
  casita: CASITA_GUIDE,
  canasta: CANASTA_GUIDE,
  domino: DOMINO_GUIDE,
  palabras: PALABRAS_GUIDE,
  generala: GENERALA_GUIDE,
  naval: NAVAL_GUIDE,
  poker: POKER_GUIDE,
  solitario: SOLITARIO_GUIDE,
  mahjong: MAHJONG_GUIDE,
  bolita: BOLITA_GUIDE,
};

const follows = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe.each(Object.entries(GUIDES))("%s's guide", (_, guide) => {
  afterEach(() => (i18n.locale = "es"));

  it("has its text in both languages and a picture in every example", () => {
    expect(guideProblems(guide)).toEqual([]);
  });

  it.each(["es", "en"] as const)("draws the controls, then the examples (%s)", (locale) => {
    i18n.locale = locale;
    render(GuideView, { guide, rules: "## R1\n\nUna **regla**." });
    const controls = screen.getByTestId("guide-controls");
    const examples = screen.getByTestId("examples");
    const rules = screen.getByTestId("table-rules");
    expect(follows(controls, examples) && follows(examples, rules)).toBe(true);
    expect(examples.children).toHaveLength(guide.examples.length);
    expect(screen.getByText(guide.examples[0].title[locale])).toBeTruthy();
    expect(rules.innerHTML).toContain("<strong>regla</strong>");
  });
});

describe("the guide's page", () => {
  it("goes down to the whole reglamento", async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(GuideView, { guide: ESCOBA_GUIDE, rules: "" });
    await fireEvent.click(screen.getByRole("button", { name: "Ir al reglamento completo" }));
    expect(scroll).toHaveBeenCalledOnce();
  });

  it("finds what is missing in a guide", () => {
    const blank = { es: "x", en: " " };
    const card = { number: 1, suit: "oro" };
    expect(guideProblems({ controls: [], examples: [] })).toEqual(["no controls", "no examples"]);
    expect(
      guideProblems({
        controls: [blank],
        keys: [{ key: "A", does: blank }],
        examples: [
          { title: blank, body: { es: "x", en: "x" } },
          {
            title: { es: "x", en: "x" },
            body: { es: "x", en: "x" },
            rows: [{ cards: [card], lit: [1], notes: ["1", "2"] }],
          },
        ],
      }),
    ).toEqual([
      "control 1: missing text",
      "key: missing text",
      "example 1: missing text",
      "example 1: no picture",
      "example 2: notes",
      "example 2: lit card",
    ]);
    expect(() => only([1, 2])).toThrow();
  });
});

describe("truco's guide", () => {
  it("has its text in both languages and a picture in every example", () => {
    expect(guideProblems({ controls: [{ es: "x", en: "x" }], examples: TRUCO_EXAMPLES })).toEqual(
      [],
    );
  });

  it("lists every rank once, from the strongest card to the weakest (Anexo A)", () => {
    const ranks = LADDER.flat().map((c) => trucoRank(c.number, c.suit));
    expect(ranks).toEqual([...new Set(ranks)].sort((a, b) => b - a));
    expect(ranks).toHaveLength(14);
  });

  it("shows the controls first, the examples below and each seña with its face", () => {
    render(HowToPlay);
    const examples = screen.getByTestId("examples");
    expect(follows(screen.getByTestId("guide-controls"), examples)).toBe(true);
    expect(within(examples).getByText("20 + 7 + 6 = 33")).toBeTruthy();
    const senas = screen.getByTestId("howto-senas");
    expect(follows(examples, senas)).toBe(true);
    expect(within(senas).getAllByRole("img")).toHaveLength(8);
    expect(screen.getByRole("link", { name: /eglamento/ })).toBeTruthy();
  });
});
