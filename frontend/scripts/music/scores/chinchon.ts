/** Chinchón: the town by Madrid that shares its name. Spanish guitars, claps and castanets. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const menosDiez: Song = {
  title: "Menos diez",
  tempo: 106,
  bar: 4,
  band: {
    lead: { plays: "guitar", pan: 0.25, room: 0.35 },
    flute: { plays: "flute", pan: 0.1, room: 0.45, gain: -2 },
    strum: { plays: "guitar", pan: -0.4, room: 0.25, gain: 1 },
    bass: { plays: "bassGuitar", room: 0.1 },
    kit: { plays: "roomKit", room: 0.25, gain: 1 },
  },
  form: [],
};
{
  // Rumba flamenca: 3+3+2 on the strings, box drum and claps.
  const rumba = comp("x.uXu.Xu", { range: ["e3", "a4"], size: 5 });
  const low = bass("R--R--5-");
  const box = drums({
    kick: "x.....x.x.......",
    rim: "...o..x...o.x.oo",
    clap: "....x.......x..x",
  });
  const cadence = "Am | G | F | E7";
  const a = "Am | G | F | E7 | Am | G | F | E7";
  const b = "Dm | G7 | C | F | Dm | Am | F | E7";
  const picado =
    "a4/16 b4 c5 b4 a4/8 e4 a4 c5 e5/4 | d5/16 c5 b4 c5 d5/8 b4 g4/2 | c5/16 b4 a4 b4 c5/8 a4 f4 a4 c5/4 | b4/8 c5/16 b4 a4/8 g#4 e4/2 | e5/8 e5/16 f5 e5/8 c5 a4 c5 e5 a5 | g5/8 f5/16 e5 d5/8 b4 g4 b4 d5/4 | f5/16 e5 d5 c5 a4/8 c5 f5 e5 d5 c5 | b4/8 g#4 b4 d5 e5/2";
  const reply =
    "e5/4. d5/16 c5 b4/8 c5 a4/4 | b4/4. c5/16 b4 a4/8 b4 g4/4 | a4/8 c5 f5 e5/16 d5 c5/8 a4 f4/4 | e4/8 g#4 b4 d5 f5 e5 d5 b4 | c5/8 a4 e5 c5 a5 e5 c5 a4 | b4/8 g4 d5 b4 g5 d5 b4 g4 | a4/16 b4 c5 d5 e5/8 f5 a5 f5 c5 a4 | g#4/8 b4 e5 b4 e4/2";
  const sing =
    "a5/4. g5/8 f5/4 d5 | g5/4. f5/8 d5/4 b4 | e5/4. f5/8 g5/4 e5 | c5/4. a4/8 f5/2 | f5/4 d5/8 e5 f5/4 a5 | e5/4. c5/8 a4/4 c5 | a4/8 c5 f5 e5 c5/4 a4 | g#4/2 b4";
  const rhythm = { strum: rumba, bass: low, kit: box };
  menosDiez.form = [
    { chords: cadence, parts: { strum: rumba, kit: drums({ clap: "....x.......x..x" }) } },
    { chords: a, parts: { lead: picado, ...rhythm } },
    { chords: b, parts: { flute: sing, ...rhythm } },
    { chords: a, parts: { lead: reply, ...rhythm } },
    {
      chords: b,
      parts: {
        lead: duet(sing, "A minor"),
        flute: "r/1 | r/2 d5/8 e5 f5 g5 | e5/1 | r/2 c5/8 d5 e5 f5 | d5/1 | e5 | f5 | e5/2 g#5",
        ...rhythm,
      },
    },
    {
      chords: a,
      slowing: 1,
      parts: { lead: picado, flute: "r/1 | r | c5/2 a4 | b4/1 | c5 | b4 | a4 | g#4", ...rhythm },
    },
    landing("Am", {
      lead: "a4&c5&e5/1",
      strum: comp("X-------", { size: 6, range: ["e2", "a4"], ring: true }),
      bass: bass("R-------"),
      kit: drums({ kick: "X.......", clap: "X......." }),
    }),
  ];
}

const laUltimaCarta: Song = {
  title: "La última carta",
  tempo: 118,
  bar: 4,
  band: {
    trumpet: { plays: "trumpet", pan: 0.15, room: 0.5, gain: -1 },
    clarinet: { plays: "clarinet", pan: -0.25, room: 0.4, gain: -1 },
    horns: { plays: "horns", pan: -0.1, room: 0.5 },
    guitar: { plays: "guitar", pan: -0.4, room: 0.25, gain: 1 },
    tuba: { plays: "tuba", room: 0.3, gain: -1 },
    kit: { plays: "orchestraKit", room: 0.4 },
  },
  form: [],
};
{
  // A pasodoble, as a town's band would play it in the square.
  const strum = comp("B.xxB.x.", { range: ["g3", "g4"], size: 4 });
  const low = bass("R-..5-..", "e1");
  const ring = drums({
    snare: "x.oox.o.x.oox.x.",
    kick: "x...x...",
    castanets: "..xx..x...xxx.x.",
  });
  const pad = comp("x-------", { range: ["c3", "c4"], size: 3 });
  const a = "Em | Em | F | F | F | G | F | E";
  const b = "A | A | E7 | E7 | E7 | E7 | A | A";
  const b2 = "A | A7 | D | Dm | A | E7 | A | A";
  const bull =
    "e5/4. f5/16 e5 d#5/8 e5 b4/4 | g4/8 a4 b4 a4/16 g4 b4/2 | c5/4. d5/16 c5 b4/8 c5 a4/4 | f4/8 a4 c5 f5 e5/4 c5 | a4/8 c5 f5 a5 g5 f5 e5 c5 | d5/4. e5/16 d5 b4/2 | c5/8 b4/16 c5 a4/4 f4/8 g4 a4 f4 | g#4/4. a4/16 g#4 e4/2";
  const square =
    "c#5/4. d5/8 c#5/4 a4 | e5/4. f#5/8 e5/2 | d5/4. c#5/8 b4/4 g#4 | e4/8 g#4 b4 d5 b4/2 | b4/4. c#5/8 d5/4 b4 | g#5/4. f#5/8 e5/4 d5 | c#5/8 e5 d5 c#5 b4/4 c#5 | a4/2. r/4";
  const square2 =
    "e5/4. f#5/8 e5/4 c#5 | a5/4. g5/8 e5/2 | f#5/4. e5/8 d5/4 a4 | f5/4. e5/8 d5/2 | c#5/8 e5 a5 e5 c#5/4 e5 | g#4/8 b4 e5 d5 b4/4 g#4 | a4/8 c#5 e5 c#5 a5/4 e5 | a4/2. r/4";
  const rhythm = { guitar: strum, tuba: low, kit: ring };
  laUltimaCarta.form = [
    {
      chords: "E | F | E | E",
      parts: {
        trumpet:
          "e5/4. f5/16 g5 f5/8 e5 b4/4 | c5/4. d5/16 e5 d5/8 c5 a4/4 | b4/8 c5 b4 a4 g#4/4 b4 | e4/1",
        ...rhythm,
      },
    },
    { chords: a, parts: { clarinet: bull, ...rhythm } },
    { chords: a, parts: { trumpet: bull, horns: pad, ...rhythm } },
    { chords: b, parts: { clarinet: duet(square, "A major"), horns: pad, ...rhythm } },
    { chords: b2, parts: { trumpet: square2, horns: pad, ...rhythm } },
    {
      chords: b,
      parts: {
        trumpet: duet(square, "A major"),
        clarinet: "a4/1 | c#5 | b4 | g#4 | d5 | b4 | a4 | a4",
        horns: pad,
        ...rhythm,
      },
    },
    landing("A", {
      trumpet: "a5&c#5/1",
      clarinet: "e5/1",
      horns: pad,
      tuba: bass("R-------"),
      guitar: comp("X-------", { ring: true, size: 5 }),
      kit: drums({ kick: "X.......", crash: "x.......", snare: "X......." }),
    }),
  ];
}

const escaleraDeCopas: Song = {
  title: "Escalera de copas",
  tempo: 116,
  bar: 3,
  band: {
    guitar: { plays: "guitar", pan: -0.1, room: 0.45 },
    cello: { plays: "cello", pan: 0.25, room: 0.55, gain: -1 },
    arpeggio: { plays: "guitar", pan: -0.35, room: 0.4 },
    bass: { plays: "doubleBass", room: 0.2 },
    kit: { plays: "roomKit", room: 0.4, gain: -2 },
  },
  form: [],
};
{
  // Slow, in the Andalusian mode: an evening on a balcony.
  const climb = comp("B12321", { range: ["g3", "g4"], size: 3, ring: true });
  const low = bass("R-----");
  const palms = drums({ clap: "..o.o.", kick: "x....." });
  const a = "E | E | F | F | G | F | E | E";
  const b = "Am | Am | G | G | F | F | E | E7";
  const stairs =
    "e4/8 f4 g#4 b4 e5/4 | d5/8 c5 b4/2 | c5/8 b4 a4 c5 f5/4 | e5/8 c5 a4/2 | b4/8 d5 g5 f5 d5 b4 | c5/8 a4 f4 a4 c5/4 | b4/8 a4 g#4 a4 b4/4 | g#4/2.";
  const balcony =
    "e5/4. d5/8 c5/4 | a4/4 c5 e5 | d5/4. c5/8 b4/4 | g4/2. | c5/4. b4/8 a4/4 | f4/4 a4 c5 | b4/2 a4/4 | g#4/2.";
  const deep =
    "a3/4. b3/8 c4/4 | e4/2. | d4/4. c4/8 b3/4 | g3/2. | a3/4 c4 f4 | f4/4. c4/8 a3/4 | b3/2 c4/4 | b3/2.";
  escaleraDeCopas.form = [
    { chords: "E | F | E | E", parts: { arpeggio: climb } },
    { chords: a, parts: { guitar: stairs, arpeggio: climb, bass: low } },
    { chords: b, parts: { cello: deep, arpeggio: climb, bass: low, kit: palms } },
    {
      chords: a,
      parts: { guitar: duet(stairs, "A harmonic"), arpeggio: climb, bass: low, kit: palms },
    },
    {
      chords: b,
      parts: {
        guitar: balcony,
        cello: "c4/2. | a3 | b3 | d4 | c4 | a3 | g#3 | b3",
        arpeggio: climb,
        bass: low,
        kit: palms,
      },
    },
    {
      chords: a,
      slowing: 2,
      parts: {
        guitar: stairs,
        cello: "e3/2. | e3 | f3 | f3 | g3 | f3 | e3 | e3",
        arpeggio: climb,
        bass: low,
      },
    },
    landing("E", {
      arpeggio: comp("x-----", { size: 6, range: ["e2", "e4"], ring: true }),
      cello: "e3/2.",
      bass: low,
    }),
  ];
}

export default {
  "menos-diez": menosDiez,
  "la-ultima-carta": laUltimaCarta,
  "escalera-de-copas": escaleraDeCopas,
} satisfies Record<string, Song>;
