/** Damas: the stone boards of a square in Buenos Aires, and two people who say nothing. A tango, a vals criollo and a zamba. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const regalasUna: Song = {
  title: "Regalás una",
  tempo: 120,
  bar: 4,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.35 },
    violin: { plays: "violin", pan: -0.25, room: 0.45 },
    piano: { plays: "piano", pan: -0.3, room: 0.3, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15, gain: 1 },
  },
  form: [],
};
{
  // Tango in four, marcato: nobody plays the drums because everybody does.
  const four = comp("X.x.x.x.", { range: ["c3", "g4"], size: 5 });
  const low = bass("R.5.R.5. | R.5.R.a.");
  const a = "Cm | Cm | Fm | Fm | G7 | G7 | Cm | G7";
  const a2 = "Cm | C7 | Fm | Fm | Dm7b5 | G7 | Cm | Cm";
  const b = "Eb | Bb7 | Bb7 | Eb | Ab | Eb | D7 | G7";
  const gift =
    "g4'/8 c5' eb5' g5' f#5/16 g5 f#5 g5 eb5/4 | d5/8. c5/16 b4/8 c5 g4/2 | ab4'/8 c5' f5' ab5' g5/16 ab5 g5 ab5 f5/4 | eb5/8. d5/16 c5/8 d5 c5/2 | b4'/8 d5' f5' ab5' g5/8. f5/16 d5/4 | f5/8. eb5/16 d5/8 b4 g4/2 | c5'/8 eb5' g5' c6' b5/16 c6 b5 c6 g5/4 | f5/8 d5 b4 ab4 g4/4 r";
  const three =
    "g4'/8 c5' eb5' g5' f#5/16 g5 f#5 g5 eb5/4 | bb5/8. g5/16 e5/8 g5 bb4/2 | ab4'/8 c5' f5' ab5' g5/16 ab5 g5 ab5 f5/4 | c6/8. bb5/16 ab5/8 g5 f5/2 | f5'/8 ab5' c6' ab5' f5/4 d5 | g5/8. f5/16 d5/8 b4 g4/4 b4 | c5/8 eb5 g5 eb5 c5'/4 g4' | c5/2 r";
  const bench =
    "g5/2. f5/8 eb5 | d5/4. eb5/8 f5/2 | ab5/2. g5/8 f5 | eb5/4. f5/8 g5/2 | c6/2 bb5/4 ab5 | g5/4. f5/8 eb5/4 bb4 | a4/4 c5 f#5 a5 | g5/2 f5/4 d5";
  const under = "bb4/1 | ab4 | f4 | g4 | ab4 | g4 | f#4 | f4";
  const rhythm = { piano: four, bass: low };
  regalasUna.form = [
    { chords: "Cm | G7 | Cm | G7", parts: rhythm },
    { chords: a, parts: { bandoneon: gift, ...rhythm } },
    { chords: a2, parts: { bandoneon: duet(three, "C harmonic"), ...rhythm } },
    { chords: b, parts: { violin: bench, bandoneon: under, ...rhythm } },
    { chords: a, parts: { violin: gift, ...rhythm } },
    {
      chords: a2,
      slowing: 1,
      parts: {
        bandoneon: duet(three, "C harmonic"),
        violin: "g4/1 | bb4 | ab4 | c5 | ab4 | b4 | g4 | eb4",
        ...rhythm,
      },
    },
    // "Chan, chan."
    landing("G7 Cm", {
      bandoneon: "b4&d5&g5'/4 r c5&eb5&g5/2",
      violin: "f5'/4 r eb5/2",
      piano: comp("X...X---", { range: ["c3", "g4"], size: 5 }),
      bass: bass("R...R---"),
    }),
  ];
}

const bancoDePlaza: Song = {
  title: "Banco de plaza",
  tempo: 168,
  bar: 3,
  band: {
    guitar: { plays: "guitar", pan: 0.2, room: 0.35 },
    violin: { plays: "violin", pan: -0.15, room: 0.5, gain: -1 },
    second: { plays: "steelGuitar", pan: -0.4, room: 0.25 },
    bass: { plays: "doubleBass", room: 0.15 },
  },
  form: [],
};
{
  // Vals criollo: two guitars in thirds, a third one keeping the time.
  const waltz = comp("B.x.x. | F.x.x.", { range: ["a3", "a4"], size: 3 });
  const low = bass("R----- | R---a-");
  const a = "D | F#7 | Bm | Bm | E7 | E7 | A7 | A7 | D | D7 | G | Gm | D | A7 | D | D";
  const b = "Bm | Bm | F#7 | F#7 | F#7 | F#7 | Bm | B7 | Em | Em | Bm | Bm | E7 | E7 | A7 | A7";
  const shade =
    "f#5/4. e5/8 d5/4 | c#5/2 a#4/4 | b4/8 d5 f#5 b5 a5 g5 | f#5/2. | g#5/4. f#5/8 e5/4 | d5/2 b4/4 | c#5/8 e5 a5 g5 f#5 e5 | g5/2. | f#5/4. e5/8 d5/4 | c5/2 a4/4 | b4/8 d5 g5 b5 a5 g5 | bb5/2 g5/4 | a5/4. f#5/8 d5/4 | e5/8 g5 f#5 e5 c#5 e5 | d5/4 f#5 a5 | d5/4 r/2";
  const pigeons =
    "d5/2 f#5/4 | b5/2. | a#5/2 f#5/4 | e5/2. | c#5/4 e5 f#5 | a#5/4. g5/8 f#5/4 | d5/2. | d#5/2 f#5/4 | g5/2 b5/4 | e5/2. | d5/2 f#5/4 | b4/2. | g#4/4 b4 e5 | g#5/2 d5/4 | c#5/4 e5 g5 | a5/2.";
  const rhythm = { second: waltz, bass: low };
  bancoDePlaza.form = [
    { chords: "D | A7 | D | A7", parts: { second: waltz } },
    { chords: a, parts: { guitar: duet(shade, "D major"), ...rhythm } },
    { chords: b, parts: { violin: pigeons, ...rhythm } },
    {
      chords: a,
      parts: { violin: shade, guitar: comp("..1231", { range: ["a3", "a4"] }), ...rhythm },
    },
    { chords: b, parts: { guitar: pigeons, ...rhythm } },
    { chords: a, slowing: 2, parts: { guitar: duet(shade, "D major"), ...rhythm } },
    landing("D", {
      guitar: "a5/8 f#5 d5 a4 d5/4",
      violin: "f#4/2.",
      second: comp("x-----", { size: 5, range: ["d3", "a4"], ring: true }),
      bass: bass("R-----"),
    }),
  ];
}

const damaCoronada: Song = {
  title: "Dama coronada",
  tempo: 92,
  bar: 3,
  band: {
    guitar: { plays: "guitar", pan: 0.15, room: 0.4 },
    flute: { plays: "flute", pan: -0.2, room: 0.55 },
    strum: { plays: "steelGuitar", pan: -0.35, room: 0.3, gain: -1 },
    bass: { plays: "doubleBass", room: 0.2 },
    bombo: { plays: "roomKit", room: 0.45, gain: 1 },
  },
  form: [],
};
{
  // Zamba: the handkerchief dance, slow, with the bombo leaning on the end of the bar.
  const strum = comp("B.x.ux", { range: ["a3", "a4"], size: 3 });
  const low = bass("R---5- | R---a-");
  const bombo = drums({ tomLow: "X..x.x", rim: ".xx.x.", shaker: "o.o.o." });
  const a = "Am | Dm | G7 | C | F | Dm | E7 | Am";
  const b = "A7 | Dm | G7 | C | F | Dm | E7 | Am";
  const crown =
    "r/8 e4 a4 c5 b4 a4 | f5/4. e5/8 d5/4 | r/8 d5 b4 g4 b4 d5 | e5/2. | r/8 a4 c5 f5 e5 c5 | d5/4. a4/8 f4/4 | e4/8 g#4 b4 d5 c5 b4 | a4/2.";
  const scarf =
    "r/8 a5 g5 e5 c#5 e5 | f5/4. e5/8 d5/4 | r/8 g5 f5 d5 b4 d5 | e5/4. d5/8 c5/4 | r/8 a5 g5 f5 e5 c5 | f5/4. d5/8 a4/4 | b4/8 d5 g#5 f5 e5 d5 | c5/2.";
  const rhythm = { strum, bass: low, bombo };
  damaCoronada.form = [
    { chords: "Am | Dm | E7 | Am", parts: { strum, bombo } },
    { chords: a, parts: { guitar: crown, ...rhythm } },
    { chords: b, parts: { flute: scarf, ...rhythm } },
    {
      chords: a,
      parts: {
        flute: crown,
        guitar:
          "r/2. | a4/8 d5 f5 a5 f5 d5 | r/2. | c5/8 e5 g5 c6 g5 e5 | r/2. | f4/8 a4 d5 f5 d5 a4 | r/2. | e4/8 a4 c5 e5 c5 a4",
        ...rhythm,
      },
    },
    { chords: b, parts: { guitar: duet(scarf, "A harmonic"), ...rhythm } },
    {
      chords: a,
      slowing: 2,
      parts: {
        guitar: duet(crown, "A harmonic"),
        flute: "e5/2. | f5 | d5 | c5 | a4 | a4 | b4 | c5",
        ...rhythm,
      },
    },
    landing("Am", {
      guitar: "a4/8 c5 e5 a5/4.",
      flute: "e5/2.",
      strum: comp("x-----", { size: 5, range: ["a2", "a4"], ring: true }),
      bass: bass("R-----"),
      bombo: drums({ tomLow: "X....." }),
    }),
  ];
}

export default {
  "regalas-una": regalasUna,
  "banco-de-plaza": bancoDePlaza,
  "dama-coronada": damaCoronada,
} satisfies Record<string, Song>;
