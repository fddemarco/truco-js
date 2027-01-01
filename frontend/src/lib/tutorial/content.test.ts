// @vitest-environment node
import { describe, expect, it } from "vitest";
import { en } from "$lib/messages/en";
import { es } from "$lib/messages/es";
import { EVERY_LEVEL, type Text } from "./levels";

/** Every text of the lessons, with where it is. */
const texts: [string, Text][] = EVERY_LEVEL.flatMap((level) => [
  [`${level.id} title`, level.title] as [string, Text],
  [`${level.id} summary`, level.summary] as [string, Text],
  ...level.steps.flatMap((step, i) =>
    [
      "title" in step && step.title,
      "body" in step && step.body,
      "prompt" in step && step.prompt,
      "explain" in step && step.explain,
      ...("options" in step ? (step.options ?? []) : []),
    ]
      .filter((text): text is Text => !!text)
      .map((text): [string, Text] => [`${level.id} #${i + 1}`, text]),
  ),
]);
const words = (text: string) =>
  text
    .replace(/\$\$?[^$]+\$\$?/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

describe("what the lessons say", () => {
  it.each(texts)("%s is in both languages", (_, text) => {
    expect(text.es.trim()).not.toBe("");
    expect(text.en.trim()).not.toBe("");
  });

  // A lesson teaches truco: how it was made, measured or asked for belongs in the docs.
  it.each(texts)("%s talks about truco, not about the app", (where, text) => {
    for (const said of [text.es, text.en])
      if (where.startsWith("seminario-"))
        // It is about how the bots learnt, and still not about the app.
        expect(said).not.toMatch(
          /[←→‹›]|\b(la app|the app|servidor|server|nuestr[ao]s?|chat|exploiter|GRU|held-out)\b/i,
        );
      else
        expect(said).not.toMatch(
          /[←→‹›]|\b(la app|the app|laborator|bot lab|simula|entrena|train(ed|ing)|servidor|server|make [a-z]+-|nuestr[ao]s?|our reading|chat)\b/i,
        );
  });

  // What the lab measured is for the charts: a share of games in the text only boasts.
  it("says how often the champion does something in words", () => {
    for (const level of EVERY_LEVEL.filter((level) => level.tier === "champion"))
      expect(JSON.stringify(level.steps)).not.toMatch(/\d ?%/);
  });

  it("keeps what is read short: a picture or a chart says the rest", () => {
    for (const level of EVERY_LEVEL) {
      // The seminar has its formulas to explain.
      const most = level.tier === "seminar" ? 90 : 45;
      for (const step of level.steps) {
        if (step.kind !== "info") continue;
        for (const locale of ["es", "en"] as const) {
          expect(words(step.title[locale]), step.title[locale]).toBeLessThanOrEqual(8);
          expect(words(step.body[locale]), step.body[locale]).toBeLessThanOrEqual(most);
        }
      }
    }
  });

  it("explains a chart's critical points in a line each", () => {
    for (const messages of [es, en] as Record<string, string>[])
      for (const [key, text] of Object.entries(messages))
        if (/^learn\.chart\..*\.text$/.test(key)) expect(words(text), text).toBeLessThanOrEqual(16);
  });

  it("puts no arrows in the learning pages' words", () => {
    for (const messages of [es, en] as Record<string, string>[])
      for (const [key, text] of Object.entries(messages))
        if (key.startsWith("learn.")) expect(text).not.toMatch(/[←→‹›]/);
  });
});
