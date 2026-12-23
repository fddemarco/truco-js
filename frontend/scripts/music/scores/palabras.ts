/** Letrero: letters, a notebook and a long coffee. Bossa, a jazz waltz and something quieter. */
import { bass, comp, drums, landing, type Song } from "../score.ts";

const sieteLetras: Song = {
  title: "Siete letras",
  tempo: 128,
  bar: 4,
  loose: true,
  band: {
    flute: { plays: "flute", pan: 0.2, room: 0.45 },
    keys: { plays: "electricPiano", pan: 0.3, room: 0.35, gain: -1 },
    guitar: { plays: "guitar", pan: -0.3, room: 0.25, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "kit", room: 0.25 },
  },
  form: [],
};
{
  const bossa = comp("x..x..x. | .x..x.x.", { range: ["e3", "g4"], size: 4 });
  const low = bass("R--55--R");
  const kit = drums({ rim: "x..x..x. | ..x..x..", hat: "xoxoxoxo", kick: "x..xx..x" });
  const a = "Cmaj7 | Cmaj7 | D7 | D7 | Dm7 | G7 | Em7 A7 | Dm7 G7";
  const a2 = "Cmaj7 | Cmaj7 | D7 | D7 | Dm7 | G7 | Cmaj7 | Cmaj7";
  const b = "Fmaj7 | Fm6 | Em7 | A7 | Dm7 | Dm7 | G7sus4 | G7";
  const spell =
    "e5/4. g5/8 r d5 e5/4 | b4/4. c5/8 r/2 | f#5/4. a5/8 r e5 f#5/4 | c5/4. d5/8 r/2 | f5/4. a5/8 r e5 f5/4 | d5/4. b4/8 r a4 b4/4 | d5/8 b4 g4/4 c#5/8 e5 g5/4 | f5/8 d5 a4/4 b4/2";
  const spell2 =
    "e5/4. g5/8 r b5 g5/4 | e5/4. d5/8 r/2 | a5/4. f#5/8 r d5 e5/4 | f#5/4. c5/8 r/2 | a5/8 g5 f5 d5 r a4 c5/4 | b4/8 d5 f5 a5 r g5 f5/4 | e5/2. d5/8 c5 | b4/2 r";
  const think =
    "a5/2 g5/4 e5 | ab5/2 f5/4 d5 | g5/4. f#5/8 g5/4 b5 | a5/8 g5 e5 c#5 bb4/2 | f5/4. e5/8 f5/4 a5 | c5/2 a4/4 c5 | d5/4. c5/8 d5/4 f5 | b4/2. r/4";
  const keysFill = comp("x---.... | ....x-x.", { range: ["b3", "c5"], size: 4 });
  const rhythm = { guitar: bossa, bass: low, kit };
  sieteLetras.form = [
    {
      chords: "Cmaj7 | Dm7 G7 | Cmaj7 | Dm7 G7",
      parts: { guitar: bossa, kit: drums({ hat: "xoxoxoxo", rim: "x..x..x. | ..x..x.." }) },
    },
    { chords: a, parts: { flute: spell, ...rhythm } },
    { chords: a2, parts: { flute: spell2, keys: keysFill, ...rhythm } },
    { chords: b, parts: { keys: think, ...rhythm } },
    { chords: a, parts: { keys: spell, ...rhythm } },
    { chords: b, parts: { flute: think, keys: keysFill, ...rhythm } },
    { chords: a2, slowing: 1, parts: { flute: spell2, keys: keysFill, ...rhythm } },
    landing("Cmaj9", {
      guitar: comp("x-------", { size: 5, ring: true }),
      keys: "r/8 b4 d5 e5 g5/2",
      flute: "e5/1",
      bass: bass("R-------"),
    }),
  ];
}

const palabraTriple: Song = {
  title: "Palabra triple",
  tempo: 146,
  bar: 3,
  swing: 0.62,
  loose: true,
  band: {
    vibes: { plays: "vibraphone", pan: 0.25, room: 0.4 },
    clarinet: { plays: "clarinet", pan: 0.05, room: 0.45 },
    piano: { plays: "piano", pan: -0.3, room: 0.35 },
    bass: { plays: "doubleBass", room: 0.15, gain: 1 },
    kit: { plays: "brushes", room: 0.3 },
  },
  form: [],
};
{
  const push = comp("x..x.. | ...x.x", { range: ["a3", "a4"], size: 4 });
  const low = bass("R---5- | R-5-a-");
  const kit = drums({ ride: "x.xxx.", snare: "x.x.x.", pedal: "..x...", kick: "o....." });
  const a = "Fmaj7 | Gm7 | Am7 | Gm7 | Fmaj7 | Dm7 | Gm7 | C7";
  const a2 = "Fmaj7 | Gm7 | Am7 | D7 | Gm7 | C7 | F6 | F6";
  const b = "Bbmaj7 | Bbm6 | Am7 | D7 | Gm7 | C7 | Am7 D7 | Gm7 C7";
  const triple =
    "c5/4 e5 g5 | f5/4. d5/8 bb4/4 | e5/4 g5 b5 | a5/2 f5/4 | a5/8 g5 e5 c5 e5/4 | f5/4. d5/8 a4/4 | bb4/4 d5 f5 | e5/2.";
  const triple2 =
    "c5/4 e5 g5 | bb5/4. a5/8 f5/4 | g5/8 e5 c5 a4 c5/4 | f#5/2 d5/4 | f5/8 d5 bb4 g4 bb4/4 | e5/4 d5 bb4 | a4/2. | r/2.";
  const cross =
    "d5/4. f5/8 a5/4 | db5/4. f5/8 g5/4 | e5/4. g5/8 b5/4 | c6/4 a5 f#5 | bb5/4 a5/8 g5 f5 d5 | e5/4 g5 bb5 | a5/4. g5/8 f#5/4 | f5/4. e5/8 d5/4";
  const rhythm = { piano: push, bass: low, kit };
  palabraTriple.form = [
    { chords: "Fmaj7 | Gm7 | Am7 | C7", parts: rhythm },
    { chords: a, parts: { vibes: triple, ...rhythm } },
    { chords: a2, parts: { vibes: triple2, ...rhythm } },
    { chords: b, parts: { clarinet: cross, ...rhythm } },
    {
      chords: a,
      parts: {
        clarinet: triple,
        vibes: comp("x-----", { size: 3, range: ["a4", "a5"] }),
        ...rhythm,
      },
    },
    {
      chords: a2,
      parts: {
        clarinet: triple2,
        vibes: comp("..x.x.", { size: 3, range: ["a4", "a5"] }),
        ...rhythm,
      },
    },
    { chords: b, parts: { vibes: cross, ...rhythm } },
    {
      chords: a2,
      slowing: 2,
      parts: { vibes: triple2, clarinet: "a4/2. | d4 | c4 | c4 | bb3 | bb3 | a3 | a3", ...rhythm },
    },
    landing("Fmaj9", {
      vibes: "a4&c5&e5&g5/2.",
      piano: comp("x-----", { size: 4 }),
      bass: bass("R-----"),
      kit: drums({ ride: "x....." }),
    }),
  ];
}

const esoExiste: Song = {
  title: "¿Eso existe?",
  tempo: 82,
  bar: 4,
  swing: 0.58,
  swingOf: 0.5,
  loose: true,
  band: {
    keys: { plays: "electricPiano", pan: -0.2, room: 0.4, gain: 2 },
    clarinet: { plays: "clarinet", pan: 0.15, room: 0.5 },
    guitar: { plays: "jazzGuitar", pan: 0.3, room: 0.4 },
    bass: { plays: "fretless", room: 0.1, gain: 1 },
    kit: { plays: "roomKit", room: 0.25, gain: 1 },
  },
  form: [],
};
{
  // The unhurried beat of someone looking a word up.
  const pad = comp("x-----x-----x--- | x-----x---------", { range: ["c4", "d5"], size: 4 });
  const low = bass("R-----R-..5-a-..");
  const kit = drums({ kick: "x.....x...x.....", rim: "....x.......x...", hat: "x.xox.xox.xox.xo" });
  const a = "Am9 | Fmaj7 | Dm7 | E7 | Am9 | Fmaj7 | Dm7 | E7";
  const b = "Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Bm7b5 | E7b9";
  const doubt =
    "r/8 e5/16 g5 b5/8 a5 r/16 g5 e5/8 c5 d5 | e5/4. c5/8 a4/2 | r/8 f4/16 a4 c5/8 e5 r/16 d5 c5/8 a4 f4 | g#4/4. b4/8 d5/4 f5 | r/8 e5/16 g5 b5/8 c6 r/16 b5 g5/8 e5 g5 | a5/4. e5/8 c5/2 | r/8 d5/16 f5 a5/8 g5 r/16 f5 d5/8 c5 a4 | b4/4. g#4/8 e4/2";
  const lookUp =
    "a4/4 c5/8 e5 g5/4. e5/8 | d5/8 b4 g4/4 r/2 | f4/4 a4/8 c5 e5/4. c5/8 | b4/8 g4 e4/4 r/2 | c5/4 e5/8 g5 b5/4. a5/8 | g5/8 e5 d5/4 b4/2 | a4/8 b4 d5 f5 a5/4 f5 | g#5/8 f5 d5 b4 g#4/4 r";
  const rhythm = { keys: pad, bass: low, kit };
  esoExiste.form = [
    {
      chords: "Am9 | Fmaj7 | Dm9 | E7b9",
      parts: { keys: pad, kit: drums({ hat: "x.xox.xox.xox.xo" }) },
    },
    { chords: a, parts: { guitar: doubt, ...rhythm } },
    { chords: b, parts: { clarinet: lookUp, ...rhythm } },
    {
      chords: a,
      slowing: 1,
      parts: { guitar: doubt, clarinet: "e4/1 | c4 | f4 | d4 | g4 | c4 | f4 | d4", ...rhythm },
    },
    landing("Am9", {
      keys: comp("x-------", { size: 5, range: ["c4", "b5"] }),
      guitar: "r/8 e5 g5 b5 e6/2",
      bass: bass("R-------"),
      kit: drums({ kick: "x......." }),
    }),
  ];
}

export default {
  "siete-letras": sieteLetras,
  "palabra-triple": palabraTriple,
  "eso-existe": esoExiste,
} satisfies Record<string, Song>;
