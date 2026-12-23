/** Ludo: it left India as pachisi and is played everywhere. A ska to run from, a sitar, and West African guitars. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const teComi: Song = {
  title: "Te comí",
  tempo: 152,
  bar: 4,
  band: {
    trumpet: { plays: "trumpet", pan: 0.2, room: 0.35, gain: -1 },
    sax: { plays: "tenorSax", pan: -0.2, room: 0.35 },
    trombone: { plays: "trombone", pan: 0.35, room: 0.35, gain: -1 },
    organ: { plays: "organ", pan: -0.35, room: 0.25 },
    guitar: { plays: "cleanGuitar", pan: 0.4, room: 0.15, gain: 1 },
    bass: { plays: "bassGuitar", room: 0.1, gain: 1 },
    kit: { plays: "kit", room: 0.25 },
  },
  form: [],
};
{
  // Ska: everything that isn't the bass falls between the beats.
  const chop = comp(".x.x.x.x", { range: ["d4", "d5"], size: 3 });
  const bubble = comp(".x.x.x.x", { range: ["f3", "f4"], size: 3 });
  const low = bass("R-3-5-6- | R-5-3-a-");
  const kit = drums({ kick: "..x...x.", rim: "..x...x.", hat: "xxxxxxxx", tambourine: ".o.o.o.o" });
  const a = "Bb | Bb | Eb | F7 | Bb | Gm | Cm F7 | Bb";
  const b = "Gm | D7 | Gm | D7 | Eb | Bb | C7 | F7";
  const run =
    "bb4/8 d5 f5 d5 g5/4 f5 | d5/8 f5 r d5 bb4/2 | eb5/8 g5 bb5 g5 c6/4 bb5 | a5/8 f5 r eb5 c5/2 | bb4/8 d5 f5 d5 g5/4 f5 | bb5/8 a5 g5 f5 d5/2 | eb5/8 g5 f5 eb5 a4 c5 eb5 c5 | bb4'/4 bb4' r/2";
  const behind =
    "g4/4. bb4/8 d5/4 g5 | f#5/4. d5/8 a4/2 | bb4/4. d5/8 g5/4 bb5 | a5/4. f#5/8 d5/2 | g5/8 eb5 bb4 eb5 g5/4 bb5 | f5/8 d5 bb4 d5 f5/2 | e5/8 g5 bb5 g5 e5/4 c5 | eb5/8 f5 a5 c6 f5/2";
  const stabs =
    "r/2 r/8 d4' d4'/4 | r/1 | r/2 r/8 eb4' eb4'/4 | r/1 | r/2 r/8 d4' d4'/4 | r/1 | r | bb3'/4 bb3' r/2";
  const rhythm = { organ: bubble, guitar: chop, bass: low, kit };
  teComi.form = [
    { chords: "Bb | Gm | Cm | F7", parts: rhythm },
    { chords: a, parts: { trumpet: run, ...rhythm } },
    { chords: a, parts: { trumpet: duet(run, "Bb major"), trombone: stabs, ...rhythm } },
    { chords: b, parts: { sax: behind, ...rhythm } },
    { chords: a, parts: { sax: run, trombone: stabs, ...rhythm } },
    {
      chords: b,
      parts: { trumpet: behind, trombone: "d4/1 | c4 | bb3 | a3 | g3 | bb3 | c4 | a3", ...rhythm },
    },
    {
      chords: a,
      parts: {
        trumpet: duet(run, "Bb major"),
        sax: "d4/1 | f4 | g4 | eb4 | d4 | bb3 | c4 | d4",
        trombone: stabs,
        ...rhythm,
      },
    },
    landing("Bb6", {
      trumpet: "bb5'/4 r d5/2",
      sax: "f4'/4 r g4/2",
      trombone: "d4'/4 r bb3/2",
      organ: comp("x...x---", { range: ["f3", "f4"], size: 3 }),
      bass: bass("R...R---"),
      kit: drums({ kick: "X...X...", crash: "....x...", snare: "x.xxX..." }),
    }),
  ];
}

const pachisi: Song = {
  title: "Pachisi",
  tempo: 108,
  bar: 4,
  loose: true,
  band: {
    sitar: { plays: "sitar", pan: 0.2, room: 0.4, gain: 1 },
    flute: { plays: "flute", pan: -0.2, room: 0.5 },
    harmonium: { plays: "accordion", pan: -0.35, room: 0.35, gain: -2 },
    strings: { plays: "strings", pan: 0.1, room: 0.55, gain: -2 },
    bass: { plays: "fretless", room: 0.15 },
    tabla: { plays: "roomKit", room: 0.3, gain: 2 },
  },
  form: [],
};
{
  // Keherwa, eight beats on the tabla: the low drum on one, and a turn to come back to it.
  const drone = comp("x-------x-----x-", { range: ["d4", "d5"], size: 2 });
  const low = bass("R-----5-R---5---");
  const tabla = drums({
    congaLow: "X.....x.x.......",
    bongoHigh: "..x.x.....x.x.xx",
    congaMute: "x...x.o.x.o.x...",
    tambourine: "....o.......o...",
  });
  const a = "D | D | C | D | G | D | C | D";
  const b = "G | D | Em | A | G | D | C | D";
  const palace =
    "d5/8 e5 f#5 a5 g5/16 f#5 e5/8 f#5/4 | a4/8 d5 e5 f#5 d5/2 | c5/8 e5 g5 a5 g5/16 e5 d5/8 e5/4 | f#5/8 e5 d5 c5 d5/2 | b5/8 a5 g5 a5 b5/16 a5 g5/8 d5/4 | f#5/8 a5 d5 f#5 a5/2 | g5/16 a5 g5 e5 c5/8 e5 g5 e5 d5 c5 | d5/8 a4 c5 a4 d5/4 r";
  const court =
    "b5/4. a5/8 g5/4 d5 | f#5/4. a5/8 d5/2 | g5/4. f#5/8 e5/4 b4 | c#5/4 e5 a5/2 | b5/8 d6 b5 a5 g5/4 b5 | a5/4. f#5/8 d5/2 | e5/8 g5 c5 e5 g5/4 e5 | d5/2. r/4";
  const reply =
    "r/1 | r/8 a4 d5/16 e5 f#5 e5 d5/4 a4 | r/1 | r/8 e5 a5/16 g5 e5 c#5 a4/2 | r/1 | r/8 a4 d5/16 e5 f#5 a5 f#5/4 d5 | r/1 | r/8 a4 c5/16 a4 c5 e5 d5/2";
  const pad = comp("x-------", { range: ["d4", "d5"], size: 3 });
  const rhythm = { harmonium: drone, bass: low, tabla };
  pachisi.form = [
    {
      chords: "D | C | D",
      parts: {
        sitar: "d4/8 a4 d5 e5 f#5/2 | e5/8 d5 c5 g4 c5/2 | d5/8 a4 c5 a4 d5/2",
        harmonium: drone,
      },
    },
    { chords: a, parts: { sitar: palace, ...rhythm } },
    { chords: b, parts: { flute: court, sitar: reply, ...rhythm } },
    { chords: a, parts: { flute: palace, strings: pad, ...rhythm } },
    { chords: b, parts: { flute: court, sitar: reply, strings: pad, ...rhythm } },
    {
      chords: a,
      slowing: 1,
      parts: {
        sitar: palace,
        flute: "f#5/1 | a5 | g5 | f#5 | d5 | f#5 | e5 | d5",
        strings: pad,
        ...rhythm,
      },
    },
    landing("D", {
      sitar: "d5/16 a4 f#4 a4 d4/2.",
      flute: "a5/1",
      harmonium: comp("x-------", { range: ["d4", "d5"], size: 3 }),
      bass: bass("R-------"),
      tabla: drums({ congaLow: "X.......", bongoHigh: "x......." }),
    }),
  ];
}

const cuatroColores: Song = {
  title: "Cuatro colores",
  tempo: 116,
  bar: 4,
  band: {
    lead: { plays: "cleanGuitar", pan: 0.25, room: 0.3 },
    weave: { plays: "jazzGuitar", pan: -0.35, room: 0.25, gain: 1 },
    trumpet: { plays: "trumpet", pan: 0.1, room: 0.4, gain: -1 },
    sax: { plays: "altoSax", pan: -0.15, room: 0.4, gain: -1 },
    bass: { plays: "bassGuitar", room: 0.1, gain: 1 },
    kit: { plays: "kit", room: 0.25 },
  },
  form: [],
};
{
  // Highlife: two guitars that finish each other's sentences over the bell.
  const weave = comp("1..23.2.1..23.2.", { range: ["e4", "e5"], size: 3 });
  const low = bass("R-..5-6-R---5-a-");
  const kit = drums({
    kick: "x...x...x...x...",
    rim: "x..x..x...x.x...",
    hat: "x.xxx.xxx.xxx.xx",
    cowbell: "o.o.oo.o.o.oo.o.",
    congaHigh: "......x.......xx",
  });
  const a = "C | F | C | G7 | C | F | G7 | C";
  const b = "F | G7 | C | Am | F | G7 | C | G7";
  const yellow =
    "e5/8 g5 e5 c5 d5 e5 g5/4 | a5/8 g5 f5 a5 c6/4 a5 | g5/8 e5 c5 e5 g5 e5 d5 c5 | d5/8 b4 d5 g5 d5/2 | e5/8 g5 e5 c5 d5 e5 g5/4 | a5/8 c6 a5 f5 a5/4 f5 | g5/8 f5 d5 b4 d5 f5 e5 d5 | c5/4 e5/8 d5 c5/4 r";
  const red =
    "a5/4. a5/8 g5/4 f5 | g5/4. d5/8 b4/2 | e5/4. e5/8 d5/4 c5 | e5/4 c5 a4/2 | a4/8 c5 f5 a5 c6/4 a5 | b5/8 g5 d5 g5 b5/2 | c6/8 g5 e5 g5 c6/4 g5 | b5/4 g5/8 f5 d5/4 r";
  const rhythm = { weave, bass: low, kit };
  cuatroColores.form = [
    { chords: "C | F | G7 | C", parts: { weave, kit: drums({ rim: "x..x..x...x.x..." }) } },
    { chords: a, parts: { lead: yellow, ...rhythm } },
    { chords: a, parts: { lead: duet(yellow, "C major"), ...rhythm } },
    {
      chords: b,
      parts: { trumpet: red, sax: "c5/1 | b4 | g4 | c5 | a4 | b4 | g4 | b4", ...rhythm },
    },
    { chords: a, parts: { sax: yellow, ...rhythm } },
    { chords: b, parts: { trumpet: duet(red, "C major"), ...rhythm } },
    {
      chords: a,
      slowing: 1,
      parts: {
        lead: duet(yellow, "C major"),
        sax: "g4/1 | a4 | g4 | b4 | g4 | c5 | b4 | g4",
        ...rhythm,
      },
    },
    landing("C6", {
      lead: "c6/8 g5 e5 g5 c5/2",
      weave: comp("x-------", { range: ["c4", "e5"], size: 4 }),
      trumpet: "g5/1",
      sax: "e5/1",
      bass: bass("R-------"),
      kit: drums({ kick: "X.......", crash: "x......." }),
    }),
  ];
}

export default {
  "te-comi": teComi,
  pachisi,
  "cuatro-colores": cuatroColores,
} satisfies Record<string, Song>;
