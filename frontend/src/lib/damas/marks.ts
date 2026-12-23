/** What a cell can say of itself. A cell may have several at once. */
export const MARKS = [
  "last", // the last move left from here or got here
  "can", // a piece that has to take, or that can be blown off
  "hint", // the move assisted mode suggests
  "selected",
  "target", // the selected piece can go here
  "capture", // and takes something by it
] as const;
export type Mark = (typeof MARKS)[number];
export type Marks = Partial<Record<Mark, readonly number[]>>;
