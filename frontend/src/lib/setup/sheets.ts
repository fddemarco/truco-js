/**
 * Which floating menu is open, as a history entry (SvelteKit's shallow routing): the phone's
 * back button closes the menu, or goes back from a page inside it, instead of leaving the
 * screen. A menu's inner pages are menus of their own, opened over it.
 */
import { pushState } from "$app/navigation";
import { page } from "$app/state";

const depth = () => page.state.sheetDepth ?? 0;

export const openSheet = (sheet: string) => pushState("", { sheet, sheetDepth: depth() + 1 });

/** Back to the menu under this one, or to the screen. */
export const backSheet = () => history.back();

/** Close every menu. */
export const closeSheets = () => {
  if (depth()) history.go(-depth());
};
