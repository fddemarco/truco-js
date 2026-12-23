/** Truco: a club at night. Milongas and a chacarera, for guitar, bandoneón and violin. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const valeCuatro: Song = {
  title: "Vale cuatro",
  tempo: 112,
  bar: 4,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.35 },
    violin: { plays: "violin", pan: 0.35, room: 0.45 },
    guitar: { plays: "guitar", pan: -0.3, room: 0.25 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "brushes", room: 0.3 },
  },
  form: [],
};
{
  // The milonga's 3+3+2, on the guitar's low strings, with the chord between.
  const milonga = comp("B.xF.xBx", { range: ["g3", "e4"], size: 3, ring: true });
  const low = bass("R--5--R-");
  const brush = drums({ rim: "...x..x.", shaker: "o.oxo.ox", kick: "x..o..x." });
  const a = "Am | Am | E7 | E7 | E7 | E7 | Am | Am";
  const a2 = "Am | A7 | Dm | Dm | Am | E7 | Am | Am";
  const b = "Dm | G7 | C | F | Bm7b5 | E7 | Am | A7";
  const b2 = "Dm | G7 | C | F | Bm7b5 | E7 | Am | Am";
  const tuneA =
    "r/8 e4 a4 b4 c5/4. b4/8 | a4/4. e4/8 e4/2 | r/8 e4 g#4 b4 d5/4. c5/8 | b4/2. r/4 | r/8 b4 d5 e5 f5/4. e5/8 | d5/4 c5/8 b4 g#4/4 b4 | c5/8 b4 a4/4 e4/8 a4 c5 b4 | a4/2. r/4";
  const tuneA2 =
    "r/8 e4 a4 c5 e5/4. d5/8 | c#5/4. a4/8 g4/2 | r/8 f4 a4 d5 f5/4. e5/8 | d5/4. a4/8 a4/2 | r/8 c5 e5 a5 g5/4 e5 | f5/8 e5 d5 b4 g#4/4 b4 | a4/8 e4 a4 b4 c5 b4 a4 g#4 | a4/2. r/4";
  const tuneB =
    "f5/4. e5/8 d5/4 a4 | f5/8 e5 d5 b4 g4/2 | e5/4. d5/8 c5/4 g4 | a4/8 c5 f5 e5 c5/2 | d5/4. c5/8 b4/4 a4 | g#4/8 b4 e5 d5 b4/4 g#4 | a4/8 c5 e5 a5 g5/4 e5 | c#5/2 a4/4 r";
  const tuneB2 =
    "a5/4. g5/8 f5/4 d5 | b4/8 d5 f5 a5 g5/2 | g5/4. f5/8 e5/4 c5 | f5/8 e5 c5 a4 f4/2 | d5/8 f5 a5 f5 d5/4 b4 | e5/8 d5 b4 g#4 e4/4 g#4 | a4/8 b4 c5 b4 a4/4 e4 | a4/2. r/4";
  valeCuatro.form = [
    { chords: "Am | Am | E7 | Am", parts: { guitar: milonga, bass: low } },
    { chords: a, parts: { bandoneon: tuneA, guitar: milonga, bass: low, kit: brush } },
    { chords: a2, parts: { bandoneon: tuneA2, guitar: milonga, bass: low, kit: brush } },
    { chords: b, parts: { violin: tuneB, guitar: milonga, bass: low, kit: brush } },
    {
      chords: b2,
      parts: {
        violin: tuneB2,
        bandoneon: comp("x--x--x-", { range: ["a3", "e4"], size: 3 }),
        guitar: milonga,
        bass: low,
        kit: brush,
      },
    },
    {
      chords: a2,
      slowing: 2,
      parts: {
        bandoneon: duet(tuneA2, "A harmonic"),
        violin: "r/1 | r | a4/1 | f4 | e4 | d4 | c4 | c4",
        guitar: milonga,
        bass: low,
        kit: brush,
      },
    },
    {
      chords: "Am",
      parts: {
        guitar: comp("x-------", { size: 5, range: ["a2", "a4"], ring: true }),
        bass: bass("R-------"),
        bandoneon: "a3&e4/1",
      },
    },
  ];
}

const quieroRetruco: Song = {
  title: "Quiero retruco",
  tempo: 168,
  bar: 3,
  band: {
    violin: { plays: "violin", pan: 0.3, room: 0.45 },
    bandoneon: { plays: "bandoneon", pan: -0.1, room: 0.35, gain: -1 },
    guitar: { plays: "guitar", pan: -0.35, room: 0.25, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15 },
    bombo: { plays: "roomKit", room: 0.35, gain: 1 },
  },
  form: [],
};
{
  // Chacarera: the guitar in 6/8 against the bombo's 3/4, which leaves the first beat empty.
  const strum = comp("B.xX.u", { range: ["e3", "e4"], size: 4 });
  const low = bass("R--.5-");
  const bombo = drums({ tomLow: "..X.X.", rim: "xx.x.x", shaker: "o.oo.o" });
  const verse = "Em | Am | B7 | Em | G | D7 | B7 | Em";
  const turn = "Am | D7 | G | C | Am | B7 | Em | E7";
  const home = "Am | D7 | G | C | Am | B7 | Em | Em";
  const say =
    "e4/8 g4 b4 e5/4 d5/8 | c5/8 b4 a4 c5/4. | b4/8 a4 f#4 d#4/4 f#4/8 | g4/4. e4/4. | b4/8 d5 g5 f#5/4 d5/8 | c5/8 d5 c5 a4/4. | f#4/8 g4 a4 b4/4 d#5/8 | e5/2.";
  const answer =
    "e5/8 g5 e5 b4/4 g4/8 | a4/8 c5 e5 a5/4. | f#5/8 e5 d#5 b4/4 a4/8 | g4/8 a4 b4 e4/4. | d5/8 e5 d5 b4/4 g4/8 | f#4/8 a4 c5 d5/4. | b4/8 c5 b4 a4/4 f#4/8 | e4/2.";
  const lift =
    "c5/4 e5 a5 | f#5/4. d5/4. | b4/4 d5 g5 | e5/4. c5/4. | a4/8 b4 c5 e5/4 c5/8 | b4/8 d#5 f#5 a5/4 f#5/8 | g5/8 f#5 e5 b4/4 g4/8 | g#4/2.";
  const land =
    "e5/4 c5 a4 | a4/8 d5 f#5 a5/4. | g5/4 d5 b4 | c5/8 e5 g5 e5/4. | a5/8 g5 e5 c5/4 a4/8 | b4/8 a4 g4 f#4/4 d#4/8 | e4/8 f#4 g4 b4/4 g4/8 | e4/2.";
  const rhythm = { guitar: strum, bass: low, bombo };
  quieroRetruco.form = [
    { chords: "Em | D7 | C | B7 | Em | D7 | B7 | Em", parts: { guitar: strum, bombo } },
    { chords: verse, parts: { violin: say, ...rhythm } },
    { chords: verse, parts: { violin: answer, ...rhythm } },
    { chords: turn, parts: { bandoneon: lift, ...rhythm } },
    { chords: home, parts: { bandoneon: duet(land, "E minor"), ...rhythm } },
    { chords: "Em | D7 | C | B7", parts: { guitar: strum, bombo } },
    { chords: verse, parts: { bandoneon: say, ...rhythm } },
    { chords: verse, parts: { violin: duet(answer, "E minor"), ...rhythm } },
    {
      chords: turn,
      parts: { violin: lift, bandoneon: "a3/2. | d4 | g4 | c4 | c4 | b3 | b3 | b3", ...rhythm },
    },
    {
      chords: home,
      slowing: 1,
      parts: { violin: land, bandoneon: "c4/2. | d4 | b3 | c4 | c4 | b3 | b3 | b3", ...rhythm },
    },
    landing("Em", {
      guitar: comp("x-----", { range: ["e2", "e4"], size: 6, ring: true }),
      violin: "e5/2.",
      bass: bass("R-----"),
      bombo: drums({ tomLow: "X....." }),
    }),
  ];
}

export default {
  "vale-cuatro": valeCuatro,
  "quiero-retruco": quieroRetruco,
} satisfies Record<string, Song>;
