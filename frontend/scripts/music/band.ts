/**
 * The instruments a score can name: where each is in the sound bank, and how it is played.
 * `kind` says what the player does with a note: `sung` ones swell on long notes and take
 * vibrato, `reeds` swell only, `struck` ones ring as the instrument does, `kit` is percussion.
 */
interface Voice {
  program: number;
  bank?: number;
  kind: "sung" | "reeds" | "struck" | "kit";
  /** Seconds between the strings of a strummed chord. */
  strum?: number;
}

const voices = <T extends string>(all: Record<T, Voice>) => all;

export const INSTRUMENTS = voices({
  piano: { program: 0, kind: "struck" },
  softPiano: { program: 0, bank: 8, kind: "struck" },
  honkyTonk: { program: 3, kind: "struck" },
  electricPiano: { program: 4, kind: "struck" },
  harpsichord: { program: 6, kind: "struck" },
  celesta: { program: 8, kind: "struck" },
  glockenspiel: { program: 9, kind: "struck" },
  musicBox: { program: 10, kind: "struck" },
  vibraphone: { program: 11, kind: "struck" },
  marimba: { program: 12, kind: "struck" },
  xylophone: { program: 13, kind: "struck" },
  dulcimer: { program: 15, kind: "struck" },
  organ: { program: 17, kind: "reeds" },
  accordion: { program: 21, kind: "reeds" },
  italianAccordion: { program: 21, bank: 8, kind: "reeds" },
  harmonica: { program: 22, kind: "sung" },
  bandoneon: { program: 23, kind: "reeds" },
  guitar: { program: 24, kind: "struck", strum: 0.014 },
  ukulele: { program: 24, bank: 8, kind: "struck", strum: 0.016 },
  steelGuitar: { program: 25, kind: "struck", strum: 0.012 },
  mandolin: { program: 25, bank: 16, kind: "struck", strum: 0.01 },
  jazzGuitar: { program: 26, kind: "struck", strum: 0.01 },
  cleanGuitar: { program: 27, kind: "struck", strum: 0.01 },
  doubleBass: { program: 32, kind: "struck" },
  bassGuitar: { program: 33, kind: "struck" },
  fretless: { program: 35, kind: "struck" },
  violin: { program: 40, kind: "sung" },
  cello: { program: 42, kind: "sung" },
  tremolo: { program: 44, kind: "reeds" },
  pizzicato: { program: 45, kind: "struck" },
  harp: { program: 46, kind: "struck", strum: 0.03 },
  timpani: { program: 47, kind: "struck" },
  strings: { program: 49, kind: "reeds" },
  trumpet: { program: 56, kind: "sung" },
  trombone: { program: 57, kind: "sung" },
  tuba: { program: 58, kind: "reeds" },
  mutedTrumpet: { program: 59, kind: "sung" },
  horns: { program: 60, kind: "reeds" },
  sopranoSax: { program: 64, kind: "sung" },
  altoSax: { program: 65, kind: "sung" },
  tenorSax: { program: 66, kind: "sung" },
  oboe: { program: 68, kind: "sung" },
  bassoon: { program: 70, kind: "reeds" },
  clarinet: { program: 71, kind: "reeds" },
  piccolo: { program: 72, kind: "sung" },
  flute: { program: 73, kind: "sung" },
  recorder: { program: 74, kind: "reeds" },
  panFlute: { program: 75, kind: "sung" },
  shakuhachi: { program: 77, kind: "sung" },
  whistle: { program: 78, kind: "sung" },
  ocarina: { program: 79, kind: "sung" },
  warmPad: { program: 89, kind: "reeds" },
  steelDrums: { program: 114, kind: "struck" },
  sitar: { program: 104, kind: "struck" },
  banjo: { program: 105, kind: "struck", strum: 0.01 },
  koto: { program: 107, kind: "struck", strum: 0.03 },
  kalimba: { program: 108, kind: "struck" },
  fiddle: { program: 110, kind: "sung" },
  templeBlocks: { program: 115, bank: 1, kind: "struck" },
  taiko: { program: 116, kind: "struck" },
  bassDrum: { program: 116, bank: 8, kind: "struck" },
  kit: { program: 0, kind: "kit" },
  roomKit: { program: 8, kind: "kit" },
  jazzKit: { program: 32, kind: "kit" },
  brushes: { program: 40, kind: "kit" },
  orchestraKit: { program: 48, kind: "kit" },
});
export type Instrument = keyof typeof INSTRUMENTS;
export const voiceOf = (name: Instrument): Voice => INSTRUMENTS[name];
