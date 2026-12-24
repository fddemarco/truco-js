/** What the app for phones does that a page doesn't (docs/android.md). Only there: $lib/flags. */
import { App } from "@capacitor/app";
import { goto } from "$app/navigation";
import { page } from "$app/state";

/** Android's back button: closes a menu or goes back a page, and leaves from the home screen. */
export async function watchBackButton(): Promise<() => void> {
  const watch = await App.addListener("backButton", ({ canGoBack }) => {
    if (page.url.pathname === "/" && !page.state.sheet) void App.minimizeApp();
    else if (canGoBack) history.back();
    else void goto("/", { replaceState: true });
  });
  return () => void watch.remove();
}
