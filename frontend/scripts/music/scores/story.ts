/**
 * Truco's story: what sounds under its comics, a piece for each mood of a chapter. They go round
 * while the scene lasts, so they end on a chord that leads back to their first bar, and they stay
 * soft and sparse, because somebody is reading.
 */
import { bass, comp, drums, duet, type Song } from "../score.ts";

/** Alone in a new town, at night: a piano that thinks, and a cello behind it. */
const drizzle: Song = {
  tempo: 63,
  bar: 4,
  band: {
    piano: { plays: "softPiano", pan: -0.15, room: 0.5 },
    hand: { plays: "softPiano", pan: -0.25, room: 0.5, gain: -3 },
    cello: { plays: "cello", pan: 0.25, room: 0.6, gain: -2 },
  },
  form: [],
};
{
  const drops = comp("B.1.3.2.", { size: 3, range: ["a3", "f4"], ring: true });
  const walk = "Dm | Bb | F | C | Gm | Dm | A7sus4 | A7";
  drizzle.form = [
    { chords: "Dm | Bb", parts: { hand: drops } },
    {
      chords: walk,
      parts: {
        hand: drops,
        piano:
          "a5/4. g5/8 f5/2 | r/4 d5/8 e5 f5/4 d5 | c5/2. r/4 | r/4 e5/8 f5 g5/4 e5 | d5/4. bb4/8 g4/2 | r/4 a4/8 d5 f5/4 e5 | d5/2 e5 | c#5/2. r/4",
      },
    },
    {
      chords: "Dm | Bb | F | C | Gm | A7 | Dm | A7",
      parts: {
        hand: drops,
        piano: "r/1 | r/2 f5/4 d5 | r/1 | r/2 g5/4 e5 | r/1 | r/2 e5/4 c#5 | d5/2. r/4 | r/2. a5/4",
        cello: "d3/2 f3 | f3/2. d3/4 | a3/2 c4 | g3/1 | bb3/2 d4 | c#4/2 a3 | a3/1 | a3/2. r/4",
      },
    },
  ];
}

/** The club, full and loud: an old upright piano, a fiddle and somebody tapping on the bar. */
const club: Song = {
  tempo: 116,
  bar: 4,
  band: {
    violin: { plays: "violin", pan: 0.3, room: 0.45 },
    piano: { plays: "honkyTonk", pan: -0.25, room: 0.4, gain: -2 },
    bass: { plays: "doubleBass", room: 0.2 },
    kit: { plays: "brushes", room: 0.35, gain: -2 },
  },
  form: [],
};
{
  const hand = comp("B.xF.xBx", { range: ["f3", "e4"], size: 3 });
  const low = bass("R--5--R-");
  const tap = drums({ rim: "...x..x.", shaker: "o.oxo.ox" });
  const a = "F | F | C7 | C7 | C7 | C7 | F | F";
  const b = "Bb | F | C7 | F | Bb | F | G7 | C7";
  const rhythm = { piano: hand, bass: low, kit: tap };
  club.form = [
    { chords: "F | C7", parts: rhythm },
    {
      chords: a,
      parts: {
        ...rhythm,
        violin:
          "r/8 c5 f5 g5 a5/4. g5/8 | f5/4 c5 a4/2 | r/8 c5 e5 g5 bb5/4. a5/8 | g5/2. r/4 | r/8 g5 a5 g5 e5/4 c5 | bb4/8 c5 e5 g5 e5/4 c5 | a4/8 c5 f5 a5 g5/4 f5 | f5/2. r/4",
      },
    },
    {
      chords: b,
      parts: {
        ...rhythm,
        violin: duet(
          "d5/4. f5/8 bb5/2 | a5/4 f5 c5/2 | bb4/8 c5 e5 g5 bb5/4 g5 | a5/2 f5/4 r | d5/4. f5/8 bb5/4 d5 | c5/4 f5 a5/2 | g5/8 f5 d5 b4 g4/4 b4 | c5/2. r/4",
          "F major",
        ),
      },
    },
  ];
}

/** Rock, and the chair that nobody uses: a bandoneón on its own, with a guitar that waits. */
const rock: Song = {
  tempo: 58,
  bar: 4,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.1, room: 0.55 },
    guitar: { plays: "guitar", pan: -0.3, room: 0.45, gain: -1 },
  },
  form: [],
};
{
  const pluck = comp("B...x...", { range: ["e3", "e4"], size: 3, ring: true });
  rock.form = [
    {
      chords: "Am | Dm | G7 | C | F | Bm7b5 | E7 | Am",
      parts: {
        guitar: pluck,
        bandoneon:
          "e4/4. a4/8 c5/2 | a4/4. f4/8 d4/2 | d4/4 g4 b4 d5 | c5/2. r/4 | a4/4. c5/8 f5/4 e5 | d5/2 b4 | g#4/4. b4/8 e5/4 d5 | c5/2 a4/4 r",
      },
    },
    {
      chords: "Dm | Am | E7 | Am | Dm | Am | B7 | E7",
      parts: {
        guitar: pluck,
        bandoneon:
          "f5/4. e5/8 d5/2 | c5/4. b4/8 a4/2 | b4/4 g#4 e4/2 | a4/2. r/4 | f4/4 a4 d5 f5 | e5/2 c5 | d#5/4. c5/8 b4/4 a4 | g#4/2. r/4",
      },
    },
  ];
}

/** A match that goes badly: short notes that climb, and a clock on the bar's shelf. */
const match: Song = {
  tempo: 104,
  bar: 4,
  band: {
    pizz: { plays: "pizzicato", pan: -0.2, room: 0.4 },
    clarinet: { plays: "clarinet", pan: 0.25, room: 0.45, gain: -2 },
    bass: { plays: "doubleBass", room: 0.2 },
    clock: { plays: "kit", room: 0.35, gain: -4 },
  },
  form: [],
};
{
  const step = comp("1.2.3.2.", { range: ["b3", "a4"], size: 3 });
  const low = bass("R---5---");
  const clock = drums({ blockHigh: "o...o...", blockLow: "..o...o." });
  const base = { pizz: step, bass: low, clock };
  match.form = [
    { chords: "Em | Em", parts: base },
    {
      chords: "Em | Em | C | B7 | Em | Am | B7 | Em",
      parts: {
        ...base,
        clarinet:
          "r/4 e4'/8 g4' b4/4 g4 | r/4 e4'/8 g4' c5/4 b4 | r/4 g4'/8 c5' e5/4 c5 | d#5/2 b4/4 r | r/4 e4'/8 g4' b4/4 g4 | r/4 a4'/8 c5' e5/4 c5 | b4/4 a4 f#4 d#4 | e4/2. r/4",
      },
    },
    {
      chords: "Am | Em | F#7 | B7 | Am | Em | C | B7",
      parts: {
        ...base,
        clarinet: "c5/2 a4 | b4/2 g4 | a#4/2 c#5 | b4/2. r/4 | e5/2 c5 | b4/2 e5 | g4/2 c5 | b4/1",
      },
    },
    {
      chords: "Em | Em | C | C | Am | Am | B7 | B7",
      parts: { ...base, clarinet: "r/1 | r | e4 | g4 | a4 | c5 | b4 | a4" },
    },
  ];
}

/** The bluff: nobody breathes. A held chord, and a heart. */
const silence: Song = {
  tempo: 60,
  bar: 4,
  loose: true,
  band: {
    strings: { plays: "tremolo", pan: 0.1, room: 0.6, gain: -3 },
    heart: { plays: "timpani", room: 0.4, gain: -2, octave: 0 },
    harp: { plays: "harp", pan: -0.3, room: 0.6, gain: -4 },
  },
  form: [],
};
{
  const heart = "a2/8 a2 r/4 a2/8 a2 r/4";
  const beats = Array(8).fill(heart).join(" | ");
  silence.form = [
    {
      chords: "Am | Am | F | F | Dm | Dm | E7 | E7",
      parts: {
        strings: "a3&e4/1 | a3&e4 | a3&f4 | a3&f4 | a3&d4 | a3&f4 | g#3&e4 | b3&e4",
        heart: beats,
        harp: "r/1 | r/2 e5/4 c5 | r/1 | r/2 c5/4 a4 | r/1 | r/2 f5/4 d5 | r/1 | r/2 b4/4 g#4",
      },
    },
    {
      chords: "Am | Am | F | F | Dm | Dm | E7 | E7",
      parts: {
        strings: "c4&e4/1 | c4&e4 | c4&f4 | c4&a4 | d4&a4 | d4&f4 | d4&g#4 | b3&e4",
        heart: beats,
        harp: "r/1 | r/2 a5/4 e5 | r/1 | r/2 f5/4 c5 | r/1 | r/2 a5/4 f5 | r/1 | r/2 e5/4 b4",
      },
    },
  ];
}

/** He laughs: a milonga in a major key, with everybody around the table. */
const laughter: Song = {
  tempo: 132,
  bar: 4,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.35 },
    violin: { plays: "violin", pan: 0.35, room: 0.4, gain: -1 },
    guitar: { plays: "guitar", pan: -0.3, room: 0.3 },
    bass: { plays: "doubleBass", room: 0.15 },
    kit: { plays: "brushes", room: 0.3 },
  },
  form: [],
};
{
  const milonga = comp("B.xF.xBx", { range: ["g3", "e4"], size: 3, ring: true });
  const low = bass("R--5--R-");
  const brush = drums({ rim: "...x..x.", shaker: "o.oxo.ox", kick: "x..o..x." });
  const rhythm = { guitar: milonga, bass: low, kit: brush };
  const a = "G | G | D7 | D7 | D7 | D7 | G | G";
  const b = "C | G | D7 | G | C | G | A7 | D7";
  const tune =
    "b4/8 d5 g5 b5 a5/4 g5 | d5/8 e5 d5 b4 g4/4 r | a4/8 c5 f#5 a5 g5/4 f#5 | d5/8 e5 d5 c5 a4/4 r | c5/8 d5 f#5 a5 c6/4 a5 | f#5/8 a5 g5 f#5 d5/4 c5 | b4/8 d5 g5 f#5 g5/4 d5 | g5/2 r";
  const turn =
    "e5/4. g5/8 c6/4 g5 | d5/4. g5/8 b5/2 | a5/8 g5 f#5 e5 d5/4 c5 | b4/8 d5 g5 b5 g5/2 | e5/4. g5/8 c6/4 e5 | d5/4 g5 b5 g5 | c#5/8 e5 g5 e5 c#5/4 a4 | d5/2 r";
  laughter.form = [
    { chords: a, parts: { ...rhythm, bandoneon: tune } },
    { chords: b, parts: { ...rhythm, violin: turn } },
    {
      chords: a,
      parts: {
        ...rhythm,
        bandoneon: duet(tune, "G major"),
        violin: "b4/1 | b4 | a4 | a4 | c5 | c5 | b4 | b4",
      },
    },
    { chords: b, parts: { ...rhythm, bandoneon: turn } },
  ];
}

/** The walk home under an umbrella: a slow waltz, and the piano of the first night in it. */
const master: Song = {
  tempo: 84,
  bar: 3,
  band: {
    guitar: { plays: "guitar", pan: -0.3, room: 0.4 },
    bass: { plays: "doubleBass", room: 0.2, gain: -2 },
    piano: { plays: "softPiano", pan: -0.05, room: 0.5 },
    violin: { plays: "violin", pan: 0.3, room: 0.55, gain: -2 },
  },
  form: [],
};
{
  const waltz = comp("B.x.x.", { range: ["a3", "f4"], size: 3, ring: true });
  const low = bass("R-----");
  const base = { guitar: waltz, bass: low };
  const walk = "F | C | Dm | Bb | F | Gm | C7 | F";
  master.form = [
    {
      chords: walk,
      parts: {
        ...base,
        piano:
          "a5/4. g5/8 f5/4 | g5/2 e5/4 | f5/4. e5/8 d5/4 | d5/2 r/4 | c5/4 f5 a5 | bb5/2 a5/4 | g5/4 e5 c5 | f5/2 r/4",
      },
    },
    {
      chords: "Bb | F | C7 | F | Bb | A7 | Dm | C7",
      parts: {
        ...base,
        violin:
          "d5/4 f5 bb5 | a5/2 c5/4 | e5/4 g5 bb5 | a5/2. | bb5/4 a5 f5 | g5/4 e5 c#5 | d5/2 f5/4 | e5/2.",
      },
    },
    {
      chords: walk,
      parts: {
        ...base,
        piano:
          "a5/4. g5/8 f5/4 | g5/2 e5/4 | f5/4. e5/8 d5/4 | d5/2 r/4 | c5/4 f5 a5 | bb5/2 a5/4 | g5/4 e5 c5 | f5/2 r/4",
        violin: "c5/2. | c5 | a4 | bb4 | a4 | d5 | bb4 | a4",
      },
    },
    { chords: "Bb | F | C7 | C7", parts: { ...base, violin: "f5/2. | c5 | bb4 | g4" } },
  ];
}

/** The road, and a town that wakes up: a milonga of the country, with a harmonica that looks out of the window. */
const journey: Song = {
  tempo: 100,
  bar: 4,
  band: {
    harmonica: { plays: "harmonica", pan: 0.25, room: 0.5, gain: -3 },
    guitar: { plays: "guitar", pan: -0.25, room: 0.35 },
    tune: { plays: "steelGuitar", pan: 0.1, room: 0.4, gain: -1 },
    bass: { plays: "doubleBass", room: 0.2, gain: -2 },
    kit: { plays: "brushes", room: 0.3, gain: -4 },
  },
  form: [],
};
{
  const milonga = comp("B.12F.31", { range: ["d3", "d4"], size: 3, ring: true });
  const low = bass("R--5--R-");
  const wheels = drums({ shaker: "o.oxo.ox" });
  const base = { guitar: milonga, bass: low, kit: wheels };
  journey.form = [
    { chords: "D | A7", parts: { guitar: milonga, kit: wheels } },
    {
      chords: "D | D | G | D | Em | A7 | D | A7",
      parts: {
        ...base,
        tune: "a4/8 d5 f#5/4 e5/8 d5 a4/4 | f#4/8 a4 d5/2 r/4 | b4/8 d5 g5/4 f#5/8 e5 d5/4 | a4/2. r/4 | g4/8 b4 e5/4 d5/8 b4 g4/4 | a4/8 c#5 e5/4 g5 e5 | f#5/4. e5/8 d5/2 | e5/2 r",
      },
    },
    {
      chords: "G | D | A7 | D | G | D | E7 | A7",
      parts: {
        ...base,
        harmonica:
          "b4/4. d5/8 g5/2 | f#5/4. d5/8 a4/2 | c#5/4 e5 g5 e5 | f#5/2. r/4 | g5/4. f#5/8 d5/2 | a4/4 d5 f#5/2 | e5/4. d5/8 b4/4 g#4 | a4/2. r/4",
      },
    },
  ];
}

/** The yard of the quick matches: a chacarera, with a bombo and a fiddle. */
const asado: Song = {
  tempo: 112,
  bar: 3,
  band: {
    violin: { plays: "fiddle", pan: 0.3, room: 0.45, gain: -2 },
    guitar: { plays: "guitar", pan: -0.3, room: 0.3 },
    bass: { plays: "doubleBass", room: 0.15, gain: -1 },
    bombo: { plays: "roomKit", room: 0.4, gain: -2 },
  },
  form: [],
};
{
  const strum = comp("B.xx.u", { range: ["e3", "e4"], size: 3 });
  const low = bass("R--.5-");
  const bombo = drums({ tomLow: "..x.x.", rim: "o..o.o" });
  const base = { guitar: strum, bass: low, bombo };
  asado.form = [
    { chords: "Am | G | F | E7", parts: { guitar: strum, bombo } },
    {
      chords: "Am | Dm | E7 | Am | C | G7 | E7 | Am",
      parts: {
        ...base,
        violin:
          "a4/8 c5 e5 a5/4 g5/8 | f5/8 e5 d5 f5/4. | e5/8 d5 b4 g#4/4 b4/8 | c5/4. a4/4. | e5/8 g5 c6 g5/4 e5/8 | f5/8 g5 f5 d5/4. | b4/8 c5 d5 e5/4 g#4/8 | a4/2.",
      },
    },
    {
      chords: "F | G7 | C | Am | Dm | E7 | Am | E7",
      parts: {
        ...base,
        violin:
          "a5/4 f5 c5 | b4/8 d5 g5 f5/4. | e5/4 g5 e5 | c5/4. a4/4. | d5/8 f5 a5 f5/4 d5/8 | e5/8 d5 b4 g#4/4. | a4/8 b4 c5 e5/4 c5/8 | b4/2.",
      },
    },
  ];
}

/** Four places in a row, each with its truco: a cueca, light on its feet, with a mandolin and a flute. */
const roads: Song = {
  tempo: 118,
  bar: 3,
  band: {
    flute: { plays: "panFlute", pan: 0.3, room: 0.5, gain: -3 },
    mandolin: { plays: "mandolin", pan: 0.1, room: 0.35, gain: -1 },
    guitar: { plays: "guitar", pan: -0.3, room: 0.3 },
    bass: { plays: "doubleBass", room: 0.15, gain: -2 },
    kit: { plays: "brushes", room: 0.35, gain: -3 },
  },
  form: [],
};
{
  const strum = comp("B.xB.x", { range: ["d3", "d4"], size: 3 });
  const low = bass("R-.5-.");
  const kit = drums({ rim: "..x..x", shaker: "xoooxo" });
  const base = { guitar: strum, bass: low, kit };
  const a = "G | D7 | D7 | G | C | G | D7 | G";
  const tune =
    "b4/8 d5 g5 f#5/4 e5/8 | d5/8 c5 a4 f#4/4. | a4/8 c5 d5 f#5/4 e5/8 | d5/4. b4/4. | e5/8 g5 e5 c5/4 e5/8 | d5/8 b4 g4 b4/4. | c5/8 a4 f#4 d4/4 f#4/8 | g4/4. r/4.";
  roads.form = [
    { chords: "G | D7", parts: { guitar: strum, kit } },
    { chords: a, parts: { ...base, mandolin: tune } },
    {
      chords: "Em | Am | D7 | G | C | G | A7 | D7",
      parts: {
        ...base,
        flute:
          "e5/4. g5/4 b5/8 | a5/4. e5/4. | f#5/4 a5/8 c6/4 a5/8 | b5/2. | g5/4. e5/4 g5/8 | d5/4. b4/4. | c#5/4 e5/8 g5/4 e5/8 | f#5/2.",
      },
    },
    {
      chords: a,
      parts: { ...base, mandolin: tune, flute: "g5/2. | f#5 | a5 | g5 | e5 | d5 | f#5 | g5" },
    },
    { chords: "C | G | D7 | D7", parts: { ...base, mandolin: "r/2. | r | r | d5/8 c5 a4 f#4/4." } },
  ];
}

/** The south: snow that falls on nothing, a guitar by the stove and a quena far away. */
const snowfall: Song = {
  tempo: 66,
  bar: 4,
  band: {
    quena: { plays: "shakuhachi", pan: 0.25, room: 0.7, gain: -5 },
    guitar: { plays: "guitar", pan: -0.2, room: 0.5 },
    snow: { plays: "celesta", pan: 0.35, room: 0.7, gain: -7 },
    pad: { plays: "warmPad", room: 0.6, gain: -8 },
  },
  form: [],
};
{
  const pluck = comp("B.1.2.3.", { range: ["e3", "e4"], size: 3, ring: true });
  const flakes = "r/2 b5/8 g5 e5/4 | r/1 | r/4 e6/8 c6 g5/2 | r/1";
  snowfall.form = [
    { chords: "Em | Cmaj7", parts: { guitar: pluck } },
    {
      chords: "Em | Cmaj7 | G | D | Em | Am7 | Cmaj7 | B7",
      parts: {
        guitar: pluck,
        snow: `${flakes} | ${flakes}`,
        pad: "e3&b3/1 | e3&g3 | d3&b3 | d3&a3 | e3&b3 | e3&a3 | e3&g3 | d#3&a3",
      },
    },
    {
      chords: "Em | D | Cmaj7 | G | Am7 | Em | C | B7",
      parts: {
        guitar: pluck,
        pad: "e3&g3/1 | d3&f#3 | e3&g3 | d3&g3 | e3&g3 | e3&g3 | e3&g3 | d#3&f#3",
        quena:
          "b4/2. e5/4 | d5/2 a4 | b4/4. a4/8 g4/2 | b4/1 | c5/2. e5/4 | b4/1 | g4/4. a4/8 e4/2 | f#4/1",
      },
    },
  ];
}

/** On a plane at night, everyone asleep but two: a vibraphone that blinks like the light on the wing, and strings. */
const flight: Song = {
  tempo: 66,
  bar: 4,
  band: {
    vibes: { plays: "vibraphone", pan: -0.2, room: 0.6, gain: -2 },
    piano: { plays: "softPiano", pan: 0.1, room: 0.55 },
    strings: { plays: "tremolo", pan: 0.25, room: 0.65, gain: -6 },
  },
  form: [],
};
{
  const wing = comp("B.1.3.1.", { size: 3, range: ["c4", "a4"], ring: true });
  const walk = "Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Dm7 | G7";
  flight.form = [
    { chords: "Fmaj7 | G7", parts: { vibes: wing } },
    {
      chords: walk,
      parts: {
        vibes: wing,
        piano:
          "r/4 c5 e5 a5 | g5/2. r/4 | r/4 a4 c5 f5 | e5/2. r/4 | r/4 c5 e5 a5 | b5/2 g5 | f5/4. e5/8 d5/4 c5 | b4/2. r/4",
      },
    },
    {
      chords: "Am7 | Em7 | Fmaj7 | Cmaj7 | Dm7 | Am7 | Fmaj7 | G7",
      parts: {
        vibes: wing,
        strings: "a3&e4/1 | g3&e4 | a3&e4 | g3&e4 | a3&f4 | a3&e4 | a3&c4 | b3&d4",
        piano: "r/1 | r/2 g5/4 e5 | r/1 | r/2 g5/4 c5 | r/1 | r/2 e5/4 c5 | a4/2 c5 | d5/2. r/4",
      },
    },
  ];
}

/** The hall of the World, too big for anyone: slow cellos in step, a far drum and one cold bell. */
const world: Song = {
  tempo: 72,
  bar: 4,
  band: {
    cello: { plays: "cello", pan: 0.2, room: 0.7 },
    strings: { plays: "tremolo", pan: -0.15, room: 0.7, gain: -5 },
    pizz: { plays: "pizzicato", pan: -0.25, room: 0.6, gain: -2 },
    harp: { plays: "harp", pan: 0.3, room: 0.7, gain: -3 },
    drum: { plays: "timpani", room: 0.6, gain: -3 },
  },
  form: [],
};
{
  const steps = comp("1...3...", { range: ["g3", "f4"], size: 3 });
  const drum = Array(4).fill("c2/4 r r/2 | r/1").join(" | ");
  world.form = [
    {
      chords: "Cm | Cm | Ab | Ab | Fm | Fm | G7 | G7",
      parts: {
        pizz: steps,
        drum,
        cello: "c3/2 eb3 | g3/2. f3/4 | eb3/2 c3 | ab2/1 | f3/2 ab3 | c4/2. ab3/4 | b3/2 g3 | g3/1",
        harp: "r/1 | r/2 g5/4 eb5 | r/1 | r/2 eb5/4 c5 | r/1 | r/2 c5/4 ab4 | r/1 | r/2 d5/4 b4",
      },
    },
    {
      chords: "Cm | Bb | Ab | Eb | Fm | Cm | Ab | G7",
      parts: {
        pizz: steps,
        drum,
        strings: "c4&g4/1 | d4&f4 | c4&eb4 | bb3&g4 | c4&ab4 | c4&g4 | c4&eb4 | b3&d4",
        cello:
          "g3/2. eb3/4 | f3/2. d3/4 | c3/2 eb3 | g3/1 | ab3/2. f3/4 | g3/2 eb3 | c3/2 eb3 | d3/1",
      },
    },
  ];
}

/** The final of years ago, as if from an old record: a slow vals, a bandoneón over a guitar. */
const before: Song = {
  tempo: 108,
  bar: 3,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.6 },
    violin: { plays: "violin", pan: 0.3, room: 0.65, gain: -4 },
    guitar: { plays: "guitar", pan: -0.3, room: 0.55, gain: -2 },
  },
  form: [],
};
{
  const hand = comp("B.x.x.", { size: 3, range: ["e3", "e4"] });
  before.form = [
    { chords: "Am | E7", parts: { guitar: hand } },
    {
      chords: "Am | Am | Dm | Am | E7 | E7 | Am | E7",
      parts: {
        guitar: hand,
        bandoneon:
          "e5/2 c5/4 | a4/2. | f5/2 d5/4 | e5/2. | d5/2 b4/4 | g#4/2. | c5/2 a4/4 | b4/2 r/4",
      },
    },
    {
      chords: "Dm | Am | E7 | Am | F | Dm | E7 | E7",
      parts: {
        guitar: hand,
        bandoneon:
          "a5/2 f5/4 | e5/2. | d5/4 e5 d5 | e5/2. | c5/2 a4/4 | d5/2 f5/4 | e5/2. | g#4/2 r/4",
        violin: "f4/2. | e4/2. | g#4/2. | a4/2. | a4/2. | f4/2. | b4/2. | d5/2 r/4",
      },
    },
  ];
}

/** A chair for everybody: the vals of the old final again, now in a major key and with company. */
const table: Song = {
  tempo: 132,
  bar: 3,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.5 },
    violin: { plays: "violin", pan: 0.3, room: 0.55, gain: -3 },
    guitar: { plays: "guitar", pan: -0.3, room: 0.45, gain: -1 },
  },
  form: [],
};
{
  const hand = comp("B.x.x.", { size: 3, range: ["e3", "e4"] });
  table.form = [
    { chords: "A | E7", parts: { guitar: hand } },
    {
      chords: "A | A | D | A | E7 | E7 | A | E7",
      parts: {
        guitar: hand,
        bandoneon:
          "e5/2 c#5/4 | a4/2. | f#5/2 d5/4 | e5/2. | d5/2 b4/4 | g#4/2. | c#5/2 a4/4 | b4/2 r/4",
      },
    },
    {
      chords: "D | A | E7 | A | F#m | Bm | E7 | E7",
      parts: {
        guitar: hand,
        bandoneon:
          "a5/2 f#5/4 | e5/2. | d5/4 e5 d5 | e5/2. | c#5/2 a4/4 | d5/2 f#5/4 | e5/2. | g#4/2 r/4",
        violin: "f#4/2. | e4/2. | g#4/2. | a4/2. | a4/2. | f#4/2. | b4/2. | d5/2 r/4",
      },
    },
    {
      chords: "A | A | D | A | E7 | E7 | A | E7",
      parts: {
        guitar: hand,
        bandoneon:
          "e5/2 c#5/4 | a4/2. | f#5/2 d5/4 | e5/2. | d5/2 b4/4 | g#4/2. | c#5/2 a4/4 | b4/2 r/4",
        violin: "c#5/2. | c#5/2. | a4/2. | c#5/2. | b4/2. | b4/2. | a4/2. | g#4/2 r/4",
      },
    },
  ];
}

/** The curtain: how a tango ends, a run up and its two beats, the second one softer. `comics/Curtain` waits for them (`CHAN_MS`), and they sound once. */
const ending = (run: string, chan: string, home: string): Song => ({
  tempo: 120,
  bar: 4,
  band: {
    bandoneon: { plays: "bandoneon", pan: 0.15, room: 0.55 },
    violin: { plays: "violin", pan: 0.3, room: 0.55, gain: -3 },
    piano: { plays: "softPiano", pan: -0.25, room: 0.5 },
    bass: { plays: "doubleBass", room: 0.3 },
  },
  form: [
    {
      chords: `E7 | E7 E7 E7 ${home}`,
      parts: {
        bandoneon: `${run} | e5/4. r/8 ${chan}`,
        violin: `r/2 g#4/4 b4 | e5/4. r/8 ${chan}`,
        piano: `e3&b3'/4 r e3&b3'/4 r | e3&b3/4. r/8 ${chan.replaceAll("5", "4")}`,
        bass: "e2/2 b1/2 | e2/4. r/8 e2'/4 a1'/4",
      },
    },
  ],
});
const curtain = ending("e4/8 f#4 g#4 a4 b4 c5 d5 d#5", "g#5&d5^/4 a5&c5'/4", "Am");
const finale = ending("e4/8 f#4 g#4 a4 b4 c#5 d5 d#5", "g#5&d5^/4 a5&c#5'/4", "A");

export default {
  drizzle,
  club,
  rock,
  match,
  silence,
  laughter,
  master,
  journey,
  asado,
  roads,
  snowfall,
  flight,
  world,
  before,
  table,
  curtain,
  finale,
};
