/** Batalla naval: a jig on deck, a fleet under way, and the wait for a shot in the dark. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const aTodaVela: Song = {
  title: "A toda vela",
  tempo: 174,
  bar: 3,
  band: {
    fiddle: { plays: "fiddle", pan: 0.2, room: 0.4 },
    concertina: { plays: "accordion", pan: -0.2, room: 0.35, gain: -1 },
    whistle: { plays: "piccolo", pan: 0.35, room: 0.45, gain: -5 },
    guitar: { plays: "steelGuitar", pan: -0.35, room: 0.25 },
    bass: { plays: "doubleBass", room: 0.15 },
    drum: { plays: "roomKit", room: 0.35, gain: 1 },
  },
  form: [],
};
{
  const strum = comp("X.ux.u", { range: ["d3", "f#4"], size: 5 });
  const low = bass("R--5--");
  const kit = drums({ tomLow: "X.ox.o", rim: "..x..x", tambourine: "...x.." });
  const a = "D | D | G | D | D | Em | A7 | D";
  const b = "Bm | G | D | A7 | Bm | G | A7 | D";
  const deck =
    "d5/8 a4 f#4 a4 d5 e5 | f#5/8 g5 f#5 d5/4 a4/8 | b4/8 d5 g5 b5 a5 g5 | f#5/8 a5 f#5 d5/4 a4/8 | d5/8 a4 f#4 a4 d5 e5 | g5/8 f#5 e5 b4/4 e5/8 | c#5/8 e5 g5 a5 g5 e5 | d5/4. d5/4 r/8";
  const deck2 =
    "f#5/8 g5 a5 a5 f#5 d5 | f#5/8 a5 b5 a5/4 f#5/8 | g5/8 a5 b5 d6 b5 g5 | a5/8 f#5 d5 f#5/4 a4/8 | f#5/8 g5 a5 d6 a5 f#5 | g5/8 b5 g5 e5/4 b4/8 | a4/8 c#5 e5 g5 e5 c#5 | d5/4. d5/4 r/8";
  const wind =
    "b5/4 f#5/8 d5/4 f#5/8 | g5/4 d5/8 b4/4 d5/8 | f#5/4 a5/8 d5/4 f#5/8 | e5/4. c#5/4 a4/8 | b4/8 d5 f#5 b5/4 f#5/8 | g5/8 f#5 g5 b5/4 g5/8 | a5/8 g5 e5 c#5 e5 g5 | f#5/4. d5/4 r/8";
  const rhythm = { guitar: strum, bass: low, drum: kit };
  aTodaVela.form = [
    { chords: "D | G | A7 | D", parts: { guitar: strum, drum: kit } },
    { chords: a, parts: { concertina: deck, guitar: strum, bass: low } },
    { chords: a, parts: { fiddle: deck2, ...rhythm } },
    {
      chords: b,
      parts: {
        fiddle: wind,
        concertina: comp("x-----", { size: 3, range: ["a3", "a4"] }),
        ...rhythm,
      },
    },
    { chords: a, parts: { concertina: deck, whistle: deck, ...rhythm } },
    {
      chords: a,
      parts: {
        fiddle: deck2,
        concertina: comp("x-----", { size: 3, range: ["a3", "a4"] }),
        ...rhythm,
      },
    },
    { chords: b, parts: { fiddle: duet(wind, "D major"), ...rhythm } },
    { chords: a, parts: { concertina: deck, fiddle: deck, ...rhythm } },
    {
      chords: a,
      slowing: 1,
      parts: {
        fiddle: duet(deck2, "D major"),
        whistle: deck2,
        concertina: comp("x-----", { size: 3, range: ["a3", "a4"] }),
        ...rhythm,
      },
    },
    landing("D", {
      fiddle: "d5&f#5/2.",
      concertina: "a4&d5/2.",
      guitar: comp("X-----", { size: 6, range: ["d2", "d4"], ring: true }),
      bass: bass("R-----"),
      drum: drums({ tomLow: "X....." }),
    }),
  ];
}

const aguaAgua: Song = {
  title: "Agua, agua…",
  tempo: 88,
  bar: 4,
  loose: true,
  band: {
    horns: { plays: "horns", pan: -0.15, room: 0.6 },
    clarinet: { plays: "clarinet", pan: 0.25, room: 0.55 },
    cello: { plays: "cello", pan: 0.1, room: 0.5 },
    pizzicato: { plays: "pizzicato", pan: -0.3, room: 0.45, gain: 3 },
    strings: { plays: "strings", pan: 0.15, room: 0.6, gain: -1 },
    sonar: { plays: "vibraphone", pan: 0.45, room: 0.9, gain: -7 },
    timpani: { plays: "timpani", room: 0.5, gain: -6 },
  },
  form: [],
};
{
  // Fog. A sonar answers every two bars, and something moves under the water.
  const tick = comp("1.2.3.2.", { range: ["d3", "d4"], size: 3 });
  const pad = comp("x-------", { range: ["a3", "a4"], size: 3 });
  const ping = "d6'/4 r/2. | r/1";
  const pings = [ping, ping, ping, ping].join(" | ");
  const deep = "d2/4 r r/8 d2 r/4 | r/1";
  const deeps = [deep, deep, deep, deep].join(" | ");
  const a = "Dm | Dm | Bb | Bb | Gm | Gm | A7 | A7";
  const b = "Dm | C | Bb | A7 | Gm | Dm | E7 | A7";
  const below =
    "d3/2. f3/4 | e3/4. d3/8 a2/2 | bb2/2. d3/4 | f3/4. e3/8 d3/2 | g3/2 bb3/4 a3 | g3/4. f3/8 d3/2 | c#3/2 e3/4 g3 | a3/1";
  const lookout =
    "a4/4. d5/8 f5/2 | e5/4. c5/8 g4/2 | f4/4 bb4 d5/4. f5/8 | e5/2 c#5 | d5/4. bb4/8 g4/4 bb4 | a4/4. f4/8 d4/2 | e4/4 g#4 b4 d5 | c#5/2. r/4";
  const call = "d4/2 a3 | c4/1 | bb3/2 d4 | c#4/1 | bb3/2 d4 | a3/1 | b3/2 d4 | e4/1";
  aguaAgua.form = [
    { chords: "Dm | Dm", parts: { sonar: ping, pizzicato: tick } },
    { chords: a, parts: { cello: below, pizzicato: tick, sonar: pings, timpani: deeps } },
    { chords: b, parts: { clarinet: lookout, strings: pad, pizzicato: tick, timpani: deeps } },
    {
      chords: a,
      parts: {
        cello: below,
        horns: "r/1 | a3/2 d4 | r/1 | f4/2 d4 | r/1 | d4/2 bb3 | c#4/1 | e4",
        pizzicato: tick,
        sonar: pings,
        strings: pad,
        timpani: deeps,
      },
    },
    {
      chords: b,
      slowing: 1,
      parts: { clarinet: lookout, horns: call, strings: pad, pizzicato: tick, timpani: deeps },
    },
    landing("Dm", { cello: "d2/1", strings: pad, sonar: "d6'/4 r/2.", timpani: "d2/1" }),
  ];
}

const cartaDeNavegar: Song = {
  title: "Carta de navegar",
  tempo: 132,
  bar: 3,
  band: {
    horns: { plays: "horns", pan: -0.15, room: 0.55 },
    trumpet: { plays: "trumpet", pan: 0.2, room: 0.55, gain: -2 },
    violins: { plays: "strings", pan: 0.25, room: 0.5 },
    ostinato: { plays: "cello", pan: 0.05, room: 0.4, gain: -5 },
    harp: { plays: "harp", pan: -0.35, room: 0.45 },
    bass: { plays: "doubleBass", room: 0.35 },
    kit: { plays: "orchestraKit", room: 0.5 },
  },
  form: [],
};
{
  const waves = comp("123432", { range: ["g3", "b4"], size: 4 });
  const saw = comp("1.1121", { range: ["g2", "e3"], size: 2 });
  const low = bass("R-----");
  const pad = comp("x-----", { range: ["b3", "b4"], size: 3 });
  const kit = drums({
    snare: "x.oxxo",
    kick: "x.....",
    crash: "o..... | ...... | ...... | ......",
  });
  const a = "G | D/F# | Em | C | G/B | C | D | D";
  const a2 = "G | D/F# | Em | C | G/B | D7 | G | G";
  const b = "Eb | Bb/D | Cm | G | Eb | Bb/D | Am7 | D7";
  const open =
    "d4/2 g4/4 | a4/4. b4/8 a4/4 | g4/2 b4/4 | e5/4. d5/8 c5/4 | d5/2 b4/4 | c5/4. b4/8 g4/4 | a4/2. | a4/2 r/4";
  const open2 =
    "d5/2 b4/4 | a4/4. b4/8 d5/4 | e5/2 g5/4 | e5/4. d5/8 c5/4 | b4/2 d5/4 | c5/4. b4/8 a4/4 | g4/2. | g4/2 r/4";
  const far =
    "g5/2 eb5/4 | f5/4. eb5/8 d5/4 | eb5/4 g5 c6 | b5/4. a5/8 g5/4 | bb5/2 g5/4 | f5/4 d5 bb4 | c5/4. d5/8 e5/4 | f#5/2 a5/4";
  const rhythm = { harp: waves, bass: low };
  cartaDeNavegar.form = [
    { chords: "G | D/F# | Em | C", parts: { harp: waves, ostinato: saw } },
    { chords: a, parts: { horns: open, ostinato: saw, ...rhythm } },
    { chords: a2, parts: { horns: open2, violins: pad, ostinato: saw, kit, ...rhythm } },
    { chords: b, parts: { violins: far, ostinato: saw, ...rhythm } },
    { chords: a, parts: { trumpet: open, violins: pad, ostinato: saw, kit, ...rhythm } },
    {
      chords: a2,
      parts: {
        trumpet: open2,
        horns: "b3/2. | d4 | b3 | c4 | d4 | c4 | b3 | b3",
        violins: pad,
        ostinato: saw,
        kit,
        ...rhythm,
      },
    },
    {
      chords: b,
      parts: {
        violins: duet(far, "C minor"),
        horns: "eb4/2. | d4 | c4 | b3 | bb3 | d4 | c4 | c4",
        ...rhythm,
      },
    },
    {
      chords: a2,
      slowing: 2,
      parts: {
        trumpet: open2,
        horns: duet(open2, "G major"),
        violins: pad,
        ostinato: saw,
        kit,
        ...rhythm,
      },
    },
    landing("G", {
      horns: "g4&b3/2.",
      trumpet: "d5/2.",
      violins: pad,
      harp: comp("x-----", { size: 6, range: ["g2", "g5"], ring: true }),
      bass: low,
      kit: drums({ crash: "x.....", kick: "X.....", snare: "xxX..." }),
    }),
  ];
}

export default {
  "a-toda-vela": aTodaVela,
  "agua-agua": aguaAgua,
  "carta-de-navegar": cartaDeNavegar,
} satisfies Record<string, Song>;
