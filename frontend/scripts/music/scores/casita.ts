/** Casita robada: a children's game about nice neighbours who steal. Ukulele, music box, tiptoes. */
import { bass, comp, drums, duet, landing, type Song } from "../score.ts";

const miCasita: Song = {
  title: "Mi casita",
  tempo: 112,
  bar: 4,
  swing: 0.6,
  band: {
    ocarina: { plays: "ocarina", pan: 0.15, room: 0.4, gain: -1 },
    bells: { plays: "glockenspiel", pan: 0.35, room: 0.45, gain: -4 },
    ukulele: { plays: "ukulele", pan: -0.3, room: 0.25, gain: 1.5 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "brushes", room: 0.3 },
  },
  form: [],
};
{
  const strum = comp("x.xu.uxu", { range: ["g4", "a5"], size: 4 });
  const low = bass("R-..5-..");
  const kit = drums({ kick: "x...x...", clap: "..o...o.", shaker: "xoxoxoxo" });
  const a = "C | Am | F | G7 | C | Am | F G7 | C";
  const b = "F | C | G7 | C | F | C | D7 | G7";
  const door =
    "g4/4 c5 e5/8 d5 c5/4 | e5/4. d5/8 c5/4 a4 | a4/8 c5 f5 e5 d5/4 c5 | b4/8 c5 d5/4 g4/2 | g4/4 c5 e5/8 f5 g5/4 | a5/4. g5/8 e5/4 c5 | f5/8 e5 d5 c5 b4/4 d5 | c5/2 r/2";
  const roof =
    "a5/4 f5 c5/8 d5 f5/4 | g5/4 e5 c5/2 | b4/8 d5 f5 d5 g5/4 f5 | e5/8 f5 e5 d5 c5/2 | a5/8 g5 f5 a5 c6/4 a5 | g5/8 f5 e5 g5 e5/4 c5 | d5/8 e5 f#5 a5 f#5/4 d5 | g5/2 r/2";
  const chime =
    "e5/4 r g5 r | c6 r a5 r | a5 r f5 r | g5 r d5 r | e5 r g5 r | c6 r a5 r | a5 f5 b5 g5 | c6/2 r";
  const rhythm = { ukulele: strum, bass: low, kit };
  miCasita.form = [
    { chords: "C | Am | F | G7", parts: { ukulele: strum } },
    { chords: a, parts: { ocarina: door, ukulele: strum, bass: low } },
    { chords: a, parts: { ocarina: door, bells: chime, ...rhythm } },
    { chords: b, parts: { ocarina: roof, ...rhythm } },
    { chords: a, parts: { bells: door, ...rhythm } },
    {
      chords: b,
      parts: {
        ocarina: roof,
        bells:
          "r/2 c6/4 a5 | r/2 g5/4 e5 | r/2 d6/4 b5 | r/2 c6/4 g5 | r/2 c6/4 a5 | r/2 g5/4 e5 | r/2 a5/4 f#5 | r/2 d6/4 b5",
        ...rhythm,
      },
    },
    { chords: a, slowing: 1, parts: { ocarina: duet(door, "C major"), bells: chime, ...rhythm } },
    landing("C", {
      ukulele: comp("x-------", { size: 4, range: ["g4", "c6"], ring: true }),
      ocarina: "c5/1",
      bells: "c6/8 e6 g6 c7 r/2",
      bass: bass("R-------"),
    }),
  ];
}

const vecinoLadron: Song = {
  title: "Vecino ladrón",
  tempo: 116,
  bar: 4,
  swing: 0.64,
  band: {
    clarinet: { plays: "clarinet", pan: 0.2, room: 0.35 },
    marimba: { plays: "marimba", pan: -0.25, room: 0.35 },
    pizzicato: { plays: "pizzicato", pan: 0.35, room: 0.35, gain: 2 },
    bass: { plays: "doubleBass", room: 0.15, gain: 1 },
    kit: { plays: "brushes", room: 0.3 },
  },
  form: [],
};
{
  const step = comp("..x...x.", { range: ["f4", "f5"], size: 3 });
  const low = bass("R.3.5.3. | R.3.5.a.");
  const kit = drums({ snare: "..x...x.", hat: "x.xox.xo", rim: "......o. | ..o..o.." });
  const a = "Dm | Dm | Gm | A7 | Dm | Bb7 | A7 | Dm";
  const b = "Gm | Gm | Dm | Dm | E7 | E7 | A7 | A7";
  const tiptoe =
    "d4'/4 f4' a4' f4' | g#4/8 a4 r d5 r a4 f4/4 | g4'/4 bb4' d5' bb4' | c#5/8 d5 r e5 r c#5 a4/4 | f5/8 e5 d5 a4 r f4 a4/4 | ab4/8 bb4 r d5 r f5 d5/4 | c#5/8 e5 g5 e5 bb4 a4 g4 e4 | d4'/4 a4' d4/2";
  const caught =
    "g5/4. f5/8 d5/4 bb4 | g4/8 bb4 d5 g5 r/2 | f5/4. e5/8 d5/4 a4 | f4/8 a4 d5 f5 r/2 | e5/4. d5/8 b4/4 g#4 | e4/8 g#4 b4 d5 r/2 | c#5/8 e5 g5 bb5 a5/4 e5 | c#5'/4 a4' r/2";
  const steps =
    "d3'/4 a3' d4' a3' | d3' a3' d4' a3' | g3' d4' g4' d4' | a3' e4' g4' e4' | d3' a3' d4' a3' | bb3' f4' ab4' f4' | a3' e4' g4' e4' | d4' a3' d3/2";
  const rhythm = { pizzicato: step, bass: low, kit };
  vecinoLadron.form = [
    {
      chords: "Dm | Dm | A7 | Dm",
      parts: { bass: low, kit: drums({ hat: "..x...x.", rim: "......o." }) },
    },
    { chords: a, parts: { marimba: tiptoe, ...rhythm } },
    { chords: a, parts: { clarinet: tiptoe, marimba: steps, ...rhythm } },
    {
      chords: b,
      parts: {
        clarinet: caught,
        marimba:
          "r/2 bb4'/8 d5' g5' d5' | r/1 | r/2 a4'/8 d5' f5' d5' | r/1 | r/2 g#4'/8 b4' e5' b4' | r/1 | r/2 g4'/8 c#5' e5' c#5' | a4'/4 c#5' e5' g5'",
        ...rhythm,
      },
    },
    { chords: a, parts: { marimba: duet(tiptoe, "D harmonic"), ...rhythm } },
    {
      chords: b,
      parts: {
        clarinet: caught,
        pizzicato: comp("x.x.x.x.", { size: 3, range: ["f4", "f5"] }),
        bass: low,
        kit,
      },
    },
    { chords: a, slowing: 1, parts: { clarinet: tiptoe, marimba: steps, ...rhythm } },
    landing("Dm", {
      clarinet: "d5'/4 a4' d4/2",
      marimba: "f4'/4 e4' d4/2",
      pizzicato: comp("x.x.x..."),
      bass: bass("R.5.R---"),
      kit: drums({ snare: "x.x.X...", kick: "....X..." }),
    }),
  ];
}

const cartaPorCarta: Song = {
  title: "Carta por carta",
  tempo: 126,
  bar: 3,
  band: {
    box: { plays: "musicBox", pan: 0.1, room: 0.5 },
    celesta: { plays: "celesta", pan: 0.3, room: 0.45, gain: -4 },
    strings: { plays: "strings", pan: -0.15, room: 0.55 },
    harp: { plays: "harp", pan: -0.3, room: 0.4 },
    bass: { plays: "doubleBass", room: 0.25 },
  },
  form: [],
};
{
  const turn = comp("1.2.3.", { range: ["g3", "g4"], size: 3, ring: true });
  const low = bass("R-----");
  const pad = comp("x-----", { range: ["d3", "d4"], size: 3 });
  const a = "G | D/F# | Em | Bm | C | G/B | Am | D7";
  const a2 = "G | D/F# | Em | Bm | C | D7 | G | G";
  const b = "Em | Bm | C | G | Am | Em | A7 | D7";
  const wind =
    "d5/4 g5 b5 | a5/2 f#5/4 | g5/4 e5 b4 | d5/2 f#5/4 | e5/4 c5 g4 | b4/2 d5/4 | c5/4 b4/8 a4 b4/4 | a4/2.";
  const wind2 =
    "d5/4 g5 b5 | a5/2 d5/4 | e5/4 g5 b5 | f#5/2 d5/4 | e5/4 g5 c6 | b5/8 a5 f#5/4 a5 | g5/2. | r/2.";
  const lullaby =
    "b5/4. a5/8 g5/4 | f#5/2 d5/4 | e5/4. f#5/8 g5/4 | d5/2 b4/4 | c5/4 e5 a5 | g5/2 b4/4 | c#5/4 e5 g5 | f#5/2.";
  cartaPorCarta.form = [
    { chords: "G | D/F# | Em | D7", parts: { harp: turn } },
    { chords: a, parts: { box: wind, harp: turn } },
    { chords: a2, parts: { box: wind2, harp: turn, bass: low } },
    { chords: b, parts: { celesta: lullaby, strings: pad, harp: turn, bass: low } },
    {
      chords: a,
      parts: {
        box: wind,
        celesta: "r/2. | r/4 d5 a5 | r/2. | r/4 b4 f#5 | r/2. | r/4 g4 d5 | r/2. | r/4 f#4 c5",
        harp: turn,
        bass: low,
      },
    },
    { chords: b, parts: { box: lullaby, strings: pad, harp: turn, bass: low } },
    {
      chords: a2,
      slowing: 3,
      parts: { box: duet(wind2, "G major"), strings: pad, harp: turn, bass: low },
    },
    landing("G", {
      harp: comp("x-----", { size: 6, range: ["g2", "g4"], ring: true }),
      box: "g5/2.",
      strings: pad,
      bass: low,
    }),
  ];
}

export default {
  "mi-casita": miCasita,
  "vecino-ladron": vecinoLadron,
  "carta-por-carta": cartaPorCarta,
} satisfies Record<string, Song>;
