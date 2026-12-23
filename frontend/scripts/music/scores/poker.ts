/** Póker: smoke, green felt and a face that gives nothing away. Jazz, blues and a saloon piano. */
import { bass, comp, drums, landing, type Song } from "../score.ts";

const caraDePoker: Song = {
  title: "Cara de póker",
  tempo: 84,
  bar: 4,
  swing: 0.64,
  loose: true,
  band: {
    trumpet: { plays: "mutedTrumpet", pan: 0.15, room: 0.55 },
    piano: { plays: "piano", pan: -0.25, room: 0.4 },
    bass: { plays: "doubleBass", room: 0.2, gain: 2 },
    kit: { plays: "brushes", room: 0.35 },
  },
  form: [],
};
{
  // A minor blues, slow, with a walking bass and brushes.
  const chords = "Cm7 | Fm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7";
  const low = bass("R-3-5-6- | R-5-3-a-");
  const stabs = comp("...x---. | .......x | ..x--... | ....x-x.", {
    range: ["bb3", "bb4"],
    size: 4,
  });
  const kit = drums({ ride: "x.x.x.xx", snare: "x.x.x.x.", pedal: "..x...x.", kick: "o......." });
  const bluff =
    "r/8 g4 c5 eb5 g5/4. f5/8 | eb5/8 c5 r/4 ab4/2 | r/8 g4 bb4 c5 eb5/8 c5 gb4 f4 | g4/2. r/4 | r/8 c5 f5 ab5 g5/4. f5/8 | eb5/8 c5 r/4 ab4/2 | r/8 g4 bb4 c5 eb5/4 d5/8 c5 | c5/2. r/4 | eb5/4. c5/8 gb5/4 eb5 | d5/4. b4/8 f4/4 ab4 | g4/8 bb4 c5 eb5 c5/2 | b4/4 d5 g4 r";
  const read =
    "g5/4. gb5/8 f5 eb5 c5/4 | ab5/4 g5/8 f5 c5/2 | bb4/8 c5 eb5 c5 g5/4 eb5 | c5/4 r/2. | c5/8 eb5 f5 ab5 c6/4. ab5/8 | f5/8 eb5 c5 ab4 f4/2 | eb5/8t d5 c5 bb4/4 g4/8 bb4 c5/4 | eb5/2. r/4 | c5/8 eb5 gb5 ab5 gb5/4 eb5 | f5/8 d5 b4 ab4 g4/2 | c5/8 bb4 g4 eb4 g4/4 bb4 | g4/2. r/4";
  const keys =
    "eb5/8 g5 bb5 g5 r c5 eb5/4 | ab5/8 g5 f5 eb5 c5/4 ab4 | r/4 eb5/8 f5 gb5 f5 eb5 c5 | bb4/8 c5 r/4 g4/2 | c6/4 ab5/8 f5 eb5 c5 ab4/4 | r/8 f4 ab4 c5 eb5/4 f5 | g5/8t f5 eb5 c5/4 bb4/8 g4 eb4/4 | r/1 | gb5/8 eb5 c5 ab4 c5/4 eb5 | f5/8 ab5 g5 f5 d5/4 b4 | c5/8 eb5 g5 bb5 g5/2 | f5/8 d5 b4 g4 r/2";
  caraDePoker.form = [
    { chords: "Cm7 | G7", parts: { bass: low, kit } },
    { chords, parts: { trumpet: bluff, piano: stabs, bass: low, kit } },
    { chords, parts: { piano: keys, bass: low, kit } },
    { chords, slowing: 1, parts: { trumpet: read, piano: stabs, bass: low, kit } },
    landing("Cm9", {
      trumpet: "d5/1",
      piano: comp("x-------", { size: 5, range: ["eb3", "d5"] }),
      bass: bass("R-------"),
      kit: drums({ ride: "x......." }),
    }),
  ];
}

const allIn: Song = {
  title: "All in",
  tempo: 96,
  bar: 2,
  loose: true,
  band: {
    right: { plays: "honkyTonk", pan: 0.15, room: 0.3 },
    left: { plays: "honkyTonk", pan: -0.15, room: 0.3, gain: 2 },
    banjo: { plays: "banjo", pan: 0.4, room: 0.25, gain: -3 },
    tuba: { plays: "tuba", pan: -0.1, room: 0.2, gain: -3 },
    kit: { plays: "kit", room: 0.25, gain: -2 },
  },
  form: [],
};
{
  // A saloon's rag: the left hand strides, the right one arrives early to everything.
  const stride = comp("B.x.F.x.", { range: ["g3", "g4"], size: 3 });
  const low = bass("R-..5-..");
  const kit = drums({ kick: "x...x...", snare: "..o...x.", blockHigh: "..x.x.x." });
  const pluck = comp("..x...x.", { range: ["c4", "c5"], size: 3 });
  const a = "C | C | G7 | G7 | G7 | G7 | C | C | C | C7 | F | Fm | C | G7 | C | C";
  const b = "F | F | C | C | G7 | G7 | C | C7 | F | F | C | A7 | D7 | G7 | C | C";
  const rag =
    "e5/16 g5/8 e5/16 c5 g4 a4 c5 | e5/8 g5/16 e5/8 c5/16 g4/8 | d5/16 f5/8 d5/16 b4 g4 a4 b4 | f5/8 g5/16 f5/8 d5/16 b4/8 | g5/16 b5/8 g5/16 f5 d5 b4 d5 | f5/8 e5/16 d5/8 b4/16 g4/8 | e5/16 d#5 e5 g5/8 e5/16 c5/8 | r/16 g4 a4 b4 c5/8 g4 | e5/16 g5/8 e5/16 c5 g4 a4 c5 | e5/8 g5/16 bb5/8 g5/16 e5/8 | a5/16 c6/8 a5/16 f5 c5 d5 f5 | ab5/8 g5/16 f5/8 c5/16 ab4/8 | g5/16 e5 c5 g4/8 c5/16 e5/8 | f5/16 d5 b4 g4/8 a4/16 b4/8 | c5/16 e5 g5 c6/8 g5/16 e5/8 | c5/4 r";
  const raise =
    "c5&a5/8 c5&a5/16 c5&g#5/8 c5&a5/16 f5/8 | c5/16 d5 f5 a5/8 f5/16 c5/8 | c5&g5/8 c5&g5/16 c5&f#5/8 c5&g5/16 e5/8 | c5/16 d5 e5 g5/8 e5/16 c5/8 | b4&f5/8 b4&f5/16 b4&e5/8 b4&f5/16 d5/8 | g4/16 a4 b4 d5/8 b4/16 g4/8 | c5/16 e5 g5 e5/8 c5/16 g4/8 | bb4/8 c5 e5 g5 | c5&a5/8 c5&a5/16 c5&g#5/8 c5&a5/16 f5/8 | c5/16 d5 f5 a5/8 c6/16 a5/8 | g5/16 e5 c5 e5/8 g5/16 c6/8 | c#6/16 a5 g5 e5/8 c#5/16 a4/8 | f#5/16 a5 f#5 d5/8 c5/16 a4/8 | b4/16 d5 f5 g5/8 f5/16 d5/8 | c5/16 e5 g5 c6/8 g5/16 e5/8 | c5/4 r";
  const rhythm = { left: stride, tuba: low, kit };
  allIn.form = [
    {
      chords: "C | A7 | D7 | G7",
      parts: {
        right:
          "c5&e5&g5/8 g4/16 a4 c5/8 e5 | c#5&e5&a5/8 e5/16 c#5 a4/8 e4 | c5&f#5/8 d5/16 c5 a4/8 f#4 | b4&f5/8 d5/16 b4 g4/4",
        left: stride,
      },
    },
    { chords: a, parts: { right: rag, ...rhythm } },
    { chords: b, parts: { right: raise, banjo: pluck, ...rhythm } },
    { chords: a, parts: { right: rag, banjo: pluck, ...rhythm } },
    { chords: b, parts: { right: raise, banjo: pluck, ...rhythm } },
    landing("C | C", {
      right: "c5&e5&g5'/8 r c5&e5&g5'/8 r | c5&e5&g5&c6/2",
      left: comp("x.x.... | x-------"),
      tuba: bass("R.L.R.L. | R-------"),
      kit: drums({ kick: "x.x.x.x. | X.......", splash: "........ | X......." }),
    }),
  ];
}

const elRiver: Song = {
  title: "El river",
  tempo: 108,
  bar: 4,
  swing: 0.66,
  loose: true,
  band: {
    guitar: { plays: "jazzGuitar", pan: 0.25, room: 0.35 },
    sax: { plays: "tenorSax", pan: -0.1, room: 0.45 },
    organ: { plays: "organ", pan: -0.35, room: 0.3, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15, gain: 2 },
    kit: { plays: "jazzKit", room: 0.3, gain: 1 },
  },
  form: [],
};
{
  const chords = "G7 | C7 | G7 | G7 | C7 | C7 | G7 | E7 | A7 | D7 | G7 E7 | A7 D7";
  const low = bass("R-3-5-6- | r-6-5-a-");
  const pad = comp("x--.x--. | ..x--.x.", { range: ["f3", "f4"], size: 4 });
  const kit = drums({
    ride: "x.xxx.xx",
    rim: "..x...x.",
    pedal: "..x...x.",
    kick: "x.......",
    snare: "........ | .......o",
  });
  const wait =
    "r/8 d5 f5 g5 bb5/8 g5 f5 d5 | e5/4 g5/8 e5 c5/2 | r/8 d5 f5 g5 bb5/8 g5 f5 d5 | b4/8 d5 g4/4 r/2 | r/8 g4 bb4 c5 eb5/8 e5 g5 e5 | c5/8 bb4 g4/4 r/2 | b4/8 d5 f5 d5 bb4/8 b4 g4/4 | g#4/8 b4 d5 e5 r/2 | c#5/8 e5 g5 e5 a5/4 g5 | f#5/8 a5 c6 a5 f#5/4 d5 | f5/8 d5 bb4 g4 g#4 b4 d5/4 | c#5/8 g4 a4 c5 d5/4 r";
  const turn =
    "g5/4. f5/8 d5/4 bb4 | c5/8 e5 g5 bb5 a5/4 g5 | f5/8t g5 f5 d5/4 b4 g4 | r/2 d5/8 f5 g5/4 | bb5/4. g5/8 e5/4 c5 | eb5/8 e5 g5 e5 c5/2 | d5/8 f5 g5 bb5 b5/4 g5 | e5/8 d5 b4 g#4 e4/2 | a4/8 c#5 e5 g5 r e5 c#5/4 | d5/8 f#5 a5 c6 r a5 f#5/4 | g5/8 f5 d5 b4 e5 d5 b4 g#4 | a4/4 c#5 c5 a4";
  elRiver.form = [
    { chords: "G7 | C7 | G7 | D7", parts: { organ: pad, bass: low, kit } },
    { chords, parts: { guitar: wait, organ: pad, bass: low, kit } },
    { chords, parts: { sax: turn, organ: pad, bass: low, kit } },
    {
      chords,
      slowing: 1,
      parts: {
        guitar: wait,
        sax: "d4/1 | e4 | f4 | d4 | e4 | g4 | f4 | d4 | c#4 | f#4 | f4/2 g#4 | g4 f#4",
        organ: pad,
        bass: low,
        kit,
      },
    },
    landing("G13", {
      guitar: "r/8 g5 e5 b4 f4/2",
      organ: comp("x-------", { size: 5, range: ["f3", "f4"] }),
      sax: "b3/1",
      bass: bass("R-------"),
      kit: drums({ ride: "x.......", kick: "x......." }),
    }),
  ];
}

export default {
  "cara-de-poker": caraDePoker,
  "all-in": allIn,
  "el-river": elRiver,
} satisfies Record<string, Song>;
