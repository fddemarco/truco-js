/** ¿Dónde está la bolita?: quick hands on a corner. Gypsy swing, a wedding clarinet, a sly habanera. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const seguiElVaso: Song = {
  title: "Seguí el vaso",
  tempo: 196,
  bar: 4,
  swing: 0.6,
  loose: true,
  band: {
    violin: { plays: "violin", pan: 0.2, room: 0.35 },
    guitar: { plays: "steelGuitar", pan: 0.05, room: 0.3 },
    pump: { plays: "steelGuitar", pan: -0.4, room: 0.2, gain: 1.5 },
    bass: { plays: "doubleBass", room: 0.15, gain: 1 },
  },
  form: [],
};
{
  // "La pompe": two guitars' worth of rhythm and no drums at all.
  const pompe = comp("x.X.x.X.", { range: ["e3", "f4"], size: 4 });
  const low = bass("R---5--- | R---5-a-");
  const a = "Am6 | Am6 | E7 | E7 | E7 | E7 | Am6 | Am6 | A7 | A7 | Dm6 | Dm6 | B7 | B7 | E7 | E7";
  const a2 =
    "Am6 | Am6 | E7 | E7 | E7 | E7 | Am6 | A7 | Dm6 | Dm6 | Am6 | Am6 | B7 | E7 | Am6 | Am6";
  const chase =
    "e5/8 r c5 a4 r e5 f5 e5 | a5/4 e5/8 c5 r/2 | d5/8 r b4 g#4 r d5 e5 d5 | f5/4 d5/8 b4 r/2 | g#4/8 b4 d5 f5 e5 d5 b4 g#4 | e5/4 r/8 d5 b4/4 g#4 | c5/8 b4 a4 c5 e5 f#5 a5/4 | e5/4 r/2. | g5/8 r e5 c#5 r g5 a5 g5 | bb5/4 g5/8 e5 r/2 | a5/8 f5 d5 a4 b4 d5 f5 a5 | f5/4 d5/8 b4 r/2 | d#5/8 f#5 a5 f#5 d#5 b4 a4 b4 | f#5/4 d#5/8 b4 r/2 | e5/8 g#5 b5 g#5 d5 b4 g#4 b4 | e5/4 r/2.";
  const chase2 =
    "a5/8 g#5 a5 e5 c5 e5 a4 c5 | e5/4 c5/8 a4 r/2 | b5/8 g#5 e5 d5 b4 d5 g#4 b4 | e5/4 d5/8 b4 r/2 | f5/8t e5 d#5 e5/4 b4 d5 | g#5/8t f#5 f5 e5/4 d5 b4 | a4/8 c5 e5 a5 f#5 e5 c5 a4 | c#5/8 e5 g5 a5 r/2 | f5/8 d5 a4 f5 r d5 a4/4 | b4/8 d5 f5 a5 b5/4 a5 | e5/8 c5 a4 e5 r c5 a4/4 | c5/8 e5 f#5 a5 c6/4 a5 | a5/8 f#5 d#5 b4 a5 f#5 d#5 b4 | g#5/8 e5 d5 b4 e5/4 g#4 | a4/4 r/8 e5 a5/4 r | r/1";
  const rhythm = { pump: pompe, bass: low };
  seguiElVaso.form = [
    { chords: "Am6 | E7 | Am6 | E7", parts: { pump: pompe } },
    { chords: a, parts: { violin: chase, ...rhythm } },
    { chords: a2, parts: { guitar: chase2, ...rhythm } },
    {
      chords: a,
      parts: {
        guitar: chase,
        violin:
          "c5/1 | c5 | b4 | b4 | d5 | d5 | c5 | c5 | c#5 | e5 | f5 | d5 | d#5 | f#5 | e5 | d5",
        ...rhythm,
      },
    },
    { chords: a2, parts: { violin: chase2, ...rhythm } },
    landing("Am6", {
      violin: "a5'/4 e5' a4/2",
      guitar: "c5'/4 b4' a4/2",
      pump: comp("X.X.X---", { size: 4 }),
      bass: bass("R.5.R---"),
    }),
  ];
}

const elQueMezcla: Song = {
  title: "El que mezcla",
  tempo: 138,
  bar: 4,
  loose: true,
  band: {
    clarinet: { plays: "clarinet", pan: 0.2, room: 0.35 },
    fiddle: { plays: "fiddle", pan: 0.35, room: 0.35, gain: -2 },
    accordion: { plays: "accordion", pan: -0.3, room: 0.3, gain: 1 },
    tuba: { plays: "tuba", room: 0.2, gain: 1 },
    kit: { plays: "kit", room: 0.3 },
  },
  form: [],
};
{
  // A wedding band's freilach, in D with a flat second.
  const chop = comp("..x...x. | ..x..xx.", { range: ["a3", "a4"], size: 3 });
  const low = bass("R-..5-..", "f1");
  const kit = drums({ kick: "x..x..x.", snare: "..xo.oxo", tambourine: "..x...x." });
  const a = "D | D | Cm | D | D | Gm | Cm | D";
  const b = "Gm | Gm | D | D | Cm | Cm | D | D";
  const spin =
    "a4/8 d5 eb5 f#5 a5~/4 f#5 | g5/8 f#5 eb5 d5 f#5/2 | eb5/8 g5 f#5 eb5 c5/4 eb5 | d5/8 eb5 d5 c5 a4/2 | f#5/16 g5 f#5 eb5 d5/8 f#5 a5~/4 a5 | bb5/8 a5 g5 f#5 g5/4 d5 | c5/8 eb5 g5 f#5 eb5 d5 c5 eb5 | d5/4 r/8 a4 d5/4 r";
  const hide =
    "g5/4. bb5/8 a5 g5 f#5 g5 | d5/8 g5 bb5 g5 d5/2 | f#5/4. a5/8 g5 f#5 eb5 f#5 | d5/8 f#5 a5 f#5 d5/2 | eb5/8 c5 eb5 g5 r g5 f#5 eb5 | c5/8 eb5 d5 c5 g4/4 c5 | d5/16 eb5 f#5 eb5 d5/8 c5 a4 c5 d5 eb5 | d5/4 r/2.";
  const rhythm = { accordion: chop, tuba: low, kit };
  elQueMezcla.form = [
    { chords: "D | Cm | D | D", parts: rhythm },
    { chords: a, parts: { clarinet: spin, ...rhythm } },
    { chords: a, parts: { clarinet: spin, fiddle: duet(spin, "G harmonic"), ...rhythm } },
    { chords: b, parts: { fiddle: hide, ...rhythm } },
    {
      chords: b,
      parts: { clarinet: hide, fiddle: "bb4/1 | d5 | a4 | f#4 | g4 | eb4 | f#4 | a4", ...rhythm },
    },
    { chords: a, parts: { fiddle: spin, ...rhythm } },
    { chords: a, parts: { clarinet: duet(spin, "G harmonic"), fiddle: spin, ...rhythm } },
    landing("D", {
      clarinet: "d5'/4 a5' d6/2",
      fiddle: "f#5'/4 f#5' f#5/2",
      accordion: comp("x.x.X---"),
      tuba: bass("R.L.R---", "f1"),
      kit: drums({ kick: "x.x.X...", crash: "....o...", snare: "xxxxX..." }),
    }),
  ];
}

const tresVasos: Song = {
  title: "Tres vasos",
  tempo: 104,
  bar: 4,
  band: {
    trumpet: { plays: "mutedTrumpet", pan: 0.15, room: 0.4 },
    clarinet: { plays: "clarinet", pan: -0.15, room: 0.4, gain: -1 },
    pizzicato: { plays: "pizzicato", pan: -0.35, room: 0.35, gain: 3 },
    bass: { plays: "doubleBass", room: 0.2, gain: 1 },
    kit: { plays: "kit", room: 0.3 },
  },
  form: [],
};
{
  // A habanera on tiptoe: it looks at you, and it isn't in that cup.
  const pluck = comp("..x.x.x.", { range: ["a3", "bb4"], size: 3 });
  const low = bass("R--5r-5-", "e1");
  const kit = drums({
    castanets: "x..xx.x. | x..xx.xx",
    kick: "x..xx.x.",
    triangle: "....o... | ........",
    shaker: "xoxoxoxo",
  });
  const a = "Gm | Gm | D7 | D7 | D7 | D7 | Gm | Gm";
  const b = "Eb | Bb | F7 | Bb | Eb | Bb | A7 | D7";
  const wink =
    "d5/8t eb5 d5 c#5/8 d5 bb4/4 g4 | bb4/8 a4 bb4 d5 g5/2 | f#5/8t g5 f#5 eb5/8 d5 c5/4 a4 | c5/8 b4 c5 eb5 d5/2 | a4/8t bb4 a4 g#4/8 a4 c5/4 eb5 | d5/8 c5 a4 f#4 a4/2 | bb4/8 d5 g5 d5 f#5 g5 a5 bb5 | g5'/4 d5' g4/2";
  const palm =
    "g5/4. f5/8 eb5/4 bb4 | d5/4. c5/8 bb4/4 f4 | a4/8 c5 eb5 g5 f5/4 eb5 | d5/2. r/4 | g5/4. ab5/8 g5/4 eb5 | f5/4. eb5/8 d5/4 bb4 | c#5/8 e5 g5 bb5 a5/4 g5 | f#5'/4 a5' d5/2";
  const rhythm = { pizzicato: pluck, bass: low, kit };
  tresVasos.form = [
    { chords: "Gm | D7 | D7 | Gm", parts: rhythm },
    { chords: a, parts: { trumpet: wink, ...rhythm } },
    { chords: b, parts: { clarinet: palm, ...rhythm } },
    {
      chords: a,
      parts: {
        clarinet: wink,
        trumpet:
          "r/1 | r/2 r/8 d5' bb4' g4' | r/1 | r/2 r/8 c5' a4' f#4' | r/1 | r/2 r/8 a4' c5' eb5' | r/1 | r/2 g5'/4 r",
        ...rhythm,
      },
    },
    {
      chords: b,
      parts: { trumpet: palm, clarinet: "eb4/1 | d4 | eb4 | d4 | eb4 | d4 | c#4 | c4", ...rhythm },
    },
    { chords: a, slowing: 1, parts: { trumpet: duet(wink, "G harmonic"), ...rhythm } },
    landing("Gm", {
      trumpet: "g5'/4 d5' g4/2",
      clarinet: "bb4'/4 a4' g4/2",
      pizzicato: comp("x.x.x..."),
      bass: bass("R.5.R---"),
      kit: drums({ castanets: "xxxxX...", kick: "....x..." }),
    }),
  ];
}

export default {
  "segui-el-vaso": seguiElVaso,
  "el-que-mezcla": elQueMezcla,
  "tres-vasos": tresVasos,
} satisfies Record<string, Song>;
