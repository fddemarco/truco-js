/** Burako: a long table, the whole family and a wooden rack each. Chamamé, a choro for its Brazilian cousin, a Sunday tune. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const canastaPura: Song = {
  title: "Canasta pura",
  tempo: 160,
  bar: 3,
  band: {
    accordion: { plays: "accordion", pan: 0.15, room: 0.35 },
    violin: { plays: "fiddle", pan: -0.25, room: 0.45 },
    guitar: { plays: "guitar", pan: 0.35, room: 0.25, gain: 1 },
    second: { plays: "steelGuitar", pan: -0.4, room: 0.25, gain: -1 },
    bass: { plays: "doubleBass", room: 0.15 },
  },
  form: [],
};
{
  // Chamamé: the bass walks in three while the guitar's strum swings in six.
  const strum = comp("x.xxux", { range: ["g3", "g4"], size: 4 });
  const pluck = comp("B.x.x.", { range: ["d3", "d4"], size: 3 });
  const low = bass("R.3.5. | R.5.a.");
  const a = "G | G | D7 | D7 | D7 | D7 | G | G | G | G7 | C | C | G | D7 | G | G";
  const b = "C | C | G | G | D7 | D7 | G | G7 | C | C | G | E7 | A7 | D7 | G | G";
  const pure =
    "r/8 d5 g5 b5 a5 g5 | b5/4. g5/8 d5/4 | r/8 f#5 a5 c6 b5 a5 | c6/4. a5/8 f#5/4 | r/8 d5 f#5 a5 g5 f#5 | a5/4. f#5/8 c5/4 | r/8 b4 d5 g5 f#5 e5 | d5/2. | r/8 d5 g5 b5 a5 g5 | b5/4. g5/8 f5/4 | e5/8 g5 c6 b5 a5 g5 | e5/2. | r/8 d5 g5 b5 d6 b5 | a5/8 c6 a5 f#5 e5 d5 | g5/4 b5 d5 | g5/4 r/2";
  const river =
    "g5/2 e5/4 | c5/2. | d5/2 b4/4 | g4/2. | a4/4 c5 f#5 | a5/2 f#5/4 | g5/2. | f5/2 d5/4 | e5/2 g5/4 | c6/2. | b5/2 d5/4 | g#5/2 e5/4 | g5/4 e5 c#5 | f#5/4 d5 c5 | b4/2. | r";
  const answer =
    "r/2. | r/8 c5 e5 g5 e5 c5 | r/2. | r/8 b4 d5 g5 d5 b4 | r/2. | r/8 c5 d5 f#5 a5 f#5 | r/2. | b5/8 a5 g5 f5 d5 b4 | r/2. | r/8 e5 g5 c6 g5 e5 | r/2. | r/8 b4 d5 e5 g#5 b5 | r/2. | r | r/8 d5 g5 b5 a5 g5 | d5/4 r/2";
  const rhythm = { guitar: strum, second: pluck, bass: low };
  canastaPura.form = [
    { chords: "G | D7 | G | D7", parts: { guitar: strum, second: pluck } },
    { chords: a, parts: { accordion: duet(pure, "G major"), ...rhythm } },
    { chords: b, parts: { violin: river, accordion: answer, ...rhythm } },
    { chords: a, parts: { violin: pure, ...rhythm } },
    { chords: b, parts: { accordion: duet(river, "G major"), ...rhythm } },
    { chords: a, slowing: 2, parts: { accordion: duet(pure, "G major"), ...rhythm } },
    landing("G", {
      accordion: "b4&d5&g5/2.",
      violin: "d5/2.",
      guitar: comp("x-----", { size: 5, range: ["g2", "g4"], ring: true }),
      bass: bass("R-----"),
    }),
  ];
}

const meVoyAlMuerto: Song = {
  title: "Me voy al muerto",
  tempo: 88,
  bar: 4,
  band: {
    flute: { plays: "flute", pan: 0.15, room: 0.35 },
    clarinet: { plays: "clarinet", pan: -0.2, room: 0.35 },
    mandolin: { plays: "mandolin", pan: 0.3, room: 0.25 },
    cavaquinho: { plays: "ukulele", pan: 0.4, room: 0.2 },
    guitar: { plays: "guitar", pan: -0.35, room: 0.25, gain: 1 },
    bass: { plays: "doubleBass", room: 0.15 },
    pandeiro: { plays: "kit", room: 0.25, gain: -1 },
  },
  form: [],
};
{
  // Choro: burako's cousin is Brazilian. The cavaquinho pulls ahead and the pandeiro never stops.
  const cavaco = comp("x.xx.x.xx.xx.x.x", { range: ["d4", "e5"], size: 3 });
  const seven = comp("B.1.2.3.F.1.2.3.", { range: ["a3", "a4"], size: 3 });
  const low = bass("R---5---R---5-a-");
  const kit = drums({
    tambourine: "xoxoxoxoxoxoxoxo",
    congaLow: "o...x...o...x...",
    shaker: "..x...x...x...x.",
  });
  const a = "Am | E7 | Am | A7 | Dm | Am | B7 E7 | Am";
  const b = "C | A7 | Dm | G7 | C | A7 D7 | G7 | C E7";
  const hurry =
    "r/16 e5 a5 c6 b5 a5 e5 c5 a4/8 c5/16 e5 r a5/8 e5/16 | f5/16 e5 d5 b4 g#4 b4 d5 f5 e5/4 r | r/16 e5 a5 c6 e6 c6 a5 e5 c5/8 e5/16 a5 r c6/8 a5/16 | g5/16 a5 g5 e5 c#5 e5 g5 bb5 a5/4 r | f5/16 a5 d6 a5 f5 a5 f5 d5 a4/8 d5/16 f5 r a5/8 f5/16 | e5/16 a5 c6 a5 e5 a5 e5 c5 a4/4 c5/8 e5 | d#5/16 f#5 a5 f#5 d#5 b4 a4 b4 g#4 b4 d5 e5 g#5 e5 d5 b4 | a4/8 e5/16 c5 a4/4 r/2";
  const cousin =
    "g5/8. e5/16 c5/8 e5 g5/4. a5/8 | bb5/8. a5/16 g5/8 e5 c#5/2 | f5/8. d5/16 a4/8 d5 f5/4. g5/8 | a5/8. g5/16 f5/8 d5 b4/2 | c5/16 e5 g5 c6 b5 g5 e5 g5 c6/4. b5/8 | a5/16 g5 e5 c#5 e5 g5 a5 g5 f#5 d5 a4 c5 d5 f#5 a5 c6 | b5/8. g5/16 f5/8 d5 b4 d5 f5 g5 | e5/4 c5 g#4/8 b4 d5 e5";
  const under = "c5/2 a4 | b4/2 g#4 | c5/2 e5 | c#5/2 g4 | a4/2 f4 | c5/2 a4 | a4/2 g#4 | a4/2 r";
  const rhythm = { cavaquinho: cavaco, guitar: seven, bass: low, pandeiro: kit };
  meVoyAlMuerto.form = [
    { chords: "Am | E7", parts: { guitar: seven, pandeiro: kit } },
    { chords: a, parts: { flute: hurry, ...rhythm } },
    { chords: b, parts: { clarinet: cousin, ...rhythm } },
    { chords: a, parts: { mandolin: hurry, clarinet: under, ...rhythm } },
    { chords: b, parts: { flute: cousin, ...rhythm } },
    { chords: a, slowing: 1, parts: { flute: hurry, clarinet: under, ...rhythm } },
    landing("Am6", {
      flute: "e5/8 a5 c6 e6 a5/2",
      clarinet: "c5/1",
      guitar: comp("x-------", { size: 5, range: ["a2", "a4"], ring: true }),
      cavaquinho: comp("x-------", { size: 3, range: ["d4", "e5"] }),
      bass: bass("R-------"),
    }),
  ];
}

const domingoEnFamilia: Song = {
  title: "Domingo en familia",
  tempo: 98,
  bar: 4,
  band: {
    guitar: { plays: "cleanGuitar", pan: 0.2, room: 0.4 },
    sax: { plays: "altoSax", pan: -0.15, room: 0.45, gain: -1 },
    keys: { plays: "electricPiano", pan: -0.3, room: 0.35, gain: 1 },
    strings: { plays: "strings", room: 0.6, gain: -1 },
    strum: { plays: "steelGuitar", pan: 0.4, room: 0.25, gain: -1 },
    bass: { plays: "bassGuitar", room: 0.1 },
    kit: { plays: "kit", room: 0.3, gain: -1 },
  },
  form: [],
};
{
  // The radio in the kitchen, some time in the eighties, when every house had a box of these tiles.
  const keys = comp("x--x--x-", { range: ["a3", "b4"], size: 4 });
  const strum = comp("x.xux.xu", { range: ["d3", "f#4"], size: 4 });
  const low = bass("R--RR-5-");
  const pad = comp("x-------", { range: ["d4", "e5"], size: 3 });
  const kit = drums({ kick: "x..xx...", rim: "..x...x.", hat: "xoxoxoxo", shaker: "oxoxoxox" });
  const a = "Dmaj7 | Bm7 | Em7 | A7sus4 A7 | F#m7 | Bm7 | Em7 A7 | Dmaj7";
  const b = "Gmaj7 | F#m7 | Em7 | Dmaj7 | Gmaj7 | F#7 | Bm7 | A7sus4 A7";
  const tray =
    "r/8 f#5 a5 f#5 e5/4 d5 | f#5/4. d5/8 b4/2 | r/8 g5 b5 g5 f#5/4 e5 | e5/4. d5/8 c#5/4 a4 | r/8 a4 c#5 e5 a5/4 f#5 | f#5/4. d5/8 a5/2 | g5/8 f#5 e5 d5 c#5 e5 g5 e5 | f#5/2. r/4";
  const tray2 =
    "r/8 f#5 a5 f#5 e5/4 d5 | f#5/4. d5/8 b4/2 | r/8 g5 b5 g5 f#5/4 e5 | e5/4. d5/8 c#5/4 a4 | r/8 a4 c#5 e5 a5/4 c#6 | b5/4. a5/8 f#5/2 | g5/8 b5 g5 e5 c#5 e5 a4 c#5 | d5/2. r/4";
  const window =
    "b5/4. a5/8 g5/4 f#5 | a5/4. e5/8 c#5/2 | g5/4. f#5/8 e5/4 d5 | f#5/2 a4 | b4/8 d5 f#5 g5 b5/4 a5 | a#5/4. f#5/8 e5/4 c#5 | d5/4. f#5/8 b5/4 a5 | g5/2 e5/4 c#5";
  const rhythm = { keys, strum, bass: low, kit };
  domingoEnFamilia.form = [
    {
      chords: "Dmaj7 | Gmaj7 | Dmaj7 | A7sus4 A7",
      parts: { keys, strum, kit: drums({ hat: "xoxoxoxo" }) },
    },
    { chords: a, parts: { guitar: tray, ...rhythm } },
    { chords: a, parts: { guitar: tray2, strings: pad, ...rhythm } },
    { chords: b, parts: { sax: window, strings: pad, ...rhythm } },
    { chords: a, slowing: 1, parts: { sax: duet(tray2, "D major"), strings: pad, ...rhythm } },
    landing("Dmaj9", {
      keys: comp("x-------", { size: 5, range: ["f#3", "f#5"] }),
      guitar: "r/8 a4 d5 f#5 a5/2",
      strings: pad,
      bass: bass("R-------"),
      kit: drums({ ride: "x......." }),
    }),
  ];
}

export default {
  "canasta-pura": canastaPura,
  "me-voy-al-muerto": meVoyAlMuerto,
  "domingo-en-familia": domingoEnFamilia,
} satisfies Record<string, Song>;
