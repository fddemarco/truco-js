/** Conga: chinchón's rebel sister has a Cuban name. Son, cha-cha-chá and guajira. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const sieteEnEscalera: Song = {
  title: "Siete en escalera",
  tempo: 176,
  bar: 4,
  band: {
    trumpet: { plays: "mutedTrumpet", pan: 0.2, room: 0.4 },
    tres: { plays: "steelGuitar", pan: 0.4, room: 0.3, gain: 1 },
    piano: { plays: "piano", pan: -0.3, room: 0.3, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15, gain: 1 },
    kit: { plays: "kit", room: 0.3, gain: 2 },
  },
  form: [],
};
{
  // Son montuno: the clave in two bars, and a bass that always arrives before the chord.
  const montuno = comp("1.3x.3x. | 3.x3.x3x", { range: ["c4", "c5"], size: 3 });
  const tumbao = bass("-..5--n-");
  const kit = drums({
    claves: "x..x..x. | ..x.x...",
    congaMute: "o.x...o.",
    congaHigh: "......xx",
    maracas: "xoxoxoxo",
    cowbell: "x...x...",
  });
  const soft = drums({
    claves: "x..x..x. | ..x.x...",
    congaMute: "o.x...o.",
    congaHigh: "......xx",
    maracas: "xoxoxoxo",
  });
  const a = "C | F | G7 | F | C | F | G7 | G7";
  const b = "Am | Dm | G7 | C | F | Dm | G7 | G7";
  const pregon =
    "r/8 g4 c5 e5 r e5 d5 c5 | a4/4. c5/8 r/2 | r/8 b4 d5 f5 r f5 e5 d5 | c5/4. a4/8 r/2 | r/8 g4 c5 e5 g5/4 e5/8 c5 | a5/4 f5/8 c5 r/2 | g5/8 f5 r d5 r b4 g4/4 | r/1";
  const pregon2 =
    "e5/8 r e5 d5 r c5 r e5 | f5/4. c5/8 a4/2 | d5/8 r d5 c5 r b4 r d5 | f5/4. a5/8 f5/2 | g5/8 e5 r c5 r e5 g5/4 | a5/8 f5 r c5 r a4 c5/4 | b4/8 d5 f5 d5 g5 f5 d5 b4 | r/1";
  const coro =
    "e5/4 c5/8 a4 r c5 e5/4 | f5/4 d5/8 a4 r/2 | f5/4 d5/8 b4 r d5 f5/4 | e5/4 c5/8 g4 r/2 | a5/4 f5/8 c5 r f5 a5/4 | f5/4 d5/8 a4 r d5 f5/4 | g5/8 r f5 r d5 r b4 r | g4/2 r";
  const riff =
    "r/8 e4 g4 c5 r c5 g4 e4 | r a4 c5 f5 r f5 c5 a4 | r b4 d5 g5 r g5 d5 b4 | r a4 c5 f5 r f5 c5 a4 | r e4 g4 c5 r c5 g4 e4 | r a4 c5 f5 r f5 c5 a4 | r b4 d5 g5 r f5 d5 b4 | g4 b4 d5 f5 r/2";
  const rhythm = { piano: montuno, bass: tumbao, kit };
  sieteEnEscalera.form = [
    {
      chords: "C | F | G7 | F",
      parts: { piano: montuno, kit: drums({ claves: "x..x..x. | ..x.x..." }) },
    },
    { chords: "C | F | G7 | F", parts: { piano: montuno, bass: tumbao, kit: soft } },
    { chords: a, parts: { trumpet: pregon, piano: montuno, bass: tumbao, kit: soft } },
    { chords: a, parts: { trumpet: pregon2, ...rhythm } },
    { chords: b, parts: { trumpet: duet(coro, "C major"), ...rhythm } },
    { chords: a, parts: { tres: riff, bass: tumbao, kit: soft } },
    { chords: a, parts: { trumpet: pregon, tres: riff, ...rhythm } },
    {
      chords: b,
      parts: {
        trumpet: duet(coro, "C major"),
        tres: "a4/1 | a4 | b4 | c5 | c5 | d5 | d5 | b4",
        ...rhythm,
      },
    },
    { chords: a, parts: { trumpet: pregon2, tres: riff, ...rhythm } },
    landing("C6", {
      trumpet: "e5&c5/2 r",
      piano: comp("X---....", { size: 5, range: ["c4", "c6"] }),
      bass: bass("R---...."),
      kit: drums({ congaLow: "X.......", timbaleHigh: "X.......", crash: "o......." }),
    }),
  ];
}

const asDeOros: Song = {
  title: "As de oros",
  tempo: 118,
  bar: 4,
  band: {
    flute: { plays: "flute", pan: 0.2, room: 0.4 },
    violins: { plays: "strings", pan: -0.25, room: 0.45, gain: -3 },
    piano: { plays: "piano", pan: -0.35, room: 0.25, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "kit", room: 0.3, gain: 2 },
  },
  form: [],
};
{
  // Cha-cha-chá: güiro long-short-short, and the feet on "four and one".
  const chop = comp("..x...x. | ..x..xx.", { range: ["a3", "g4"], size: 4 });
  const low = bass("R-.5R-n.");
  const kit = drums({
    guiroLong: "x...x...",
    guiroShort: "..xx..xx",
    congaMute: "x.x.x...",
    congaHigh: "......xx",
    cowbell: "x.x.x.x.",
    kick: "x.....x.",
  });
  const a = "Dm | Dm | Gm | A7 | Gm | A7 | Dm | Dm";
  const b = "F | F | C7 | C7 | Gm | A7 | Dm | A7";
  const step =
    "a4/4 d5 f5/8 e5 d5/4 | a5'/4 a5' f5/8 e5 d5/4 | bb4/4 d5 g5/8 f5 d5/4 | c#5'/4 e5' a4/2 | d5/8 bb4 g4 bb4 d5/4 g5 | e5/8 c#5 a4 c#5 e5/4 g5 | f5/8 e5 d5 a4 d5'/4 d5' | d5/4 r/2.";
  const step2 =
    "f5/8 a5 f5 d5 a4/4 d5 | f5/8 a5 f5 d5 a4/2 | g5/8 bb5 g5 d5 bb4/4 d5 | e5/8 g5 e5 c#5 a4/2 | bb5/4. a5/8 g5/4 d5 | c#5/8 e5 g5 e5 c#5/4 a4 | d5/8 e5 f5 g5 a5'/4 f5' | d5/4 r/2.";
  const hall =
    "c5/4 a4 c5/8 d5 c5/4 | f5/4 a5 f5/2 | e5/4 c5 e5/8 f5 e5/4 | bb4/4 g4 bb4/2 | d5/4. c5/8 bb4/4 g4 | a4/8 c#5 e5 g5 e5/4 c#5 | d5/4 a4/8 d5 f5/4 a5 | e5'/4 e5' e5/2";
  const answer =
    "r/2 r/8 a4 d5 f5 | r/1 | r/2 r/8 bb4 d5 g5 | r/1 | r/2 r/8 g4 bb4 d5 | r/1 | r/2 r/8 a4 d5 f5 | r/1";
  const rhythm = { piano: chop, bass: low, kit };
  asDeOros.form = [
    {
      chords: "Dm | Gm | A7 | Dm",
      parts: {
        ...rhythm,
        violins:
          "a4&f4'/8 r a4&f4' r a4&f4' a4&f4' r/4 | g4&bb4'/8 r g4&bb4' r g4&bb4' g4&bb4' r/4 | g4&c#5'/8 r g4&c#5' r g4&c#5' g4&c#5' r/4 | f4&d5'/8 r f4&d5' r r/2",
      },
    },
    { chords: a, parts: { flute: step, ...rhythm } },
    { chords: a, parts: { flute: step2, violins: answer, ...rhythm } },
    { chords: b, parts: { violins: duet(hall, "F major"), ...rhythm } },
    {
      chords: a,
      parts: {
        flute: step,
        violins: comp("x-------", { size: 2, range: ["d4", "a4"] }),
        ...rhythm,
      },
    },
    {
      chords: b,
      parts: {
        flute: hall,
        violins: comp("x-------", { size: 3, range: ["c4", "c5"] }),
        ...rhythm,
      },
    },
    { chords: a, parts: { flute: duet(step2, "D harmonic"), violins: answer, ...rhythm } },
    landing("Dm6", {
      flute: "a5/8 a5 a5/2.",
      violins: "f5&d5/8 f5&d5 f5&d5/2.",
      piano: comp("xxX-----", { size: 4, range: ["a3", "a4"] }),
      bass: bass("RRR-----"),
      kit: drums({ congaHigh: "xxX.....", guiroLong: "..x....." }),
    }),
  ];
}

const cortoEnLaGuajira: Song = {
  title: "Corto en la guajira",
  tempo: 104,
  bar: 4,
  band: {
    tres: { plays: "steelGuitar", pan: 0.3, room: 0.35, gain: 0.5 },
    flute: { plays: "clarinet", pan: 0.1, room: 0.4 },
    guitar: { plays: "guitar", pan: -0.35, room: 0.3 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "kit", room: 0.3 },
  },
  form: [],
};
{
  const strum = comp("x..xu.xu", { range: ["g3", "g4"], size: 4 });
  const low = bass("R-.55-n.");
  const kit = drums({
    claves: "..x.x... | x..x..x.",
    bongoHigh: "x.oox.oo",
    bongoLow: "......x.",
    maracas: "xoxoxoxo",
  });
  const a = "G C | D7 | G C | D7 | G C | D7 | G C | D7";
  const b = "Em | Am | D7 | G | Em | Am | D7 | D7";
  const field =
    "b4/8 d5 b4 g4 c5/4 e5 | d5/8 c5 a4 f#4 a4/2 | b4/8 d5 g5 d5 e5/4 c5 | a4/8 c5 d5 c5 a4/2 | g5/8 f#5 g5 d5 e5/4 c5 | f#5/8 e5 d5 c5 a4/2 | g4/8 b4 d5 b4 e5 d5 c5 b4 | a4/4 f#4 d4/2";
  const field2 =
    "d5/4. b4/8 e5/4. c5/8 | a4/8 b4 c5 d5 f#5/2 | g5/4. d5/8 e5 g5 e5 c5 | d5/4 a4 f#4/2 | b4/16 c5 d5/8 g5/4 e5/16 f#5 g5/8 e5/4 | d5/8 a4 c5 a4 f#4/2 | b4/4 d5 c5/8 e5 g5 e5 | d5/2. r/4";
  const evening =
    "g5/4. f#5/8 e5/4 b4 | c5/4. b4/8 a4/4 e5 | f#5/4. e5/8 d5/4 a4 | b4/2 d5 | e5/4 g5 b5/4. g5/8 | e5/4 c5 a4/2 | d5/4 f#5 a5 f#5 | d5/2. r/4";
  const rhythm = { guitar: strum, bass: low, kit };
  cortoEnLaGuajira.form = [
    { chords: "G C | D7 | G C | D7", parts: { guitar: strum, bass: low } },
    { chords: a, parts: { tres: field, ...rhythm } },
    { chords: a, parts: { flute: field2, ...rhythm } },
    {
      chords: b,
      parts: {
        flute: evening,
        tres: comp("..1.2.3.", { range: ["b3", "d5"], size: 3 }),
        ...rhythm,
      },
    },
    {
      chords: a,
      slowing: 1,
      parts: {
        tres: duet(field, "G major"),
        flute: "d4/2 e4 | f#4/1 | g4/2 e4 | d4/1 | b4/2 c5 | a4/1 | g4/2 g4 | f#4/1",
        ...rhythm,
      },
    },
    landing("G", {
      tres: comp("x-------", { size: 5, range: ["g3", "b5"] }),
      guitar: comp("x-------", { size: 5, ring: true, range: ["g2", "g4"] }),
      flute: "d5/1",
      bass: bass("R-------"),
    }),
  ];
}

export default {
  "siete-en-escalera": sieteEnEscalera,
  "as-de-oros": asDeOros,
  "corto-en-la-guajira": cortoEnLaGuajira,
} satisfies Record<string, Song>;
