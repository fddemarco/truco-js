/** The table of each game at `/play/<id>`: its `lib/<id>/table.ts`. */
import type { Component } from "svelte";
import { byGame } from "$lib/byGame";
import type { TableView } from "$lib/table/types";

type TablePage = Component<{
  gameId: string;
  /** Which game it is, for a component that is the table of two. */
  game?: any;
  /** The finished game went back to its room. */
  onRoom?: (next: TableView) => void;
}>;

export const TABLES = byGame(
  import.meta.glob<TablePage>(["./*/table.ts", "!./stage/table.ts"], {
    eager: true,
    import: "default",
  }),
);
