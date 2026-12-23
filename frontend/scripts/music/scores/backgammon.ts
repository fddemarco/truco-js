/** Backgammon: a café by the sea, from Istanbul to Athens. Clarinet, santur, bouzouki and hand drums. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const dosDados: Song = {
  title: "Dos dados en Estambul",
  tempo: 132,
  bar: 4.5,
  loose: true,
  band: {
    clarinet: { plays: "clarinet", pan: 0.15, room: 0.35 },
    violin: { plays: "violin", pan: -0.25, room: 0.4 },
    santur: { plays: "dulcimer", pan: 0.35, room: 0.4, gain: 2 },
    oud: { plays: "guitar", pan: -0.35, room: 0.25, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15 },
    darbuka: { plays: "roomKit", room: 0.3, gain: 1 },
  },
  form: [],
};
{
  // Karşılama: nine to the bar, 2+2+2+3, so the last step is always a little longer.
  const strum = comp("B.x.B.x.x", { range: ["a3", "a4"], size: 3 });
  const low = bass("R...R.5.. | R...R.5.a");
  const hands = drums({
    congaLow: "x...x....",
    bongoHigh: "..x...x.x | ..xox.xox",
    tambourine: "o.x.o.x.x",
  });
  // On D, with the flat second and the major third: the notes of G harmonic minor.
  const a = "D | D | Gm | D | Cm | Cm | D | D";
  const b = "Gm | Gm | D | D | Cm | Eb | D7 | D";
  const roll =
    "d5/4 eb5 f#5 g5/8 f#5 eb5 | f#5/4 eb5 d5 d5/4. | g5/4 a5 bb5 a5/8 g5 f#5 | a5/4 g5/8 f#5 eb5/4 f#5/4. | g5/4 f5 eb5 d5/8 c5 d5 | eb5/4 d5/8 c5 d5/4 eb5/4. | f#5/8 g5 a5 g5 f#5/4 eb5/8 f#5 eb5 | d5/4 a4 d5 r/4.";
  const call =
    "bb5/4 a5/8 bb5 d6/4 bb5/4. | a5/8 bb5 a5 g5 f#5/4 g5/4. | a5/4 g5/8 a5 bb5/4 a5/4. | f#5/8 g5 a5 g5 f#5 eb5 d5/4. | g5/4 g5/8 f5 eb5/4 c5/4. | bb4/8 eb5 g5 bb5 g5/4 eb5/4. | f#5/8 g5 f#5 eb5 d5/4 eb5/8 d5 c5 | d5/4 a4 d5 r/4.";
  const rhythm = { oud: strum, bass: low, darbuka: hands };
  dosDados.form = [
    {
      chords: "D | D",
      level: 0.8,
      parts: { darbuka: drums({ bongoHigh: "x.x.x.xox", tambourine: "o.x.o.x.x" }) },
    },
    { chords: "D | Cm | D | D", parts: rhythm },
    { chords: a, parts: { clarinet: roll, ...rhythm } },
    { chords: b, parts: { violin: call, ...rhythm } },
    { chords: a, parts: { santur: roll, ...rhythm } },
    {
      chords: b,
      parts: {
        clarinet: call,
        santur: comp("x...x.x..", { range: ["d4", "d5"], size: 2 }),
        ...rhythm,
      },
    },
    {
      chords: a,
      slowing: 1,
      parts: {
        clarinet: duet(roll, "G harmonic"),
        violin: "a4/1+8 | f#4 | g4 | a4 | g4 | eb4 | f#4 | a4",
        ...rhythm,
      },
    },
    landing("D", {
      clarinet: "d5/1+8",
      violin: "a4/1+8",
      santur: comp("x........", { range: ["d4", "d5"], size: 3 }),
      oud: comp("x........", { size: 5, range: ["d3", "a4"], ring: true }),
      bass: bass("R........"),
      darbuka: drums({ congaLow: "X........", tambourine: "x........" }),
    }),
  ];
}

const laBarra: Song = {
  title: "La barra del puerto",
  tempo: 112,
  bar: 4,
  band: {
    bouzouki: { plays: "mandolin", pan: 0.15, room: 0.3 },
    accordion: { plays: "accordion", pan: -0.25, room: 0.35, gain: -1 },
    guitar: { plays: "steelGuitar", pan: -0.35, room: 0.2 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "brushes", room: 0.25, gain: -1 },
  },
  form: [],
};
{
  // Hasapiko, the sailors' dance of Piraeus: bass, chord, bass, chord, arms on shoulders.
  const strum = comp("B.x.F.xu", { range: ["a3", "a4"], size: 3 });
  const low = bass("R---5--- | R---5-a-");
  const kit = drums({ kick: "x...x...", snare: "..x...xo", tambourine: "..x...x." });
  const a = "Dm | Dm | A7 | A7 | A7 | A7 | Dm | Dm";
  const a2 = "D7 | Gm | Gm | Dm | A7 | A7 | Dm | Dm";
  const b = "F | C7 | C7 | F | Gm | Dm | A7 | Dm";
  const harbour =
    "a4/8 d5 f5 e5 d5/4 a4 | f5/8 e5 d5 e5 f5/4 a5 | g5/4. f5/8 e5/4 c#5 | e5/2 a4 | a4/8 c#5 e5 g5 bb5/4 a5 | g5/8 f5 e5 d5 c#5/4 e5 | f5/4. e5/8 d5/4 a4 | d5/2. r/4";
  const lamps =
    "a5/4. g5/8 f#5/4 a5 | bb5/2 g5/4 d5 | g5/8 bb5 a5 g5 bb5/4 g5 | f5/4. g5/8 a5/2 | a5/8 g5 e5 c#5 g5/4 e5 | bb5/8 a5 g5 f5 e5/4 c#5 | d5/8 f5 a5 f5 d5/4 a4 | d5/2. r/4";
  const boats =
    "a5/4. g5/8 f5/4 c5 | e5/4. f5/8 g5/2 | bb5/4. a5/8 g5/4 e5 | f5/2. c5/4 | d5/4. g5/8 bb5/4 a5 | a5/4. f5/8 d5/2 | c#5/8 e5 g5 bb5 a5/4 e5 | d5/2. r/4";
  const rhythm = { guitar: strum, bass: low, kit };
  laBarra.form = [
    {
      chords: "Dm | Gm | A7 | Dm",
      parts: {
        bouzouki: "d5/8 f5 a5 f5 d5=/2 | bb4/8 d5 g5 d5 bb4=/2 | a4/8 c#5 e5 g5 e5=/2 | d5/2 r",
        guitar: strum,
      },
    },
    { chords: a, parts: { bouzouki: duet(harbour, "D harmonic"), ...rhythm } },
    { chords: a2, parts: { bouzouki: lamps, ...rhythm } },
    { chords: b, parts: { accordion: boats, ...rhythm } },
    { chords: a, parts: { accordion: harbour, ...rhythm } },
    {
      chords: a2,
      slowing: 1,
      parts: {
        bouzouki: duet(lamps, "D harmonic"),
        accordion: comp("x-------", { range: ["f3", "f4"], size: 3 }),
        ...rhythm,
      },
    },
    landing("Dm", {
      bouzouki: "a5/8 f5 d5 a4 d5=/2",
      accordion: "f4&a4&d5/1",
      guitar: comp("x-------", { size: 5, range: ["d3", "a4"], ring: true }),
      bass: bass("R-------"),
    }),
  ];
}

const deVuelta: Song = {
  title: "De vuelta a casa",
  tempo: 80,
  bar: 4,
  band: {
    flute: { plays: "flute", pan: 0.15, room: 0.65 },
    cello: { plays: "cello", pan: -0.15, room: 0.55 },
    santur: { plays: "dulcimer", pan: 0.35, room: 0.5, gain: 1 },
    oud: { plays: "guitar", pan: -0.35, room: 0.35, gain: 1 },
    bass: { plays: "doubleBass", room: 0.25 },
    darbuka: { plays: "roomKit", room: 0.45, gain: 1 },
  },
  form: [],
};
{
  // The café is closing: the last checkers come home over a slow maqsum.
  const pluck = comp("B1231321", { range: ["a3", "a4"], size: 3, ring: true });
  const low = bass("R---R-5-");
  const hands = drums({
    congaLow: "x.......x.......",
    bongoHigh: "..x...x.....x...",
    bongoLow: "..............o.",
    shaker: "o.o.o.o.o.o.o.o.",
  });
  const a = "Am | Am | Dm | Am | Fmaj7 | G | E7 | E7";
  const a2 = "Am | Am | Dm | Am | Fmaj7 | G | E7 | Am";
  const b = "Dm | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am | E7";
  const evening =
    "a4/4. b4/8 c5/4 e5 | d5/8 c5 b4 c5 a4/2 | d5/4. e5/8 f5/4 a5 | g5/8 f5 e5 d5 e5/2 | a5/4. g5/8 f5/4 e5 | d5/8 e5 d5 c5 b4/2 | g#4/4 b4 d5/8 f5 e5 d5 | e5/2. r/4";
  const home =
    "e5/4. d5/8 c5/4 a4 | c5/8 d5 e5 g5 e5/2 | f5/4. e5/8 d5/4 f5 | e5/8 f5 e5 d5 c5/2 | a4/4 c5 f5/4. e5/8 | d5/4 b4 g5/4. f5/8 | e5/8 f5 e5 d5 b4/4 g#4 | a4/2. r/4";
  const tide =
    "f4/2 d4/4 a3 | g4/4. f4/8 d4/4 b3 | e4/2 g4/4 b4 | a4/4. g4/8 f4/4 c4 | d4/2 f4/4 a4 | g#4/4. f4/8 e4/4 d4 | c4/4. b3/8 a3/4 e4 | e4/8 d4 b3 d4 g#3/2";
  const shimmer = comp("..1.2.3.", { range: ["e4", "e5"], size: 3, ring: true });
  const rhythm = { oud: pluck, bass: low, darbuka: hands };
  deVuelta.form = [
    { chords: "Am | E7", parts: { oud: pluck } },
    { chords: a, parts: { flute: evening, ...rhythm } },
    { chords: a2, parts: { santur: home, ...rhythm } },
    { chords: b, parts: { cello: tide, santur: shimmer, ...rhythm } },
    {
      chords: a2,
      slowing: 2,
      parts: { flute: home, cello: "a3/1 | c4 | a3 | c4 | a3 | b3 | g#3 | a3", ...rhythm },
    },
    landing("Am", {
      flute: "e5/1",
      cello: "a3/1",
      santur: "r/8 a4 c5 e5 a5/2",
      oud: comp("x-------", { size: 6, range: ["a2", "a4"], ring: true }),
      bass: bass("R-------"),
    }),
  ];
}

export default {
  "dos-dados-en-estambul": dosDados,
  "la-barra-del-puerto": laBarra,
  "de-vuelta-a-casa": deVuelta,
} satisfies Record<string, Song>;
