/** Escoba: the game came from Italy with its scopa. Mandolin, accordion and tambourine. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const oompah = comp("B.xF.x", { range: ["g3", "e4"], size: 3 });

const quinceJusto: Song = {
  title: "Quince justo",
  tempo: 186,
  bar: 3,
  band: {
    mandolin: { plays: "mandolin", pan: 0.25, room: 0.35 },
    accordion: { plays: "italianAccordion", pan: -0.25, room: 0.35, gain: -1.5 },
    guitar: { plays: "guitar", pan: -0.35, room: 0.25 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "kit", room: 0.35, gain: 1 },
  },
  form: [],
};
{
  const low = bass("R-.5-.");
  const tambourine = drums({ tambourine: "XoxXox" });
  const a = "Am | E7 | E7 | Am | Am | Dm | E7 | Am";
  const b = "C | G7 | G7 | C | Dm | Am | E7 | Am";
  const dance =
    "a4/8 c5 e5 a5/4 e5/8 | g#4/8 b4 e5 d5/4 b4/8 | b4/8 c5 d5 e5 d5 b4 | c5/8 b4 a4 e4/4. | a4/8 c5 e5 a5/4 g5/8 | f5/8 e5 d5 a4/4 d5/8 | e5/8 d5 c5 b4 a4 g#4 | a4/2.";
  const spin =
    "e5/8 f5 e5 c5/4 a4/8 | b4/8 c5 b4 g#4/4 e4/8 | g#4/8 a4 b4 d5 c5 b4 | a4/8 e4 a4 c5/4. | e5/8 f5 g5 a5/4 e5/8 | f5/8 a5 f5 d5/4 a4/8 | g#4/8 b4 d5 e5 d5 b4 | a4/2.";
  const sun =
    "g5/8 e5 g5 c5/4 e5/8 | f5/8 e5 d5 g4/4. | d5/8 f5 d5 b4/4 d5/8 | e5/8 d5 c5 g4/4. | f5/8 a5 f5 d5/4 f5/8 | e5/8 c5 a4 e5/4. | e5/8 d5 b4 g#4/4 b4/8 | a4/2.";
  const rhythm = { guitar: oompah, bass: low, kit: tambourine };
  quinceJusto.form = [
    { chords: "Am | E7 | E7 | Am", parts: rhythm },
    { chords: a, parts: { mandolin: dance, ...rhythm } },
    { chords: a, parts: { mandolin: spin, ...rhythm } },
    { chords: b, parts: { accordion: duet(sun, "C major"), ...rhythm } },
    {
      chords: b,
      parts: {
        accordion: sun,
        mandolin: "g4=/2. | g4= | b4= | c5= | a4= | a4= | g#4= | a4=",
        ...rhythm,
      },
    },
    { chords: a, parts: { accordion: dance, ...rhythm } },
    { chords: a, parts: { mandolin: duet(spin, "A harmonic"), ...rhythm } },
    {
      chords: b,
      parts: {
        mandolin: duet(sun, "C major"),
        accordion: comp("x-xx-x", { size: 3, range: ["g3", "e4"] }),
        ...rhythm,
      },
    },
    {
      chords: a,
      slowing: 1,
      parts: { mandolin: dance, accordion: duet(dance, "A harmonic"), ...rhythm },
    },
    landing("Am", {
      mandolin: "a5&e5&c5/2.",
      accordion: "a4&c5/2.",
      guitar: comp("x-----", { ring: true }),
      bass: bass("R-----"),
      kit: drums({ tambourine: "X....." }),
    }),
  ];
}

const sieteDeOros: Song = {
  title: "Siete de oros",
  tempo: 112,
  bar: 3,
  band: {
    mandolin: { plays: "mandolin", pan: 0.2, room: 0.45 },
    accordion: { plays: "italianAccordion", pan: -0.2, room: 0.4, gain: -2 },
    strings: { plays: "strings", pan: 0.1, room: 0.55 },
    guitar: { plays: "guitar", pan: -0.35, room: 0.3 },
    bass: { plays: "doubleBass", room: 0.2 },
  },
  form: [],
};
{
  // A Neapolitan waltz: the tremolo carries every long note.
  const waltz = comp("..x.x.", { range: ["g3", "e4"], size: 3 });
  const low = bass("R---.. | L---..");
  const pad = comp("x-----", { range: ["d3", "b3"], size: 3 });
  const a = "G | Em | Am | D7 | Am | D7 | G | G";
  const b = "C | Cm | G | E7 | Am | D7 | G | D7";
  const a2 = "G | G7 | C | Cm | G | D7 | G | G";
  const calm =
    "b4=/2 d5/4 | g5=/2 e5/4 | c5=/2 e5/8 d5 | a4=/2. | c5=/2 e5/4 | f#5=/4. e5/8 d5/4 | b4=/2. | r/4 d4/8 g4 a4 b4";
  const calm2 =
    "b4=/2 d5/4 | f5=/2 d5/4 | e5=/4 g5= c5= | eb5=/2 c5/4 | d5=/4. c5/8 b4/4 | a4=/4. b4/8 c5/4 | g4=/2. | r/2.";
  const sigh =
    "e5=/4. f5/8 e5/4 | eb5=/4. d5/8 c5/4 | d5=/2 b4/4 | g#4=/4 b4= d5= | c5=/4. b4/8 a4/4 | f#4=/4 a4= c5= | b4=/2 a4/8 b4 | a4=/2.";
  const rhythm = { guitar: waltz, bass: low };
  sieteDeOros.form = [
    { chords: "G | Em | Am | D7", parts: { guitar: comp("B.2.3.", { ring: true, size: 4 }) } },
    { chords: a, parts: { mandolin: calm, ...rhythm } },
    { chords: a2, parts: { mandolin: calm2, ...rhythm } },
    { chords: b, parts: { accordion: sigh.replaceAll("=", ""), strings: pad, ...rhythm } },
    { chords: a, parts: { accordion: duet(calm.replaceAll("=", ""), "G major"), ...rhythm } },
    { chords: b, parts: { mandolin: duet(sigh, "G major"), strings: pad, ...rhythm } },
    {
      chords: a2,
      slowing: 2,
      parts: {
        mandolin: calm2,
        strings: pad,
        accordion: comp("x-----", { size: 2, range: ["g3", "d4"] }),
        ...rhythm,
      },
    },
    landing("G", {
      mandolin: "g5&b4=/2.",
      guitar: comp("x-----", { size: 6, range: ["g2", "g4"], ring: true }),
      bass: bass("R-----"),
      strings: pad,
    }),
  ];
}

const mesaLimpia: Song = {
  title: "Mesa limpia",
  tempo: 122,
  bar: 4,
  band: {
    clarinet: { plays: "clarinet", pan: 0.2, room: 0.35 },
    accordion: { plays: "accordion", pan: -0.25, room: 0.35, gain: -1 },
    mandolin: { plays: "mandolin", pan: 0.4, room: 0.3 },
    guitar: { plays: "guitar", pan: -0.4, room: 0.25 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "brushes", room: 0.3 },
  },
  form: [],
};
{
  const strum = comp("B.x.F.x.", { range: ["a3", "f4"], size: 3 });
  const low = bass("R-..5-.. | R-..5-R.");
  const sweep = drums({ snare: "o.x.o.xo", kick: "x...x...", triangle: "....x..." });
  const a = "D | D | A7 | A7 | A7 | A7 | D | D";
  const b = "G | D | A7 | D | G | D | E7 | A7";
  const stroll =
    "f#4/8 a4 d5 a4 f#5/4 d5 | e5/8 d5 c#5 b4 a4/4 f#4 | g4/8 a4 c#5 a4 e5/4 c#5 | b4/8 a4 g4 f#4 e4/2 | e4/8 g4 a4 c#5 e5/4 g5 | f#5/8 e5 d5 c#5 b4/4 a4 | d5/8 a4 f#4 a4 d5/4 f#5 | d5/2 r/2";
  const stroll2 =
    "a5'/4 f#5' d5/8 e5 f#5 d5 | a4'/4 f#4' d4/8 f#4 a4 d5 | c#5'/4 e5' g5/8 f#5 e5 c#5 | a4/2 r/8 a4 b4 c#5 | e5/4. d5/8 c#5/4 a4 | g4/8 a4 b4 c#5 e5/4 c#5 | d5/8 c#5 d5 e5 f#5/4 e5 | d5/2 r/2";
  const broom =
    "b4/8 d5 g5 d5 b5/4 g5 | a5/8 f#5 d5 f#5 a5/2 | g5/8 f#5 e5 c#5 a4/4 c#5 | f#5/4. e5/8 d5/2 | b4/8 c#5 d5 g5 b5/4 a5/8 g5 | f#5/4 d5 a4/2 | g#4/8 b4 e5 b4 g#5/4 e5 | e5'/4 c#5' a4/2";
  const rhythm = { guitar: strum, bass: low, kit: sweep };
  mesaLimpia.form = [
    {
      chords: "D | A7 | A7 | D",
      parts: { ...rhythm, mandolin: "a4=/2 d5= | g4= e5= | c#5= a4= | d5=/1" },
    },
    { chords: a, parts: { clarinet: stroll, ...rhythm } },
    { chords: a, parts: { clarinet: stroll2, ...rhythm } },
    { chords: b, parts: { accordion: broom, ...rhythm } },
    {
      chords: a,
      parts: {
        accordion: stroll,
        mandolin: comp("..x...x.", { size: 3, range: ["d4", "b4"] }),
        ...rhythm,
      },
    },
    {
      chords: b,
      parts: {
        accordion: duet(broom, "D major"),
        clarinet: "g4/1 | f#4 | e4 | d4 | g4 | f#4 | e4 | e4",
        ...rhythm,
      },
    },
    { chords: a, slowing: 1, parts: { clarinet: duet(stroll2, "D major"), ...rhythm } },
    landing("D", {
      clarinet: "d5/1",
      accordion: "f#4&a4/1",
      guitar: comp("x-------", { ring: true }),
      bass: bass("R-------"),
      kit: drums({ triangle: "x......." }),
    }),
  ];
}

export default {
  "quince-justo": quinceJusto,
  "siete-de-oros": sieteDeOros,
  "mesa-limpia": mesaLimpia,
} satisfies Record<string, Song>;
