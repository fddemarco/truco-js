/** Chancho va: the silliest game of the lot. A tuba, a banjo and a village fair's cumbia. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const chanchoVa: Song = {
  title: "Chancho va",
  tempo: 128,
  bar: 4,
  band: {
    clarinet: { plays: "clarinet", pan: 0.25, room: 0.3 },
    trombone: { plays: "trombone", pan: -0.2, room: 0.35, gain: -1 },
    banjo: { plays: "banjo", pan: -0.35, room: 0.2 },
    tuba: { plays: "tuba", room: 0.2, gain: 1 },
    kit: { plays: "kit", room: 0.25 },
  },
  form: [],
};
{
  const pluck = comp("..x...xu", { range: ["a3", "a4"], size: 3 });
  const low = bass("R-..5-.. | R-..5-R.", "f1");
  const kit = drums({
    kick: "x...x...",
    snare: "..x...xo",
    hat: "x.x.x.x.",
    blockHigh: "...x.... | ...x.x..",
  });
  const a = "F | F | C7 | C7 | C7 | C7 | F | F C7";
  const a2 = "F | F7 | Bb | Bb | C7 | C7 | F | F";
  const b = "Dm | Dm | A7 | A7 | G7 | G7 | C7 | C7";
  const trot =
    "c5'/8 c5' a4' f4' a4/4 c5 | d5/8 c5 b4 c5 a4/2 | bb4'/8 bb4' g4' e4' g4/4 bb4 | c5/8 bb4 a4 bb4 g4/2 | e5'/8 e5' c5' g4' c5/4 e5 | f5/8 e5 d5 c5 bb4/2 | a4'/8 c5' f5' c5' a5/4 f5 | c5'/4 a4' g4/2";
  const trot2 =
    "f5/8 e5 f5 c5 a4/4 c5 | f5/8 e5 eb5 c5 a4/2 | d5/8 c5 d5 f5 bb5/4 f5 | d5/8 c5 bb4 a4 f4/2 | e4/8 g4 bb4 c5 e5/4 d5 | c5/8 bb4 g4 e4 g4/4 bb4 | a4'/8 c5' f5' a5' c5'/4 e5' | f5/2 r/2";
  const oink =
    "d4/4. a3/8 d4/4 f4 | a4/4 f4 d4/2 | c#4/4. a3/8 c#4/4 e4 | g4/4 e4 a3/2 | b3/4. g3/8 b3/4 d4 | f4/4 d4 b3/2 | c4/4 e4 g4 bb4 | c5/2 bb3/4 g3";
  const giggle =
    "r/2 f5'/8 a5' f5' d5' | r/2 a5'/8 f5' d5' a4' | r/2 e5'/8 g5' e5' c#5' | r/2 g5'/8 e5' c#5' a4' | r/2 d5'/8 f5' d5' b4' | r/2 g5'/8 f5' d5' b4' | c5/8 b4 c5 e5 g5 e5 c5 bb4 | g4/4 bb4 c5 e5";
  const rhythm = { banjo: pluck, tuba: low, kit };
  chanchoVa.form = [
    {
      chords: "F | C7 | F | C7",
      parts: { tuba: low, kit: drums({ blockHigh: "x...x.x.", blockLow: "..x....x" }) },
    },
    { chords: a, parts: { clarinet: trot, ...rhythm } },
    { chords: a2, parts: { clarinet: trot2, ...rhythm } },
    { chords: b, parts: { trombone: oink, clarinet: giggle, ...rhythm } },
    {
      chords: a,
      parts: {
        clarinet: trot,
        trombone: "f3/2 a3 | c4/1 | bb3/2 g3 | e3/1 | g3/2 bb3 | c4/1 | a3/2 c4 | f3/2 e3",
        ...rhythm,
      },
    },
    { chords: b, parts: { trombone: oink, clarinet: giggle, ...rhythm } },
    { chords: a2, parts: { clarinet: duet(trot2, "F major"), ...rhythm } },
    landing("F", {
      clarinet: "f5'/4 c5' f4/2",
      trombone: "a3'/4 g3' f3/2",
      tuba: bass("R.L.R---", "f1"),
      banjo: comp("x.x.x---"),
      kit: drums({ kick: "x.x.X...", splash: "....x...", blockHigh: ".......X" }),
    }),
  ];
}

const cuatroIguales: Song = {
  title: "Cuatro iguales",
  tempo: 108,
  bar: 4,
  swing: 0.62,
  band: {
    bassoon: { plays: "bassoon", pan: -0.15, room: 0.35 },
    clarinet: { plays: "clarinet", pan: 0.25, room: 0.35 },
    pizzicato: { plays: "pizzicato", pan: -0.3, room: 0.35, gain: 2 },
    xylophone: { plays: "xylophone", pan: 0.4, room: 0.35, gain: -3 },
    bass: { plays: "doubleBass", room: 0.2 },
    kit: { plays: "brushes", room: 0.3 },
  },
  form: [],
};
{
  // On tiptoe: everybody watching everybody's hands.
  const pluck = comp("..x...x.", { range: ["g3", "g4"], size: 3 });
  const low = bass("R...5... | R...5.a.");
  const kit = drums({
    blockLow: "x...x...",
    blockHigh: "..x...xo",
    hat: "..x...x.",
    snare: "o.xoo.xo",
  });
  const a = "Cm | Cm | Fm | G7 | Cm | Ab7 | G7 | Cm";
  const b = "Fm | Fm | Cm | Cm | D7 | D7 | G7 | G7";
  const sneak =
    "c3'/4 eb3' g3' eb3' | c4/8 b3 c4 g3 eb3/2 | f3'/4 ab3' c4' ab3' | g3/8 f#3 g3 b3 d4/2 | eb4/8 d4 c4 g3 eb3/4 g3 | c4/8 bb3 ab3 gb3 eb3/2 | d3'/4 f3' b3/8 ab3 g3 f3 | eb3'/4 g3' c3/2";
  const whisper =
    "c5/8 r ab4 r f4 r ab4 c5 | db5/8 c5 r/4 ab4/2 | c5/8 r g4 r eb4 r g4 c5 | d5/8 c5 r/4 g4/2 | f#4/8 r a4 r c5 r a4 f#4 | eb5/8 d5 r/4 c5/2 | b4/8 d5 f5 d5 ab5/4 f5 | g5'/4 r g4/2";
  const taps =
    "r/2 r/8 eb5 g5 c5 | r/1 | r/2 r/8 c5 f5 ab5 | r/1 | r/2 r/8 g5 eb5 c5 | r/1 | r/2 r/8 f5 d5 b4 | c5'/4 g4' c5' r";
  const rhythm = { pizzicato: pluck, bass: low, kit };
  cuatroIguales.form = [
    { chords: "Cm | Cm | G7 | Cm", parts: rhythm },
    { chords: a, parts: { bassoon: sneak, ...rhythm } },
    { chords: a, parts: { bassoon: sneak, xylophone: taps, ...rhythm } },
    { chords: b, parts: { clarinet: whisper, ...rhythm } },
    {
      chords: a,
      parts: {
        clarinet:
          "eb5'/4 c5' g4' c5' | eb5/8 d5 eb5 c5 g4/2 | ab4'/4 c5' f5' c5' | b4/8 a4 b4 d5 g5/2 | g5/8 f5 eb5 d5 c5/4 g4 | gb5/8 eb5 c5 ab4 gb4/2 | f4'/4 b4' d5/8 f5 d5 b4 | c5'/4 g4' c5/2",
        bassoon:
          "c3/2 g3 | c3/2 g3 | f3/2 c4 | g3/2 b3 | c4/2 g3 | ab3/2 eb3 | g3/2 f3 | eb3/4 g3 c3/2",
        ...rhythm,
      },
    },
    {
      chords: b,
      parts: {
        clarinet: whisper,
        bassoon: "f3/1 | ab3 | g3 | eb3 | d3 | f#3 | g3 | f3",
        ...rhythm,
      },
    },
    { chords: a, slowing: 1, parts: { bassoon: sneak, xylophone: taps, ...rhythm } },
    landing("Cm", {
      bassoon: "c3'/4 g2' c2/2",
      pizzicato: comp("x.x.x..."),
      xylophone: "c5'/4 g4' c6/2",
      bass: bass("R.5.R---"),
      kit: drums({ blockHigh: "x.x.X...", kick: "....x..." }),
    }),
  ];
}

const manoALaMesa: Song = {
  title: "Mano a la mesa",
  tempo: 94,
  bar: 4,
  band: {
    accordion: { plays: "accordion", pan: 0.15, room: 0.3 },
    guitar: { plays: "cleanGuitar", pan: 0.35, room: 0.3, gain: -2 },
    organ: { plays: "organ", pan: -0.35, room: 0.25, gain: 1 },
    bass: { plays: "bassGuitar", room: 0.1, gain: 1 },
    kit: { plays: "kit", room: 0.25, gain: 2 },
  },
  form: [],
};
{
  // Cumbia: the güiro's "chic, chiqui-chic", and the chord always off the beat.
  const chop = comp("..x...x.", { range: ["g3", "g4"], size: 3 });
  const low = bass("R-.5R-.5 | R-.55-L.");
  const kit = drums({
    guiroLong: "x...x...x...x...",
    guiroShort: "..xx..xx..xx..xx",
    congaMute: "x...x...x...x...",
    congaHigh: "..x...x...x...xx",
    kick: "x.......x.......",
    timbaleHigh: "................ | ............x.xx",
  });
  const a = "Am | Am | Dm | Dm | E7 | E7 | Am | Am";
  const b = "F | C | G | Am | F | C | E7 | Am";
  const party =
    "e5/8 e5 d5/16 c5 a4/8 c5 d5 e5/4 | r/8 a4 c5 d5 e5/16 d5 c5/8 a4/4 | f5/8 f5 e5/16 d5 a4/8 d5 e5 f5/4 | r/8 a4 d5 e5 f5/16 e5 d5/8 a4/4 | g#4/8 b4 d5 e5 r d5 b4 g#4 | e4/8 g#4 b4 d5 r c5 b4/4 | a4/8 c5 e5 a5 g5/16 e5 d5/8 c5 d5 | a4/4 r/2.";
  const slap =
    "a5/4 f5/8 c5 a4 c5 f5 a5 | g5/4 e5/8 c5 g4 c5 e5 g5 | b5/4 g5/8 d5 b4 d5 g5 b5 | a5/4. g5/16 e5 c5/2 | a5/8 a5 f5 c5 r a5 f5 c5 | g5/8 g5 e5 c5 r g5 e5 c5 | b4/8 d5 e5 g#5 r e5 d5 b4 | a4/4 r/2.";
  const pick =
    "a3/16 c4 e4 a4 e4 c4 a3 c4 e4 a4 e4 c4 a3/8 r | r/1 | d4/16 f4 a4 d5 a4 f4 d4 f4 a4 d5 a4 f4 d4/8 r | r/1 | e4/16 g#4 b4 d5 b4 g#4 e4 g#4 b4 d5 b4 g#4 e4/8 r | r/1 | a3/16 c4 e4 a4 e4 c4 a3 c4 e4 a4 e4 c4 a3/8 r | r/1";
  const rhythm = { organ: chop, bass: low, kit };
  manoALaMesa.form = [
    { chords: "Am | Am | E7 | Am", parts: { organ: chop, kit } },
    { chords: a, parts: { accordion: party, ...rhythm } },
    { chords: b, parts: { accordion: slap, ...rhythm } },
    { chords: a, parts: { guitar: pick, ...rhythm } },
    { chords: a, parts: { accordion: duet(party, "A harmonic"), guitar: pick, ...rhythm } },
    { chords: b, parts: { accordion: duet(slap, "A minor"), ...rhythm } },
    landing("Am", {
      accordion: "a4&c5&e5'/4 r a4&c5&e5'/8 a4&c5&e5' r/4",
      organ: comp("x...xx.."),
      bass: bass("R...RR.."),
      kit: drums({ kick: "x...xx..", congaHigh: "x...xX..", clap: ".......X" }),
    }),
  ];
}

export default {
  "chancho-va": chanchoVa,
  "cuatro-iguales": cuatroIguales,
  "mano-a-la-mesa": manoALaMesa,
} satisfies Record<string, Song>;
