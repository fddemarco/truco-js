/** Where the pips of a half go, in a 50 × 50 square, for the tile upright. */
const LO = 13;
const MID = 25;
const HI = 37;

export const PIPS: readonly (readonly (readonly [number, number])[])[] = [
  [],
  [[MID, MID]],
  [
    [LO, LO],
    [HI, HI],
  ],
  [
    [LO, LO],
    [MID, MID],
    [HI, HI],
  ],
  [
    [LO, LO],
    [HI, LO],
    [LO, HI],
    [HI, HI],
  ],
  [
    [LO, LO],
    [HI, LO],
    [MID, MID],
    [LO, HI],
    [HI, HI],
  ],
  [
    [LO, LO],
    [HI, LO],
    [LO, MID],
    [HI, MID],
    [LO, HI],
    [HI, HI],
  ],
];
