/** Generala: dice in a leather cup, as on the Río de la Plata. Candombe and a carnival murga. */
import { bass, comp, drums, duet, landing, type Drums, type Song } from "../score.ts";

/** The three drums of candombe on congas and a tom: chico, repique and piano, with the clave on wood. */
const candombe = (rest: Drums["steps"] = {}) =>
  drums({
    congaMute: ".xxx.xxx.xxx.xxx",
    congaHigh: "X..x..x.x...x.x. | X..x..x...xxx...",
    congaLow: "x......x..x.x...",
    claves: "x..x..x...x.x...",
    ...rest,
  });

const cubilete: Song = {
  title: "Cubilete",
  tempo: 108,
  bar: 4,
  loose: true,
  band: {
    sax: { plays: "sopranoSax", pan: 0.15, room: 0.4 },
    piano: { plays: "piano", pan: -0.25, room: 0.3 },
    guitar: { plays: "guitar", pan: 0.35, room: 0.25 },
    bass: { plays: "bassGuitar", room: 0.1, gain: 1 },
    tambores: { plays: "roomKit", room: 0.3, gain: 5 },
  },
  form: [],
};
{
  const chop = comp("x..x..x...x.x...", { range: ["b3", "b4"], size: 4 });
  const strum = comp("..xu..xu..xu..xu", { range: ["e3", "g4"], size: 4 });
  const low = bass("R--R--5---R.5.a.");
  const a = "Em7 | A7 | Dmaj7 | Bm7 | Em7 | A7 | Dmaj7 | Dmaj7";
  const b = "Gmaj7 | F#7 | Bm7 | E7 | Gmaj7 | F#7 | Bm7 | B7";
  const roll =
    "b4/8 d5/16 e5 r/16 g5/8 e5/16 d5/8 b4 d5/4 | c#5/8 e5/16 g5 r/16 a5/8 g5/16 e5/8 c#5 a4/4 | f#5/8 e5/16 d5 r/16 a4/8 d5/16 f#5/8 a5 f#5/4 | d5/4. b4/8 r/2 | g5/8 f#5/16 e5 r/16 b4/8 e5/16 g5/8 b5 a5/8 g5 | e5/8 c#5/16 a4 r/16 c#5/8 e5/16 g5/8 f#5 e5/4 | d5/4. a4/16 b4 d5/8 e5 f#5/4 | a5/4. r/8 r/2";
  const shout =
    "b5/4. a5/8 f#5/4 d5 | a#4/8 c#5 e5 f#5 r g5 f#5/4 | d5/8 f#5 a5 f#5 r d5 b4/4 | g#4/8 b4 d5 e5 r/2 | b5/8 a5/16 b5 r/8 f#5 g5 f#5 d5 b4 | c#5/8 e5 f#5 a#5 r g5 f#5 e5 | d5/4. c#5/8 b4/4 f#4 | a4/8 b4 d#5 f#5 a5/4 r";
  const rhythm = { piano: chop, bass: low, tambores: candombe() };
  cubilete.form = [
    { chords: "Em7 | A7", parts: { tambores: drums({ claves: "x..x..x...x.x..." }) } },
    { chords: "Em7 | A7 | Em7 | A7", parts: { bass: low, tambores: candombe() } },
    { chords: a, parts: { sax: roll, ...rhythm } },
    { chords: b, parts: { sax: shout, guitar: strum, ...rhythm } },
    { chords: a, parts: { piano: roll, guitar: strum, bass: low, tambores: candombe() } },
    { chords: b, parts: { sax: shout, guitar: strum, ...rhythm } },
    { chords: a, parts: { sax: roll, guitar: strum, ...rhythm } },
    landing("Em9", {
      sax: "b4/1",
      piano: comp("X-------", { size: 5, range: ["g3", "g5"] }),
      bass: bass("R-------"),
      tambores: drums({ congaLow: "X.......", congaHigh: "X.......", claves: "x..x..x." }),
    }),
  ];
}

const generalaServida: Song = {
  title: "Generala servida",
  tempo: 120,
  bar: 4,
  band: {
    trumpet: { plays: "trumpet", pan: 0.2, room: 0.4, gain: -1 },
    trombone: { plays: "trombone", pan: -0.25, room: 0.4 },
    clarinet: { plays: "clarinet", pan: 0.35, room: 0.35, gain: -2 },
    guitar: { plays: "guitar", pan: -0.35, room: 0.25, gain: 1 },
    tuba: { plays: "tuba", room: 0.25, gain: 1 },
    kit: { plays: "roomKit", room: 0.3, gain: 3 },
  },
  form: [],
};
{
  // A murga on its way down the street: bass drum, cymbal and snare.
  const strum = comp("x.xux.xu", { range: ["e3", "g4"], size: 4 });
  const low = bass("R-..5-R.", "f1");
  const murga = drums({
    kick: "X..x..X.X..x....",
    snare: "..x.xox...x.xoxx",
    open: "x...x...x...x...",
    hat: "..x...x...x...x.",
  });
  const a = "G | E7 | Am | D7 | Am | D7 | G | D7";
  const a2 = "G | G7 | C | Cm | G E7 | A7 D7 | G | G";
  const b = "Em | B7 | Em | Em | Am | Em | F#7 | B7";
  const salute =
    "d5/8 d5/16 d5 d5/8 g5 b5/4 g5 | g#5/8 f5 e5 d5 b4/2 | e5/8 e5/16 e5 e5/8 a5 c6/4 a5 | f#5/8 a5 f#5 d5 c5/2 | c5/8 e5 a5 e5 g5 f#5 e5/4 | f#5/8 a5 c6 a5 f#5 e5 d5/4 | b4/8 d5 g5 b5 a5 g5 e5 g5 | f#5'/4 d5' d5/2";
  const salute2 =
    "d5/8 d5/16 d5 d5/8 g5 b5/4 g5 | f5/8 d5 b4 d5 g5/2 | e5/8 g5 c6 g5 e5 g5 c6/4 | eb5/8 g5 c6 g5 eb5/2 | d5/8 g5 b5 g5 e5 g#5 b5 g#5 | a5/8 g5 e5 c#5 f#5 e5 d5 c5 | b4/8 d5 g5'/4 g5' g5' | g5/4 r/2.";
  const alley =
    "e4/4. f#4/8 g4/4 b4 | d#4/4. f#4/8 a4/2 | g4/4. a4/8 b4/4 e5 | b4/2 g4 | c5/4. b4/8 a4/4 e4 | b4/4. a4/8 g4/4 e4 | f#4/4 a#4 c#5 e5 | d#5/2 b4";
  const tease =
    "r/2 r/8 b4 e5 g5 | r/1 | r/2 r/8 b4 e5 g5 | r/1 | r/2 r/8 a4 c5 e5 | r/1 | r/2 r/8 a#4 c#5 e5 | d#5'/4 f#5' b5/2";
  const rhythm = { guitar: strum, tuba: low, kit: murga };
  generalaServida.form = [
    { chords: "G | E7 | Am D7 | G", parts: { kit: murga, guitar: strum } },
    { chords: a, parts: { trumpet: salute, ...rhythm } },
    {
      chords: a2,
      parts: {
        trumpet: salute2,
        trombone: "b3/2 d4 | b3 f3 | e4 c4 | eb4 c4 | d4 b3 | c#4 c4 | b3 d4 | g3 r",
        ...rhythm,
      },
    },
    { chords: b, parts: { trombone: alley, clarinet: tease, ...rhythm } },
    {
      chords: a,
      parts: {
        clarinet: salute,
        trombone: "b3/2 d4 | b3 g#3 | c4 e4 | d4 c4 | c4 e4 | d4 f#4 | d4 b3 | a3 f#3",
        ...rhythm,
      },
    },
    { chords: b, parts: { trumpet: alley, clarinet: tease, ...rhythm } },
    {
      chords: a2,
      parts: {
        trumpet: duet(salute2, "G major"),
        trombone: "b3/2 d4 | b3 f3 | e4 c4 | eb4 c4 | d4 b3 | c#4 c4 | b3 d4 | g3 r",
        ...rhythm,
      },
    },
    landing("G", {
      trumpet: "g5&d5'/4 r g5&d5/2",
      trombone: "b3'/4 r b3/2",
      tuba: bass("R...R---", "f1"),
      guitar: comp("x...X---"),
      kit: drums({ kick: "X...X...", crash: "....x...", snare: "x.xxX..." }),
    }),
  ];
}

const tercerTiro: Song = {
  title: "Tercer tiro",
  tempo: 92,
  bar: 4,
  loose: true,
  band: {
    guitar: { plays: "guitar", pan: 0.15, room: 0.4 },
    vibes: { plays: "vibraphone", pan: 0.3, room: 0.45, gain: -1 },
    keys: { plays: "electricPiano", pan: -0.3, room: 0.35, gain: 1 },
    bass: { plays: "fretless", room: 0.15, gain: 1 },
    tambores: { plays: "roomKit", room: 0.35, gain: 2 },
  },
  form: [],
};
{
  // Candombe at walking pace: the cup shakes, and nobody breathes.
  const pad = comp("x--x--x---x-x---", { range: ["a3", "c5"], size: 4 });
  const low = bass("R--R--5-----R.a.");
  const soft = drums({
    congaMute: ".ooo.ooo.ooo.ooo",
    congaLow: "x......x..x.x...",
    claves: "x..x..x...x.x...",
    shaker: "xoxoxoxoxoxoxoxo",
  });
  const a = "Am7 | D7 | Gmaj7 | C6 | F#m7b5 | B7b9 | Em7 | Em7";
  const b = "Cmaj7 | Bm7 | Am7 | Gmaj7 | Cmaj7 | Bm7 | Am7 | B7";
  const shake =
    "e5/4. c5/16 d5 e5/8 g5 e5/4 | f#5/4. e5/16 d5 c5/8 a4 c5/4 | b4/4. a4/16 b4 d5/8 f#5 d5/4 | e5/2. r/4 | c5/4. b4/16 a4 c5/8 e5 a5/4 | f#5/8 a5 c6/4 b5/8 a5 f#5 d#5 | e5/4. b4/16 d5 e5/8 g5 b4/4 | e5/2. r/4";
  const hope =
    "g5/4 e5/8 g5 b5/4. g5/8 | f#5/4 d5/8 f#5 a5/2 | e5/4 c5/8 e5 g5/4. e5/8 | d5/4 b4/8 d5 f#5/2 | g5/8 b5 e5 g5 c5 e5 g5/4 | f#5/8 a5 d5 f#5 b4 d5 f#5/4 | e5/8 g5 c5 e5 a4 c5 e5/4 | d#5/4 f#5 a5 r";
  const rhythm = { keys: pad, bass: low, tambores: soft };
  tercerTiro.form = [
    { chords: "Am7 | B7", parts: { keys: pad, tambores: soft } },
    { chords: a, parts: { guitar: shake, ...rhythm } },
    { chords: b, parts: { vibes: hope, ...rhythm } },
    { chords: a, parts: { guitar: duet(shake, "E minor"), ...rhythm } },
    {
      chords: b,
      slowing: 1,
      parts: { vibes: hope, guitar: "e4/1 | d4 | c4 | b3 | e4 | d4 | c4 | b3", ...rhythm },
    },
    landing("Em9", {
      keys: comp("x-------", { size: 5, range: ["b3", "a5"] }),
      guitar: "r/8 e4 g4 b4 f#5/2",
      bass: bass("R-------"),
      tambores: drums({ congaLow: "x.......", claves: "x..x..x." }),
    }),
  ];
}

export default {
  cubilete,
  "generala-servida": generalaServida,
  "tercer-tiro": tercerTiro,
} satisfies Record<string, Song>;
