/** Truco: a club at night. Tangos, milongas and the dances of the provinces, for guitar, bandoneón, violin and bombo. */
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

const faltaEnvido: Song = {
  title: "Falta envido",
  tempo: 126,
  bar: 4,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.3 },
    violin: { plays: "violin", pan: 0.35, room: 0.4 },
    piano: { plays: "piano", pan: -0.3, room: 0.25, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15, gain: 1 },
    kit: { plays: "brushes", room: 0.25 },
  },
  form: [],
};
{
  // The city's milonga: quick, short notes, and a left hand that skips.
  const left = comp("B..xF.x. | B..xF.xx", { range: ["a3", "a4"], size: 3 });
  const low = bass("R--5--R- | R--5--a-");
  const kit = drums({ rim: "x..x..x.", snare: "o.oo.oo." });
  const a = "Dm | A7 | A7 | Dm | D7 | Gm | A7 | Dm";
  const b = "F | C7 | C7 | F | Bb | F | E7 | A7";
  const dare =
    "a4/8 d5 f5/16 e5 d5 e5 f5/8 a5 f5/4 | e5/8 g5 bb5/16 a5 g5 a5 g5/8 e5 c#5/4 | a4/8 c#5 e5/16 d5 c#5 d5 e5/8 g5 e5/4 | f5/8. e5/16 d5/8 a4 f4/2 | d5/8 f#5 a5/16 g5 f#5 g5 a5/8 c6 a5/4 | bb5/8. a5/16 g5/8 d5 bb4/2 | c#5/8 e5 g5 bb5 a5/16 g5 f5 e5 c#5/4 | d5'/4 a4' d5' r";
  const smile =
    "c5/4. f5/8 a5/4 g5 | e5/4. g5/8 bb5/2 | bb5/8 a5 g5 e5 c5/4 e5 | f5/2. r/4 | d5/4. f5/8 bb5/4 a5 | a5/4. f5/8 c5/2 | b4/8 d5 g#5 b5 a5 g#5 e5 d5 | c#5/4 e5 a5 r";
  const rhythm = { piano: left, bass: low, kit };
  faltaEnvido.form = [
    { chords: "Dm | A7 | A7 | Dm", parts: { piano: left, bass: low } },
    { chords: a, parts: { bandoneon: dare, ...rhythm } },
    { chords: b, parts: { violin: smile, ...rhythm } },
    { chords: a, parts: { violin: dare, ...rhythm } },
    { chords: b, parts: { bandoneon: duet(smile, "F major"), ...rhythm } },
    {
      chords: a,
      parts: {
        bandoneon: duet(dare, "D harmonic"),
        violin: "d5/1 | c#5 | e5 | d5 | c5 | bb4 | a4 | a4/2 r",
        ...rhythm,
      },
    },
    landing("A7 Dm", {
      bandoneon: "c#5&e5&g5'/4 r d5&f5/2",
      violin: "a5'/4 r a5/2",
      piano: comp("X...X---", { range: ["a3", "a4"], size: 4 }),
      bass: bass("R...R---"),
    }),
  ];
}

const realEnvido: Song = {
  title: "Real envido",
  tempo: 184,
  bar: 3,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.35 },
    violin: { plays: "violin", pan: 0.35, room: 0.45 },
    piano: { plays: "piano", pan: -0.35, room: 0.3 },
    guitar: { plays: "guitar", pan: -0.15, room: 0.25 },
    bass: { plays: "doubleBass", room: 0.15 },
  },
  form: [],
};
{
  // A tango orchestra's waltz: it turns, and the second beat is always a bit early.
  const waltz = comp("..x.x.", { range: ["g3", "g4"], size: 4 });
  const pluck = comp("B.1.2. | F.1.2.", { range: ["g3", "g4"], size: 3, ring: true });
  const low = bass("R----- | 5---a-");
  const a = "Gm | Gm | D7 | D7 | D7 | D7 | Gm | Gm | G7 | G7 | Cm | Cm | Gm | D7 | Gm | Gm";
  const b = "Bb | Bb | F7 | F7 | F7 | F7 | Bb | Bb | Bb7 | Bb7 | Eb | Eb | Cm | Gm | A7 | D7";
  const turn =
    "d5/4 g5 bb5 | a5/4 g5 d5 | c5/4 f#5 a5 | g5/4 f#5 c5 | eb5/2 d5/4 | c5/4 a4 f#4 | g4/4 bb4 d5 | g5/2. | f5/4 d5 b4 | g4/4 b4 d5 | eb5/4 g5 c6 | g5/2 eb5/4 | d5/4 bb5 g5 | f#5/4 a5 c5 | bb4/4 d5 g5 | g5/4 r/2";
  const skirt =
    "d5/8 f5 bb5 a5 bb5 f5 | d5/2. | c5/8 eb5 a5 g5 a5 eb5 | c5/2. | eb5/8 f5 g5 f5 eb5 c5 | a4/4 c5 f5 | d5/8 eb5 f5 g5 a5 bb5 | f5/2. | ab5/4. g5/8 f5/4 | d5/2 ab4/4 | g4/8 bb4 eb5 g5 bb5 g5 | eb5/2. | eb5/4 g5 c5 | d5/4 bb4 g4 | c#5/4 e5 g5 | f#5/4 a5 c6";
  const rhythm = { piano: waltz, guitar: pluck, bass: low };
  realEnvido.form = [
    { chords: "Gm | D7 | Gm | D7", parts: { guitar: pluck, piano: waltz } },
    { chords: a, parts: { violin: turn, ...rhythm } },
    { chords: b, parts: { bandoneon: skirt, ...rhythm } },
    { chords: a, parts: { bandoneon: duet(turn, "G harmonic"), ...rhythm } },
    { chords: b, parts: { violin: skirt, ...rhythm } },
    {
      chords: a,
      slowing: 2,
      parts: {
        violin: turn,
        bandoneon: comp("x-----", { range: ["d4", "d5"], size: 2 }),
        ...rhythm,
      },
    },
    landing("Gm", {
      violin: "g5/2.",
      bandoneon: "bb4&d5/2.",
      piano: comp("x-----", { range: ["g3", "g4"], size: 4 }),
      guitar: comp("x-----", { range: ["g2", "g4"], size: 5, ring: true }),
      bass: bass("R-----"),
    }),
  ];
}

const anchoDeEspada: Song = {
  title: "El ancho de espada",
  tempo: 176,
  bar: 3,
  band: {
    guitar: { plays: "guitar", pan: 0.2, room: 0.3 },
    violin: { plays: "fiddle", pan: -0.2, room: 0.4 },
    strum: { plays: "steelGuitar", pan: -0.35, room: 0.2, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15 },
    bombo: { plays: "roomKit", room: 0.4, gain: 2 },
  },
  form: [],
};
{
  // Malambo: one dancer, two boots and a bombo. The highest card has no need to talk.
  const strum = comp("XuxXxu", { range: ["a3", "a4"], size: 4 });
  const low = bass("R--R5-");
  const bombo = drums({ tomLow: "X..X.x", rim: ".xx.x." });
  const boots = drums({
    tomLow: "X..X.. | X.X.X.",
    rim: "xxxxxx | .x.x.x",
    clap: "...... | ....x.",
  });
  const a = "Am | Dm | E7 | Am | Am | Dm | E7 | Am";
  const b = "F | C | G7 | C | F | C | E7 | Am";
  const steel =
    "a4/8 c5 e5 a5 e5 c5 | d5/8 f5 a5 f5 d5 a4 | g#4/8 b4 e5 g#5 e5 b4 | a4/4. a4/8 b4 c5 | e5/8 a5 g5 e5 d5 c5 | f5/8 e5 d5 a4/4 d5/8 | b4/8 d5 e5 g#5 f5 d5 | c5/8 b4 a4 a4/4.";
  const gallop =
    "a5/4. c6 | g5/4. e5 | f5/8 g5 f5 d5 b4 d5 | e5/4. c5 | a5/8 g5 a5 c6 a5 f5 | g5/8 f5 g5 e5 c5 e5 | d5/8 e5 d5 b4 g#4 b4 | a4/2.";
  const rhythm = { strum, bass: low, bombo };
  anchoDeEspada.form = [
    { chords: "Am | Am | Am | Am", level: 0.85, parts: { bombo: boots } },
    { chords: a, parts: rhythm },
    { chords: a, parts: { guitar: steel, ...rhythm } },
    { chords: b, parts: { violin: gallop, ...rhythm } },
    { chords: a, parts: { violin: steel, ...rhythm } },
    { chords: a, parts: { strum, bombo: boots } },
    { chords: a, parts: { guitar: duet(steel, "A harmonic"), ...rhythm } },
    { chords: b, parts: { violin: duet(gallop, "C major"), ...rhythm } },
    { chords: a, parts: { guitar: duet(steel, "A harmonic"), violin: steel, ...rhythm } },
    landing("Am", {
      guitar: "a5'/4. a4",
      violin: "a5'/4. e5",
      strum: comp("X..X--", { range: ["a2", "a4"], size: 5 }),
      bass: bass("R..R--"),
      bombo: drums({ tomLow: "X..X.." }),
    }),
  ];
}

const anchoDeBasto: Song = {
  title: "El ancho de basto",
  tempo: 84,
  bar: 4,
  band: {
    guitar: { plays: "guitar", pan: 0.15, room: 0.45 },
    thumb: { plays: "guitar", pan: -0.25, room: 0.4, gain: 2 },
    cello: { plays: "cello", pan: -0.05, room: 0.55 },
  },
  form: [],
};
{
  // Milonga campera: one guitar by a fire, far from the city, and the thumb that never stops.
  const thumb = comp("B.1F2.B1", { range: ["g3", "g4"], size: 3, ring: true });
  const a = "Em | Em | B7 | B7 | B7 | B7 | Em | Em";
  const a2 = "Em | E7 | Am | Am | Em | B7 | Em | Em";
  const b = "C | D7 | G | C | Am | B7 | Em | B7";
  const fire =
    "r/8 b4 e5 f#5 g5/4. f#5/8 | e5/4. b4/8 b4/2 | r/8 b4 d#5 f#5 a5/4. g5/8 | f#5/2. r/4 | r/8 a5 g5 f#5 e5 d#5 c5 b4 | a4/4. b4/8 d#5/4 f#5 | g5/8 f#5 e5 b4 g4/4 b4 | e5/2. r/4";
  const smoke =
    "r/8 b4 e5 g5 b5/4. a5/8 | g#5/4. e5/8 d5/2 | r/8 c5 e5 a5 c6/4. b5/8 | a5/4. e5/8 c5/2 | r/8 b4 e5 g5 b5/4 g5 | a5/8 f#5 d#5 b4 a4/4 f#4 | g4/8 a4 b4 d#5 e5/4 b4 | e5/2. r/4";
  const plain =
    "e4/4. g4/8 c5/4 b4 | a4/4. f#4/8 d4/2 | b3/4. d4/8 g4/4 f#4 | e4/2. r/4 | c4/4. e4/8 a4/4 g4 | f#4/4. d#4/8 b3/2 | e4/4 g4 b4 e4 | f#4/2 d#4";
  anchoDeBasto.form = [
    { chords: "Em | B7", parts: { thumb } },
    { chords: a, parts: { guitar: fire, thumb } },
    { chords: a2, parts: { guitar: smoke, thumb } },
    { chords: b, parts: { cello: plain, thumb } },
    {
      chords: a2,
      slowing: 2,
      parts: {
        guitar: duet(smoke, "E harmonic"),
        cello: "e3/1 | g#3 | a3 | c4 | b3 | a3 | g3 | e3",
        thumb,
      },
    },
    landing("Em", {
      thumb: comp("x-------", { range: ["e2", "g4"], size: 6, ring: true }),
      guitar: "r/4 b4/8 e5 b5/2",
      cello: "e3/1",
    }),
  ];
}

const sieteBravo: Song = {
  title: "Siete bravo",
  tempo: 180,
  bar: 3,
  band: {
    violin: { plays: "fiddle", pan: 0.2, room: 0.4 },
    guitar: { plays: "guitar", pan: -0.15, room: 0.3 },
    strum: { plays: "steelGuitar", pan: -0.4, room: 0.2 },
    bass: { plays: "doubleBass", room: 0.15 },
    bombo: { plays: "roomKit", room: 0.35, gain: 1 },
  },
  form: [],
};
{
  // Gato: the merriest dance of the yard, with a turn for the violin and one for the boots.
  const strum = comp("B.xx.u", { range: ["g3", "g4"], size: 4 });
  const low = bass("R--.5- | R--.a-");
  const bombo = drums({ tomLow: "x..X.x", rim: "xx.x.x", shaker: "o.oo.o" });
  const a = "C | G7 | G7 | C | C | G7 | G7 | C";
  const b = "F | C | G7 | C | F | C | G7 | C";
  const z = "C | C | G7 | G7 | C | F | G7 | C";
  const yard =
    "e5/8 f5 g5 g5/4 e5/8 | f5/8 e5 d5 b4/4. | d5/8 e5 f5 f5/4 d5/8 | e5/8 d5 c5 g4/4. | g5/8 a5 g5 e5/4 c5/8 | d5/8 f5 a5 g5/4 f5/8 | e5/8 d5 b4 g4/4 b4/8 | c5/4. c5";
  const spin =
    "a5/8 g5 f5 c5/4 f5/8 | g5/8 f5 e5 c5/4. | b4/8 d5 f5 g5/4 f5/8 | e5/4. g5 | c6/8 a5 f5 a5/4 f5/8 | g5/8 e5 c5 e5/4 c5/8 | d5/8 b4 g4 a4 b4 d5 | c5/2.";
  const boots =
    "g4/8 c5 e5 g5 e5 c5 | e5/8 c5 g4 c5/4. | f4/8 b4 d5 g5 d5 b4 | d5/8 b4 g4 b4/4. | c5/8 e5 g5 c6 g5 e5 | a4/8 c5 f5 a5 f5 c5 | b4/8 d5 g5 f5 d5 b4 | c5/2.";
  const rhythm = { strum, bass: low, bombo };
  sieteBravo.form = [
    { chords: "C | G7 | G7 | C", parts: { strum, bombo } },
    { chords: a, parts: { violin: yard, ...rhythm } },
    { chords: b, parts: { violin: spin, ...rhythm } },
    { chords: z, parts: { guitar: boots, ...rhythm } },
    { chords: a, parts: { guitar: duet(yard, "C major"), ...rhythm } },
    { chords: b, parts: { guitar: duet(spin, "C major"), ...rhythm } },
    {
      chords: z,
      parts: { guitar: boots, bombo: drums({ tomLow: "X.xX.x", rim: "xxxxxx" }), strum },
    },
    { chords: a, parts: { violin: duet(yard, "C major"), ...rhythm } },
    { chords: b, parts: { violin: duet(spin, "C major"), guitar: comp("1.2.3."), ...rhythm } },
    landing("C", {
      violin: "e5'/4. c5",
      guitar: "g4'/4. g4",
      strum: comp("X..X--", { range: ["c3", "g4"], size: 5 }),
      bass: bass("R..R--"),
      bombo: drums({ tomLow: "X..X.." }),
    }),
  ];
}

const contraflor: Song = {
  title: "Contraflor al resto",
  tempo: 152,
  bar: 3,
  band: {
    guitar: { plays: "guitar", pan: 0.2, room: 0.35 },
    second: { plays: "steelGuitar", pan: -0.2, room: 0.35 },
    strum: { plays: "guitar", pan: -0.4, room: 0.2, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15 },
    bombo: { plays: "roomKit", room: 0.35, gain: -1 },
  },
  form: [],
};
{
  // Cueca cuyana: guitars in thirds from the foot of the Andes, where the wine is.
  const strum = comp("B.xu.x", { range: ["a3", "a4"], size: 4 });
  const low = bass("R---5- | R-5-a-");
  const bombo = drums({ tomLow: "x..x..", rim: "..x.xx" });
  const a = "A | E7 | E7 | A | A7 | D | E7 | A";
  const b = "F#m | C#7 | C#7 | F#m | Bm | F#m | C#7 | E7";
  const vine =
    "r/8 e5 c#5 e5 a5 g#5 | b5/4. g#5/8 e5/4 | r/8 d5 b4 d5 g#5 f#5 | a5/4. e5/8 c#5/4 | r/8 a5 g5 e5 c#5 e5 | f#5/4. d5/8 a4/4 | b4/8 d5 f#5 e5 d5 b4 | a4/2.";
  const snow =
    "a5/2 g#5/8 f#5 | g#5/4. f5/8 c#5/4 | b4/8 c#5 f5 g#5 b5 g#5 | a5/4. f#5/8 c#5/4 | d5/4 f#5 b5 | a5/4. f#5/8 c#5/4 | b4/8 c#5 f5 g#5 f#5 f5 | e5/4 g#5 b5";
  const rhythm = { strum, bass: low, bombo };
  contraflor.form = [
    { chords: "A | E7 | E7 | A", parts: { strum, bombo } },
    { chords: a, parts: { guitar: duet(vine, "A major"), ...rhythm } },
    { chords: a, parts: { second: duet(vine, "A major"), ...rhythm } },
    { chords: b, parts: { guitar: snow, ...rhythm } },
    { chords: a, parts: { guitar: duet(vine, "A major"), ...rhythm } },
    {
      chords: b,
      parts: { second: snow, guitar: comp("..1.2.", { range: ["e4", "e5"], size: 3 }), ...rhythm },
    },
    { chords: a, parts: { second: vine, ...rhythm } },
    { chords: a, slowing: 1, parts: { guitar: duet(vine, "A major"), second: vine, ...rhythm } },
    landing("A", {
      guitar: "e5&c#5/2.",
      second: "a5/2.",
      strum: comp("x-----", { range: ["a2", "a4"], size: 6, ring: true }),
      bass: bass("R-----"),
      bombo: drums({ tomLow: "x....." }),
    }),
  ];
}

const sonBuenas: Song = {
  title: "Son buenas",
  tempo: 100,
  bar: 4,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.1, room: 0.4 },
    violin: { plays: "violin", pan: 0.3, room: 0.5 },
    piano: { plays: "piano", pan: -0.3, room: 0.35 },
    guitar: { plays: "guitar", pan: -0.1, room: 0.3 },
    bass: { plays: "doubleBass", room: 0.2 },
  },
  form: [],
};
{
  // A tango to lose by: slow, in two, with everything already said.
  const hands = comp("x...x.x.", { range: ["b2", "f#4"], size: 5 });
  const pluck = comp("B.1.2.1.", { range: ["f#3", "f#4"], size: 3, ring: true });
  const low = bass("R---5--- | R---5-a-");
  const a = "Bm | F#7 | F#7 | Bm | B7 | Em | C#7 | F#7";
  const a2 = "Bm | F#7 | F#7 | B7 | Em | Bm | F#7 | Bm";
  const b = "D | A7 | A7 | D | G | D | Em | F#7";
  const lose =
    "f#5/4. e5/8 d5/4 c#5 | c#5/2 a#4 | e5/4. d5/8 c#5/4 a#4 | d5/2. b4/4 | f#5/4. a5/8 g5/4 f#5 | g5/2 e5/4 b4 | c#5/4 f5 g#5 b5 | a#5/2 f#5";
  const well =
    "b5/4. a5/8 f#5/4 d5 | e5/4. c#5/8 a#4/2 | c#5/8 e5 g5 f#5 e5/4 c#5 | d#5/4. f#5/8 a5/2 | g5/4. f#5/8 e5/4 b4 | d5/4. f#5/8 b4/2 | a#4/8 c#5 e5 g5 f#5/4 a#4 | b4/2. r/4";
  const street =
    "a5/2. f#5/4 | g5/4. e5/8 c#5/2 | e5/4 g5 b5 a5 | f#5/2. d5/4 | b5/2 g5/4 d5 | a5/4. f#5/8 d5/2 | g5/4 e5 b4 g5 | f#5/2 e5/4 a#4";
  const rhythm = { piano: hands, guitar: pluck, bass: low };
  sonBuenas.form = [
    { chords: "Bm | F#7", parts: { piano: hands, guitar: pluck } },
    { chords: a, parts: { bandoneon: lose, ...rhythm } },
    { chords: a2, parts: { bandoneon: well, ...rhythm } },
    { chords: b, parts: { violin: street, ...rhythm } },
    {
      chords: a2,
      slowing: 2,
      parts: {
        violin: well,
        bandoneon: "d5/1 | c#5 | a#4 | a4 | g4 | f#4 | e4 | d4",
        ...rhythm,
      },
    },
    landing("Bm6", {
      violin: "f#5/1",
      bandoneon: "d4&f#4/1",
      piano: comp("x-------", { range: ["b2", "f#4"], size: 5 }),
      bass: bass("R-------"),
    }),
  ];
}

const alMazo: Song = {
  title: "Al mazo",
  tempo: 120,
  bar: 4,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.35 },
    violin: { plays: "violin", pan: 0.35, room: 0.5 },
    piano: { plays: "piano", pan: -0.3, room: 0.3, gain: 1 },
    guitar: { plays: "jazzGuitar", pan: -0.45, room: 0.25 },
    bass: { plays: "doubleBass", room: 0.15, gain: 1 },
  },
  form: [],
};
{
  // The new tango of the sixties: 3+3+2 like a heart in a hurry, and a violin over it that isn't.
  const beat = comp("X..x..x.", { range: ["c3", "ab4"], size: 4 });
  const chop = comp("..x..x.x", { range: ["c4", "ab4"], size: 3 });
  const low = bass("R..R..5. | R..R..a.");
  const a = "Fm | Fm/Eb | Dbmaj7 | C7 | Bbm7 | Eb7 | Abmaj7 | C7";
  const b = "Bbm7 | Eb7 | Abmaj7 | Dbmaj7 | Gm7b5 | C7 | Fm | C7";
  const vamp = "Fm | Eb | Db | C7";
  const hurry =
    "c5'/8 c5' r f5 r ab5 g5/4 | f5/8 eb5 r c5 r ab4 c5/4 | f5'/8 f5' r ab5 r c6 ab5/4 | g5/8 e5 r bb4 r g4 e4/4 | db5'/8 db5' r f5 r bb5 ab5/4 | g5/8 f5 r db5 r bb4 g4/4 | c5/8 eb5 g5 c6 bb5/4 ab5 | g5/8 e5 c5 bb4 c5/2";
  const above =
    "f5/2. db5/4 | g5/2 bb5 | c6/2. g5/4 | ab5/2 f5 | bb5/2 f5/4 db5 | e5/2 g5/4 bb5 | ab5/2. f5/4 | g5/2 e5";
  const rhythm = { piano: beat, guitar: chop, bass: low };
  alMazo.form = [
    { chords: vamp, parts: { piano: beat, bass: low } },
    { chords: a, parts: { bandoneon: hurry, ...rhythm } },
    { chords: b, parts: { violin: above, ...rhythm } },
    {
      chords: a,
      parts: { bandoneon: hurry, violin: "c5/1 | c5 | ab4 | g4 | f4 | g4 | ab4 | bb4", ...rhythm },
    },
    { chords: vamp, level: 0.85, parts: { piano: beat, bass: low } },
    { chords: b, parts: { bandoneon: above, ...rhythm } },
    {
      chords: a,
      parts: {
        violin: hurry,
        bandoneon: comp("x..x..x.", { range: ["c4", "c5"], size: 3 }),
        ...rhythm,
      },
    },
    landing("Fm", {
      bandoneon: "c5&f5&ab5'/4 r f4&ab4&c5/2",
      violin: "f5'/4 r c6/2",
      piano: comp("X...X---", { range: ["c3", "ab4"], size: 5 }),
      bass: bass("R...R---"),
    }),
  ];
}

const picaPica: Song = {
  title: "Pica-pica",
  tempo: 104,
  bar: 4,
  band: {
    flute: { plays: "panFlute", pan: 0.15, room: 0.45 },
    charango: { plays: "ukulele", pan: 0.35, room: 0.25, gain: 1 },
    guitar: { plays: "guitar", pan: -0.35, room: 0.25 },
    violin: { plays: "fiddle", pan: -0.15, room: 0.4, gain: -1 },
    bass: { plays: "doubleBass", room: 0.15 },
    bombo: { plays: "roomKit", room: 0.4, gain: 1 },
  },
  form: [],
};
{
  // Carnavalito, from the north: long-short-short, everyone in a row, one against one.
  const chop = comp("x.xux.xux.xux.xu", { range: ["e4", "e5"], size: 4 });
  const strum = comp("B...x.x.F...x.x.", { range: ["a3", "a4"], size: 3 });
  const low = bass("R---5---R---5---");
  const bombo = drums({
    tomLow: "X...x...X...x...",
    rim: "..xx..xx..xx..xx",
    shaker: "x.oox.oox.oox.oo",
  });
  const a = "Am | C | G7 | C | F | C | E7 | Am";
  const b = "Dm | Am | E7 | Am | Dm | C | E7 | Am";
  const row =
    "a4/8 c5/16 d5 e5/8 e5 g5/8 e5/16 d5 c5/8 a4 | c5/8 d5/16 e5 g5/8 g5 a5/8 g5/16 e5 g5/4 | g5/8 a5/16 g5 e5/8 d5 b4/8 d5/16 e5 d5/4 | e5/8 d5/16 c5 d5/8 e5 c5/2 | a5/8 a5/16 g5 f5/8 a5 c6/4 a5 | g5/8 g5/16 e5 d5/8 e5 g5/4 e5 | e5/8 d5/16 b4 g#4/8 b4 d5/8 e5/16 d5 b4/4 | c5/8 b4/16 a4 g4/8 b4 a4/2";
  const ribbon =
    "d5/8 f5 a5/4 f5/8 e5 d5/4 | c5/8 e5 a5/4 e5/8 d5 c5/4 | b4/8 d5 e5/4 g#5/8 e5 d5/4 | c5/8 b4 a4/4 e5/2 | f5/8 a5 d6/4 a5/8 g5 f5/4 | e5/8 g5 c6/4 g5/8 e5 c5/4 | d5/8 e5 b4/4 d5/8 b4 g#4/4 | a4/4. e4/8 a4/4 r";
  const rhythm = { charango: chop, guitar: strum, bass: low, bombo };
  picaPica.form = [
    { chords: "Am | C | E7 | Am", parts: { charango: chop, bombo } },
    { chords: a, parts: { flute: row, ...rhythm } },
    { chords: b, parts: { flute: ribbon, ...rhythm } },
    { chords: a, parts: { violin: row, ...rhythm } },
    {
      chords: b,
      parts: { flute: ribbon, violin: "f4/1 | e4 | d4 | c4 | f4 | g4 | e4 | c4", ...rhythm },
    },
    { chords: a, parts: { flute: duet(row, "A minor"), ...rhythm } },
    landing("Am", {
      flute: "a5'/4 e5' a5/2",
      charango: comp("x...x...x-------", { range: ["e4", "e5"], size: 4 }),
      guitar: comp("x...x...x-------", { range: ["a2", "a4"], size: 5 }),
      bass: bass("R...R...R-------"),
      bombo: drums({ tomLow: "X...X...X......." }),
    }),
  ];
}

const malasYBuenas: Song = {
  title: "De malas a buenas",
  tempo: 116,
  bar: 4,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.35 },
    violin: { plays: "fiddle", pan: -0.2, room: 0.4 },
    guitar: { plays: "guitar", pan: -0.35, room: 0.25, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "brushes", room: 0.25, gain: -1 },
  },
  form: [],
};
{
  // Chamarrita, from both sides of the river: it starts in minor, behind, and ends in major.
  const strum = comp("B.xux.xu", { range: ["a3", "a4"], size: 4 });
  const low = bass("R--5R-5- | R--5R-a-");
  const kit = drums({ kick: "x...x...", snare: "..xo..xo", tambourine: "o.x.o.x." });
  const malas = "Dm | A7 | A7 | Dm | Gm | Dm | A7 | Dm";
  const buenas = "D | A7 | A7 | D | G | D | A7 | D";
  const behind =
    "d5/8 f5 a5 f5 e5/4 d5 | c#5/8 e5 g5 e5 a4/2 | e5/8 g5 bb5 a5 g5/4 e5 | f5/8 e5 d5 f5 a5/2 | bb5/8 a5 g5 d5 g5/4 bb5 | a5/8 g5 f5 d5 a4/2 | c#5/8 d5 e5 g5 e5/4 c#5 | d5/2. r/4";
  const ahead =
    "f#5/8 a5 d6 a5 f#5/4 a5 | g5/8 e5 c#5 e5 a5/2 | g5/8 a5 b5 a5 g5/4 e5 | f#5/8 g5 a5 f#5 d5/2 | b5/8 a5 g5 b5 d6/4 b5 | a5/8 f#5 d5 f#5 a5/2 | g5/8 e5 c#5 e5 g5 f#5 e5 c#5 | d5/2. r/4";
  const rhythm = { guitar: strum, bass: low, kit };
  malasYBuenas.form = [
    { chords: "Dm | A7 | A7 | Dm", parts: { guitar: strum, bass: low } },
    { chords: malas, parts: { bandoneon: behind, ...rhythm } },
    { chords: malas, parts: { violin: behind, ...rhythm } },
    { chords: buenas, parts: { bandoneon: duet(ahead, "D major"), ...rhythm } },
    { chords: buenas, parts: { violin: ahead, ...rhythm } },
    {
      chords: buenas,
      parts: {
        bandoneon: duet(ahead, "D major"),
        violin: "a4/1 | c#5 | e5 | d5 | b4 | a4 | g4 | f#4",
        ...rhythm,
      },
    },
    landing("D", {
      bandoneon: "d5&f#5&a5'/4 r f#5&a5&d6/2",
      violin: "a4'/4 r d5/2",
      guitar: comp("X...X---", { range: ["d3", "a4"], size: 5 }),
      bass: bass("R...R---"),
      kit: drums({ kick: "X...X...", snare: "x...X..." }),
    }),
  ];
}

export default {
  "vale-cuatro": valeCuatro,
  "quiero-retruco": quieroRetruco,
  "falta-envido": faltaEnvido,
  "real-envido": realEnvido,
  "el-ancho-de-espada": anchoDeEspada,
  "el-ancho-de-basto": anchoDeBasto,
  "siete-bravo": sieteBravo,
  "contraflor-al-resto": contraflor,
  "son-buenas": sonBuenas,
  "al-mazo": alMazo,
  "pica-pica": picaPica,
  "de-malas-a-buenas": malasYBuenas,
} satisfies Record<string, Song>;
