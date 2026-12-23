/** Dominó: tiles slammed on a table in a Caribbean square. Merengue, bachata and steel drums. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const dobleSeis: Song = {
  title: "Doble seis",
  tempo: 134,
  bar: 4,
  band: {
    accordion: { plays: "accordion", pan: 0.2, room: 0.3 },
    sax: { plays: "altoSax", pan: -0.25, room: 0.35, gain: -1.5 },
    piano: { plays: "piano", pan: -0.35, room: 0.25, gain: 1 },
    bass: { plays: "bassGuitar", room: 0.1, gain: 1 },
    kit: { plays: "kit", room: 0.25, gain: 2 },
  },
  form: [],
};
{
  // Merengue: güira without rest, and the tambora's roll into every bar.
  const chop = comp("x.xx.xx.", { range: ["b3", "a4"], size: 3 });
  const low = bass("R---5---");
  const kit = drums({
    cabasa: "xoooxoxoxoooxoxo",
    kick: "x...x...x...x...",
    congaMute: "..x...x...x.....",
    congaLow: "............xxxx",
    timbaleHigh: "................ | ..........x.x.xx",
  });
  const a = "G | G | D7 | D7 | D7 | D7 | G | G";
  const b = "Em | Am | D7 | G | C | G | D7 | G";
  const shuffleUp =
    "d5/8 b4 d5 g5 r g5 f#5 g5 | b5/8 g5 d5 b4 r/2 | c5/8 a4 c5 f#5 r f#5 e5 f#5 | a5/8 f#5 d5 c5 r/2 | f#5/16 g5 f#5 e5 d5/8 c5 a4 c5 d5 f#5 | a5/16 b5 a5 g5 f#5/8 d5 c5 a4 f#4/4 | g4/8 b4 d5 g5 b5 g5 d5 b4 | g4/4 b4/8 d5 g5/4 r";
  const slam =
    "g5/4 e5/8 b4 r e5 g5/4 | e5/4 c5/8 a4 r c5 e5/4 | f#5/4 d5/8 a4 r d5 f#5/4 | g5/8 f#5 g5 b5 g5/2 | e5/8 g5 c6 g5 e5 g5 e5 c5 | d5/8 g5 b5 g5 d5 g5 d5 b4 | c5/8 d5 f#5 a5 c6 a5 f#5 d5 | g5/4 r/2.";
  const jaleo =
    "g4/8 d4 g4 b4 r b4 a4 g4 | g4 d4 g4 b4 r b4 a4 g4 | f#4 d4 f#4 a4 r c5 a4 f#4 | f#4 d4 f#4 a4 r c5 a4 f#4 | a4 f#4 a4 c5 r d5 c5 a4 | a4 f#4 a4 c5 r d5 c5 a4 | b4 g4 b4 d5 r d5 b4 g4 | g4/4 r/2.";
  const rhythm = { piano: chop, bass: low, kit };
  dobleSeis.form = [
    {
      chords: "G | D7 | D7 | G",
      parts: {
        ...rhythm,
        accordion:
          "g4&b4&d5'/8 r g4&b4&d5' g4&b4&d5' r/2 | f#4&a4&d5'/8 r f#4&a4&d5' f#4&a4&d5' r/2 | f#4&a4&c5'/8 r f#4&a4&c5' f#4&a4&c5' r/2 | g4&b4&d5'/8 r g4&b4&d5' g4&b4&d5' r/2",
      },
    },
    { chords: a, parts: { accordion: shuffleUp, ...rhythm } },
    { chords: a, parts: { accordion: shuffleUp, sax: jaleo, ...rhythm } },
    { chords: b, parts: { sax: slam, ...rhythm } },
    { chords: a, parts: { sax: duet(jaleo, "G major"), ...rhythm } },
    { chords: b, parts: { accordion: duet(slam, "G major"), ...rhythm } },
    { chords: a, parts: { accordion: duet(shuffleUp, "G major"), sax: jaleo, ...rhythm } },
    landing("G", {
      accordion: "g4&b4&d5'/8 r g4&b4&d5' g4&b4&d5&g5' r/2",
      sax: "g4'/8 r b4' d5' r/2",
      piano: comp("x.xx...."),
      bass: bass("R.RR...."),
      kit: drums({ kick: "x.xX....", congaLow: "x.xX....", crash: "...o...." }),
    }),
  ];
}

const laTranca: Song = {
  title: "La tranca",
  tempo: 126,
  bar: 4,
  band: {
    requinto: { plays: "cleanGuitar", pan: 0.2, room: 0.4 },
    lead: { plays: "guitar", pan: 0.05, room: 0.4 },
    segunda: { plays: "steelGuitar", pan: -0.35, room: 0.25 },
    bass: { plays: "bassGuitar", room: 0.1, gain: 1 },
    kit: { plays: "kit", room: 0.3, gain: 2 },
  },
  form: [],
};
{
  // Bachata: the fourth beat is the one that counts.
  const strum = comp("x.xux.X.", { range: ["e3", "e4"], size: 4 });
  const low = bass("R--R5-R-");
  const kit = drums({
    bongoHigh: "x.oox.o.",
    bongoLow: "......X.",
    cabasa: "xoxoxoxo",
    kick: "x...x...",
  });
  const a = "Am | Am | G | G | F | F | E7 | E7";
  const b = "Dm | G7 | C | Am | Dm | E7 | Am | Am";
  const plucked =
    "a4/8 c5 e5 a5 e5 c5 e5 a5 | g5/8 e5 c5 a4 c5/4 e5 | b4/8 d5 g5 b5 g5 d5 g5 b5 | a5/8 g5 d5 b4 d5/4 g5 | a4/8 c5 f5 a5 f5 c5 f5 a5 | g5/8 f5 c5 a4 c5/4 f5 | g#4/8 b4 e5 g#5 e5 b4 d5 e5 | b4/8 g#4 e4 g#4 b4/2";
  const blocked =
    "f5/4. e5/8 d5/4 a4 | b4/4. d5/8 g5/4 f5 | e5/4. d5/8 c5/4 g4 | a4/4 c5 e5/2 | f5/4. e5/8 d5/4 f5 | e5/8 d5 b4 g#4 b4/4 d5 | c5/8 b4 a4 b4 c5 d5 e5/4 | a4/2. r/4";
  const rhythm = { segunda: strum, bass: low, kit };
  laTranca.form = [
    {
      chords: "Am | G | F | E7",
      parts: {
        requinto:
          "a4/8 c5 e5 a5 e5 c5 e5 a5 | b4/8 d5 g5 b5 g5 d5 g5 b5 | a4/8 c5 f5 a5 f5 c5 f5 a5 | g#4/8 b4 e5 g#5 e5/2",
        segunda: strum,
      },
    },
    { chords: a, parts: { requinto: plucked, ...rhythm } },
    { chords: b, parts: { lead: blocked, ...rhythm } },
    { chords: a, parts: { requinto: duet(plucked, "A harmonic"), ...rhythm } },
    {
      chords: b,
      parts: {
        lead: duet(blocked, "A minor"),
        requinto: comp("..1.2.3.", { size: 3, range: ["a4", "c6"] }),
        ...rhythm,
      },
    },
    {
      chords: a,
      slowing: 1,
      parts: { requinto: plucked, lead: "a4/1 | e4 | g4 | d4 | f4 | c4 | e4 | e4", ...rhythm },
    },
    landing("Am", {
      requinto: "a4&c5&e5&a5/1",
      segunda: comp("X-------", { size: 6, range: ["a2", "a4"], ring: true }),
      bass: bass("R-------"),
      kit: drums({ bongoLow: "X......." }),
    }),
  ];
}

const plazaAlSol: Song = {
  title: "Plaza al sol",
  tempo: 112,
  bar: 4,
  band: {
    pans: { plays: "steelDrums", pan: 0.15, room: 0.4 },
    marimba: { plays: "marimba", pan: -0.25, room: 0.35, gain: -2 },
    guitar: { plays: "cleanGuitar", pan: -0.4, room: 0.25, gain: 0 },
    bass: { plays: "bassGuitar", room: 0.1, gain: 1 },
    kit: { plays: "kit", room: 0.25, gain: 1 },
  },
  form: [],
};
{
  const skank = comp("..x...xu", { range: ["a3", "a4"], size: 3 });
  const low = bass("R..5..3. | R..5..n.");
  const kit = drums({
    kick: "x..x..x.",
    snare: "....x...",
    hat: "x.xxx.xx",
    cowbell: "x...x.x.",
    shaker: "oxoxoxox",
  });
  const a = "D | G | A7 | D | D | G | A7 | D";
  const b = "Bm | Em | A7 | D | G | D | E7 | A7";
  const sun =
    "f#5/8 r a5 f#5 r d5 f#5/4 | g5/8 r b5 g5 r d5 b4/4 | c#5/8 r e5 g5 r e5 c#5/4 | d5/8 e5 f#5 a5 f#5/2 | a5/8 r f#5 d5 r f#5 a5/4 | b5/8 r g5 d5 r g5 b5/4 | a5/8 g5 e5 c#5 r e5 g5/4 | f#5/8 e5 d5/4 r/2";
  const shade =
    "d5/4. f#5/8 b5/4 a5/8 f#5 | g5/4. e5/8 b4/2 | c#5/4. e5/8 a5/4 g5/8 e5 | f#5/4. d5/8 a4/2 | b4/8 d5 g5 b5 r g5 d5/4 | a4/8 d5 f#5 a5 r f#5 d5/4 | g#4/8 b4 e5 g#5 r e5 d5/4 | c#5/8 e5 a5/4 g5/8 e5 c#5/4";
  const under =
    "d4/8 f#4 a4 d5 a4 f#4 d4/4 | g4/8 b4 d5 g5 d5 b4 g4/4 | a4/8 c#5 e5 g5 e5 c#5 a4/4 | d4/8 f#4 a4 d5 a4 f#4 d4/4 | d4/8 f#4 a4 d5 a4 f#4 d4/4 | g4/8 b4 d5 g5 d5 b4 g4/4 | a4/8 c#5 e5 g5 e5 c#5 a4/4 | d4/8 f#4 a4 d5 r/2";
  const rhythm = { guitar: skank, bass: low, kit };
  plazaAlSol.form = [
    {
      chords: "D | G | A7 | D",
      parts: {
        guitar: skank,
        marimba:
          "d4/8 f#4 a4 d5 a4 f#4 d4/4 | g4/8 b4 d5 g5 d5 b4 g4/4 | a4/8 c#5 e5 g5 e5 c#5 a4/4 | d4/8 f#4 a4 d5 r/2",
        kit,
      },
    },
    { chords: a, parts: { pans: sun, ...rhythm } },
    { chords: a, parts: { pans: sun, marimba: under, ...rhythm } },
    { chords: b, parts: { pans: shade, ...rhythm } },
    { chords: a, parts: { marimba: sun, ...rhythm } },
    { chords: b, parts: { pans: duet(shade, "D major"), ...rhythm } },
    { chords: a, slowing: 1, parts: { pans: duet(sun, "D major"), marimba: under, ...rhythm } },
    landing("D", {
      pans: "d5&f#5&a5=/1",
      guitar: comp("x-------", { size: 4 }),
      bass: bass("R-------"),
      kit: drums({ kick: "X.......", crash: "o......." }),
    }),
  ];
}

export default {
  "doble-seis": dobleSeis,
  "la-tranca": laTranca,
  "plaza-al-sol": plazaAlSol,
} satisfies Record<string, Song>;
