/** Canasta: the fifties' tea-room craze. A small dance band, a bolero and a foxtrot. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const teConCanasta: Song = {
  title: "Té con canasta",
  tempo: 132,
  bar: 4,
  swing: 0.64,
  band: {
    clarinet: { plays: "clarinet", pan: 0.2, room: 0.4 },
    vibes: { plays: "vibraphone", pan: 0.35, room: 0.4, gain: -1 },
    piano: { plays: "piano", pan: -0.3, room: 0.3 },
    guitar: { plays: "jazzGuitar", pan: -0.4, room: 0.2, gain: -2 },
    bass: { plays: "doubleBass", room: 0.15, gain: 1 },
    kit: { plays: "brushes", room: 0.3 },
  },
  form: [],
};
{
  const four = comp("x.x.x.x.", { range: ["f3", "f4"], size: 3 });
  const stabs = comp("...x.... | ..x....x", { range: ["a3", "a4"], size: 4 });
  const low = bass("R-3-5-6- | R-5-3-a-");
  const kit = drums({ ride: "x...x.x.", snare: "x.x.x.x.", pedal: "..x...x.", kick: "o...o..." });
  const a = "F6 | D7 | Gm7 | C7 | Am7 | D7 | Gm7 C7 | F6 C7";
  const a2 = "F6 | D7 | Gm7 | C7 | Am7 D7 | Gm7 C7 | F6 | F6";
  const b = "Bb6 | Bbm6 | F6 | F6 | G7 | G7 | Gm7 | C7";
  const invite =
    "r/8 c5 d5 f5 a5/4 f5 | f#5/4. d5/8 c5/2 | r/8 bb4 d5 f5 a5/8 g5 f5 d5 | e5/4. c5/8 bb4/2 | r/8 c5 e5 g5 b5/8 a5 g5 e5 | f#5/4 d5/8 c5 a4/2 | bb4/8 d5 f5 d5 e5 d5 c5 bb4 | a4/4 c5 r/2";
  const invite2 =
    "r/8 c5 d5 f5 a5/4 c6 | a5/8 f#5 r d5 c5/2 | r/8 bb4 d5 f5 bb5/8 a5 g5 f5 | e5/8 g5 r e5 c5/2 | g5/8 e5 c5 a4 f#5 d5 c5 a4 | f5/8 d5 bb4 g4 e5 d5 c5 bb4 | a4/8 c5 d5 f5 r/2 | r/1";
  const tea =
    "d5/4. f5/8 g5/4 bb5 | db5/4. f5/8 g5/4 bb5 | a5/4 f5/8 c5 r/2 | r/8 a4 c5 d5 f5/4 a5 | b5/4. a5/8 g5/4 f5 | d5/8 f5 g5 b5 r/2 | bb5/4 a5/8 g5 f5 d5 bb4/4 | c5/4 e5/8 g5 bb5/4 r";
  const rhythm = { guitar: four, bass: low, kit };
  teConCanasta.form = [
    { chords: "F6 D7 | Gm7 C7 | F6 D7 | Gm7 C7", parts: { piano: stabs, ...rhythm } },
    { chords: a, parts: { clarinet: invite, ...rhythm } },
    { chords: a2, parts: { clarinet: invite2, piano: stabs, ...rhythm } },
    { chords: b, parts: { vibes: tea, piano: stabs, ...rhythm } },
    { chords: a, parts: { vibes: duet(invite, "F major"), ...rhythm } },
    {
      chords: b,
      parts: {
        clarinet: tea,
        vibes: comp("x-------", { size: 4, range: ["f4", "f5"] }),
        ...rhythm,
      },
    },
    {
      chords: a2,
      slowing: 1,
      parts: { clarinet: duet(invite2, "F major"), piano: stabs, ...rhythm },
    },
    landing("F69", {
      piano: comp("x-------", { size: 4, range: ["a3", "g5"] }),
      vibes: "r/8 c6 a5 g5 f5/2",
      clarinet: "a4/1",
      bass: bass("R-------"),
      kit: drums({ ride: "x......." }),
    }),
  ];
}

const elPozo: Song = {
  title: "El pozo es mío",
  tempo: 92,
  bar: 4,
  band: {
    violin: { plays: "violin", pan: 0.2, room: 0.5 },
    piano: { plays: "piano", pan: -0.15, room: 0.4 },
    strings: { plays: "strings", pan: 0, room: 0.6, gain: -1 },
    guitar: { plays: "guitar", pan: -0.35, room: 0.3 },
    bass: { plays: "doubleBass", room: 0.2 },
    kit: { plays: "kit", room: 0.35 },
  },
  form: [],
};
{
  // Bolero: the bongo talks all night and the maracas never hurry.
  const pluck = comp("B1231321", { range: ["g3", "g4"], size: 3, ring: true });
  const low = bass("R---5-R-");
  const pad = comp("x-------", { range: ["c4", "d5"], size: 3 });
  const kit = drums({
    maracas: "xoxoxoxo",
    bongoHigh: "x.xox.xo",
    bongoLow: "......x.",
    claves: "..x.x... | x..x..x.",
  });
  const a = "Gm | Gm | Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7";
  const a2 = "Gm | G7 | Cm7 | F7 | Bbmaj7 | Am7b5 D7 | Gm | Gm";
  const b = "Cm7 | F7 | Bbmaj7 | Bbmaj7 | Am7b5 | D7 | Gm | D7";
  const desire =
    "d5/2 bb4/4 g4 | bb4/4. a4/8 a4/2 | g4/4 c5 eb5/4. d5/8 | c5/2. a4/8 bb4 | d5/2 f5/4 d5 | d5/4. c5/8 bb4/2 | c5/4 eb5 g5/4. eb5/8 | d5/2 f#4";
  const desire2 =
    "g5/2 f5/4 d5 | f5/4. eb5/8 d5/2 | eb5/4 g5 bb5/4. g5/8 | a5/2. g5/8 f5 | f5/2 d5/4 bb4 | c5/4. eb5/8 d5/4 f#4 | g4/1 | r/1";
  const keys =
    "bb5/8 g5 eb5 c5 g5/4 eb5 | a5/8 f5 c5 a4 eb5/4 c5 | d5/8 f5 a5 f5 d6/4 a5 | bb5/2. r/4 | g5/8 eb5 c5 a4 eb5/4 c5 | f#5/8 c5 a4 f#4 c5/4 a4 | bb4/8 d5 g5 d5 bb5/4 g5 | f#5/2 a5";
  const rhythm = { guitar: pluck, bass: low, kit };
  elPozo.form = [
    { chords: "Gm | D7", parts: { guitar: pluck, bass: low } },
    { chords: a, parts: { piano: desire, ...rhythm } },
    { chords: a2, parts: { violin: desire2, strings: pad, ...rhythm } },
    { chords: b, parts: { piano: keys, strings: pad, ...rhythm } },
    {
      chords: a2,
      slowing: 2,
      parts: {
        violin: duet(desire2, "G harmonic"),
        piano: comp("..1.2.3.", { size: 3, range: ["g4", "g5"] }),
        strings: pad,
        ...rhythm,
      },
    },
    landing("Gm6", {
      guitar: comp("x-------", { size: 6, range: ["g2", "g4"], ring: true }),
      violin: "d5/1",
      strings: pad,
      bass: bass("R-------"),
    }),
  ];
}

const comodin: Song = {
  title: "Comodín",
  tempo: 118,
  bar: 4,
  swing: 0.62,
  band: {
    trumpet: { plays: "mutedTrumpet", pan: 0.2, room: 0.4 },
    sax: { plays: "tenorSax", pan: -0.2, room: 0.4, gain: -1 },
    piano: { plays: "piano", pan: -0.35, room: 0.3 },
    bass: { plays: "doubleBass", room: 0.15, gain: 1 },
    kit: { plays: "brushes", room: 0.3 },
  },
  form: [],
};
{
  const stride = comp("B.x.F.x.", { range: ["f3", "f4"], size: 4 });
  const low = bass("R---5--- | R---5-a-");
  const kit = drums({
    snare: "x.xox.xo",
    ride: "x...x..x",
    pedal: "..x...x.",
    kick: "o.......",
    tambourine: "......o.",
  });
  const a = "Bbmaj7 | G7 | C7 | F7 | Bbmaj7 | G7 | C7 F7 | Bb6";
  const b = "D7 | D7 | G7 | G7 | C7 | C7 | F7 | F7";
  const joker =
    "d5/4 r/8 f5 a5 f5 d5/4 | b4/4 r/8 d5 f5 d5 b4/4 | e5/8 r g5 e5 r c5 e5/4 | eb5/8 c5 a4 c5 f5/2 | d5/4 r/8 f5 bb5 a5 f5/4 | g5/8 f5 d5 b4 g4/4 b4 | c5/8 e5 g5 e5 eb5 c5 a4 f4 | bb4/2 r/2";
  const laugh =
    "a5/4. f#5/8 r d5 f#5/4 | a5/8 f#5 d5 c5 a4/2 | b5/4. g5/8 r f5 d5/4 | b4/8 d5 f5 g5 f5/2 | g5/4. e5/8 r c5 e5/4 | bb5/8 g5 e5 c5 bb4/2 | a4/8 c5 eb5 f5 a5/4 f5 | eb5/8 c5 a4 g4 f4/4 r";
  const line = "d4/2 f4 | f4/2 d4 | e4/2 bb3 | c4/2 a3 | d4/2 f4 | f4/2 b3 | bb3/2 a3 | bb3/2 r";
  const rhythm = { piano: stride, bass: low, kit };
  comodin.form = [
    { chords: "Bbmaj7 G7 | C7 F7 | Bbmaj7 G7 | C7 F7", parts: rhythm },
    { chords: a, parts: { trumpet: joker, ...rhythm } },
    { chords: a, parts: { trumpet: joker, sax: line, ...rhythm } },
    { chords: b, parts: { sax: laugh, ...rhythm } },
    { chords: a, parts: { sax: joker, ...rhythm } },
    {
      chords: b,
      parts: { trumpet: laugh, sax: "f#4/1 | a4 | f4 | d4 | e4 | g4 | eb4 | c4", ...rhythm },
    },
    { chords: a, slowing: 1, parts: { trumpet: duet(joker, "Bb major"), ...rhythm } },
    landing("Bb6", {
      trumpet: "d5/1",
      sax: "f4/1",
      piano: comp("x-------", { size: 5, range: ["f3", "f5"] }),
      bass: bass("R-------"),
      kit: drums({ ride: "x......." }),
    }),
  ];
}

export default {
  "te-con-canasta": teConCanasta,
  "el-pozo-es-mio": elPozo,
  comodin,
} satisfies Record<string, Song>;
