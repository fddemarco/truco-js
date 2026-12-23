/** Mahjong: a garden, a pond and time. Five-note melodies for zither, flute and bowed strings. */
import { bass, comp, drums, landing, type Song } from "../score.ts";

const jardinDeBambu: Song = {
  title: "Jardín de bambú",
  tempo: 72,
  bar: 4,
  band: {
    flute: { plays: "shakuhachi", pan: 0.2, room: 0.75 },
    koto: { plays: "koto", pan: -0.25, room: 0.55, gain: 5 },
    cello: { plays: "cello", pan: 0.05, room: 0.6, gain: -5 },
    blocks: { plays: "kit", pan: 0, room: 0.7, gain: -4 },
  },
  form: [],
};
{
  const ripple = "d3/16 a3 d4 e4 f#4/8 a4 b4/4 a4 | r/2 d5/8 b4 a4/4";
  const chords = "D5 | D5 | Bm | Bm | G | A5 | D5 | D5";
  const koto1 =
    "d3/16 a3 d4 e4 f#4/8 a4 b4/4 a4 | r/2 d5/8 b4 a4 f#4 | b3/16 d4 f#4 a4 b4/8 d5 b4/4 f#4 | r/2 e4/8 f#4 b4/4 | g3/16 b3 d4 e4 g4/8 b4 d5/4 b4 | a3/16 e4 a4 b4 e5/8 b4 a4/4 e4 | d4/8 f#4 a4 b4 d5/4 a4 | d4/2 r";
  const breath =
    "a4/2. b4/8 d5 | e5/2 d5/4 b4 | d5/4. b4/8 a4/4 f#4 | b4/1 | d5/2 e5/4 g5 | e5/2. d5/8 b4 | a4/4. b4/8 d5/4 f#4 | a4/1";
  const breath2 =
    "f#5/2. e5/8 d5 | b4/2 a4/4 b4 | d5/4. e5/8 f#5/4 a5 | f#5/1 | g5/4 e5 d5/4. b4/8 | a4/2 b4/4 e5 | d5/1 | r/1";
  const drone = "d3/1 | a2 | b2 | f#3 | g2 | a2 | d3 | d3";
  const drops = drums({
    blockLow: "x....... | ........",
    blockHigh: "........ | ......o.",
    triangle: "o....... | ........ | ........ | ........",
  });
  jardinDeBambu.form = [
    { chords: "D5 | D5", parts: { koto: ripple } },
    { chords, parts: { koto: koto1, cello: drone } },
    { chords, parts: { flute: breath, koto: koto1, cello: drone, blocks: drops } },
    { chords, slowing: 2, parts: { flute: breath2, koto: koto1, cello: drone, blocks: drops } },
    landing("D5", { koto: "d3/16 a3 d4 f#4 a4/8 d5/4. r/4", cello: "d3/1", flute: "a4/1" }),
  ];
}

const vientoDelEste: Song = {
  title: "Viento del este",
  tempo: 96,
  bar: 4,
  band: {
    erhu: { plays: "fiddle", pan: 0.15, room: 0.6 },
    dulcimer: { plays: "dulcimer", pan: -0.25, room: 0.45, gain: 6 },
    koto: { plays: "koto", pan: 0.35, room: 0.45 },
    bass: { plays: "cello", pan: -0.05, room: 0.5, gain: -2 },
    kit: { plays: "kit", room: 0.6, gain: -2 },
  },
  form: [],
};
{
  const flow = comp("1.2.3.2. | 1.3.2.3.", { range: ["a3", "a4"], size: 3, ring: true });
  const low = bass("R---5---", "c2");
  const kit = drums({ blockLow: "x...x...", blockHigh: "..o...oo", tomLow: "o......." });
  const a = "Am | G | Am | Em | C | G | Am | Am";
  const b = "C | G | Am | Em | F | C | G | Am";
  const east =
    "a4`/4. c5/8 d5/4 e5 | d5`/4. e5/8 d5/8 b4 g4/4 | a4/4 c5/8 d5 e5/4. g5/8 | e5/1 | g5`/4. e5/8 d5/4 c5 | d5/8 e5 d5 b4 g4/2 | a4/8 c5 d5 c5 a4/4 g4 | a4/1";
  const far =
    "g5`/2 e5/4 c5 | d5/4. e5/8 g5/2 | a5/4. g5/8 e5/4 c5 | b4/8 d5 e5/2. | c5/4 d5/8 e5 a5/4 c6 | g5/4. e5/8 d5/8 c5 e5/4 | d5/8 e5 g5 e5 d5/4 b4 | a4/1";
  const answer =
    "e4/8 a4 c5 a4 e5 c5 a4 e4 | d4/8 g4 b4 g4 d5 b4 g4 d4 | e4/8 a4 c5 a4 e5 c5 a4 e4 | e4/8 g4 b4 g4 e5 b4 g4 e4 | e4/8 g4 c5 g4 e5 c5 g4 e4 | d4/8 g4 b4 g4 d5 b4 g4 d4 | e4/8 a4 c5 a4 e5 c5 a4 e4 | a4/4 e4 a3/2";
  const rhythm = { koto: flow, bass: low, kit };
  vientoDelEste.form = [
    { chords: "Am | G | Am | Em", parts: { koto: flow } },
    { chords: a, parts: { erhu: east, koto: flow, bass: low } },
    { chords: b, parts: { erhu: far, ...rhythm } },
    { chords: a, parts: { dulcimer: east.replaceAll("`", ""), ...rhythm } },
    { chords: a, slowing: 1, parts: { erhu: east, dulcimer: answer, ...rhythm } },
    landing("Am", { erhu: "a4/1", koto: "a3/16 c4 e4 a4 c5/8 e5/4. r/4", bass: "a2/1" }),
  ];
}

const cienFichas: Song = {
  title: "Ciento cuarenta y cuatro",
  tempo: 110,
  bar: 4,
  band: {
    dulcimer: { plays: "dulcimer", pan: 0.2, room: 0.4 },
    flute: { plays: "panFlute", pan: 0.05, room: 0.5, gain: -1 },
    pluck: { plays: "koto", pan: -0.3, room: 0.35 },
    bass: { plays: "doubleBass", room: 0.2 },
    kit: { plays: "kit", room: 0.4 },
  },
  form: [],
};
{
  // One for each tile: quick hands over a tidy pattern of wood.
  const step = comp("1.323.23", { range: ["g3", "g4"], size: 3 });
  const low = bass("R---5-R-", "e1");
  const kit = drums({
    blockHigh: "x..x..x.",
    blockLow: "....x..x",
    shaker: "oxoxoxox",
    triangle: "o....... | ........",
  });
  const a = "G | Em | C | D | G | Em | C D | G";
  const b = "Em | C | G | D | Em | C | Am D | G";
  const pairs =
    "g4/8 a4 b4 d5 e5 d5 b4 d5 | e5/8 g5 e5 d5 b4/2 | c5/8 e5 g5 e5 d5 c5 a4 c5 | d5/8 e5 d5 b4 a4/2 | b4/8 d5 g5 d5 e5 d5 b4 a4 | g4/8 b4 e5 d5 b4/4 g4 | a4/8 c5 e5 c5 d5 b4 a4 b4 | g4/2 r/8 d4 e4 g4";
  const above =
    "b5/4. a5/8 g5/4 e5 | g5/4. e5/8 c5/2 | d5/4. e5/8 g5/4 b5 | a5/2. r/4 | b5/8 a5 g5 e5 g5/4 b4 | c5/8 d5 e5 g5 e5/2 | c5/8 d5 e5 a5 g5 e5 d5 a4 | g4/2. r/4";
  const rhythm = { pluck: step, bass: low, kit };
  cienFichas.form = [
    {
      chords: "G | Em | C | D",
      parts: { pluck: step, kit: drums({ blockHigh: "x..x..x.", blockLow: "....x..x" }) },
    },
    { chords: a, parts: { dulcimer: pairs, ...rhythm } },
    { chords: b, parts: { flute: above, ...rhythm } },
    { chords: a, parts: { flute: pairs, ...rhythm } },
    {
      chords: b,
      parts: {
        dulcimer: above,
        flute: "g4/1 | e4 | g4 | a4 | b4 | g4 | e4/2 f#4 | g4/1",
        ...rhythm,
      },
    },
    { chords: a, slowing: 1, parts: { dulcimer: pairs, flute: pairs, ...rhythm } },
    landing("G", {
      dulcimer: "g4/16 b4 d5 g5 b5/4 r/2",
      flute: "d5/1",
      pluck: comp("x-------", { size: 5, range: ["g3", "g5"] }),
      bass: bass("R-------"),
      kit: drums({ triangle: "x......." }),
    }),
  ];
}

export default {
  "jardin-de-bambu": jardinDeBambu,
  "viento-del-este": vientoDelEste,
  "ciento-cuarenta-y-cuatro": cienFichas,
} satisfies Record<string, Song>;
