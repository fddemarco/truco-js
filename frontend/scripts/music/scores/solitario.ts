/** Solitario: one person, a lamp and a deck. A piano, a guitar, and nobody in a hurry. */
import { bass, comp, landing, type Song } from "../score.ts";

const nadieTeApura: Song = {
  title: "Nadie te apura",
  tempo: 88,
  bar: 3,
  loose: true,
  band: {
    melody: { plays: "softPiano", pan: 0.1, room: 0.6 },
    hands: { plays: "softPiano", pan: -0.1, room: 0.6, gain: 1 },
  },
  form: [],
};
{
  // A bass note, a chord, and a melody that waits for both.
  const left = comp("B-x---", { range: ["a3", "a4"], size: 4, ring: true });
  const a = "Dmaj7 | Gmaj7 | D6 | Gmaj7 | Bm7 | Em7 | A7sus4 | A7";
  const a2 = "Dmaj7 | Gmaj7 | D6 | Gmaj7 | F#m7 | Bm7 | Em7 A7 | D6";
  const b = "Gm6 | Dmaj7 | Gm6 | Dmaj7 | Bbmaj7 | Am7 | Em7b5 | A7";
  const wait =
    "r/4 f#5 a5 | g5/4 f#5 c#5 | b4/4 c#5 d5 | a4/2. | r/4 d5 f#5 | e5/4 b4 g4 | a4/2 d5/4 | c#5/2.";
  const wait2 =
    "r/4 f#5 a5 | b5/4 a5 f#5 | c#5/4 d5 f#5 | e5/2. | r/4 a4 c#5 | d5/4 f#5 a5 | g5/4 e5 c#5 | d5/2.";
  const dusk =
    "bb4/2 d5/4 | c#5/4 a4 f#4 | g4/2 bb4/4 | a4/2. | d5/2 f5/4 | e5/4 c5 g4 | bb4/4 d5 g5 | e5/2 c#5/4";
  nadieTeApura.form = [
    { chords: "Dmaj7 | Gmaj7", parts: { hands: left } },
    { chords: a, parts: { melody: wait, hands: left } },
    { chords: a2, parts: { melody: wait2, hands: left } },
    { chords: b, level: 0.9, parts: { melody: dusk, hands: left } },
    { chords: a, parts: { melody: wait, hands: left } },
    { chords: a2, slowing: 3, level: 0.92, parts: { melody: wait2, hands: left } },
    landing("Dmaj9", {
      hands: comp("x-----", { size: 5, range: ["d3", "f#4"], ring: true }),
      melody: "r/4 a5/2",
    }),
  ];
}

const sieteColumnas: Song = {
  title: "Siete columnas",
  tempo: 84,
  bar: 4,
  band: {
    melody: { plays: "guitar", pan: 0.15, room: 0.45 },
    fingers: { plays: "guitar", pan: -0.2, room: 0.4, gain: 1 },
    bass: { plays: "doubleBass", room: 0.25, gain: -2 },
  },
  form: [],
};
{
  const pick = comp("B132F132", { range: ["c4", "a4"], size: 3, ring: true });
  const low = bass("R---5---");
  const a = "C | G/B | Am | Em | F | C/E | Dm7 | G7";
  const a2 = "C | G/B | Am | Em | F | G7 | C | C";
  const b = "Am | Em | F | C | Dm7 | Am | D7 | G7";
  const deal =
    "e5/4. d5/8 c5/4 g4 | d5/4. c5/8 b4/2 | c5/4 e5 a5/4. g5/8 | g5/4. e5/8 b4/2 | a4/4 c5 f5/4. e5/8 | e5/4. d5/8 c5/4 g4 | f4/8 a4 c5 d5 f5/4 e5 | d5/1";
  const deal2 =
    "g5/4. f5/8 e5/4 c5 | d5/4 g5 b4/2 | c5/8 b4 c5 e5 a5/4 e5 | g5/2 e5/4 b4 | a4/8 c5 f5 a5 g5/4 f5 | d5/8 e5 f5 d5 b4/4 g4 | c5/1 | r/1";
  const turnOver =
    "c5/8 b4 a4 e4 c5/4 e5 | b4/4. g4/8 e4/2 | a4/8 c5 f5 e5 c5/4 a4 | g4/2 e5 | f5/4. e5/8 d5/4 a4 | c5/4. b4/8 a4/2 | f#4/8 a4 c5 d5 f#5/4 a5 | g5/2 f5/4 d5";
  sieteColumnas.form = [
    { chords: "C | G/B | Am | G7", parts: { fingers: pick } },
    { chords: a, parts: { melody: deal, fingers: pick } },
    { chords: a2, parts: { melody: deal2, fingers: pick, bass: low } },
    { chords: b, parts: { melody: turnOver, fingers: pick, bass: low } },
    { chords: a2, slowing: 2, parts: { melody: deal2, fingers: pick, bass: low } },
    landing("Cadd9", {
      fingers: comp("x-------", { size: 6, range: ["c3", "g4"], ring: true }),
      melody: "e5/1",
      bass: bass("R-------"),
    }),
  ];
}

const tardeDeLluvia: Song = {
  title: "Tarde de lluvia",
  tempo: 76,
  bar: 4,
  loose: true,
  band: {
    cello: { plays: "cello", pan: 0.15, room: 0.6 },
    melody: { plays: "softPiano", pan: 0.1, room: 0.55 },
    rain: { plays: "softPiano", pan: -0.15, room: 0.55, gain: 1.5 },
    strings: { plays: "strings", pan: 0, room: 0.7, gain: -4 },
  },
  form: [],
};
{
  const drops = comp("B234 3432 1234 3432", { range: ["e3", "a4"], size: 4, ring: true });
  const pad = comp("x-------", { range: ["c4", "c5"], size: 3 });
  const a = "Am7 | Fmaj7 | Cmaj7 | G6 | Am7 | F6 | Dm7 | E7";
  const b = "Fmaj7 | G6 | Em7 | Am7 | Dm7 | G7 | Cmaj7 | E7";
  const window =
    "e4/2. c4/8 d4 | e4/4. c4/8 a3/2 | g4/2. e4/8 d4 | d4/4. b3/8 g3/2 | c4/2 e4/4 a4 | a4/4. g4/8 e4/4 c4 | d4/4 f4 a4/4. f4/8 | e4/2 g#3";
  const lamp =
    "a5/4. g5/8 e5/4 c5 | b4/4 d5 g5/2 | g5/4. e5/8 d5/4 b4 | c5/2 e5 | f5/4. e5/8 d5/4 a4 | b4/4 d5 f5/2 | e5/4. d5/8 b4/4 g4 | g#4/2 b4";
  tardeDeLluvia.form = [
    { chords: "Am7 | Fmaj7", parts: { rain: drops } },
    { chords: a, parts: { cello: window, rain: drops } },
    { chords: b, parts: { melody: lamp, rain: drops, strings: pad } },
    { chords: a, slowing: 2, parts: { cello: window, rain: drops, strings: pad } },
    landing("Am9", {
      rain: comp("x-------", { size: 5, range: ["a2", "e4"], ring: true }),
      cello: "a3/1",
      melody: "r/8 e5 b5/2.",
    }),
  ];
}

export default {
  "nadie-te-apura": nadieTeApura,
  "siete-columnas": sieteColumnas,
  "tarde-de-lluvia": tardeDeLluvia,
} satisfies Record<string, Song>;
