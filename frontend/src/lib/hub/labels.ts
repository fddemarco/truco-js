/** The labels printed on the hub's matchboxes, by game: each `lib/<id>/label.ts` ($lib/hub/press). */
import { byGame } from "$lib/byGame";

type Label = (name: string) => string;

export const LABELS = byGame(
  import.meta.glob<Label>("../*/label.ts", { eager: true, import: "default" }),
);
