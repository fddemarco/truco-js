/**
 * Publishing what was changed in /dev: the new `published.json`, to paste in GitHub's editor, where
 * whoever publishes opens the pull request (docs/adr/2026-12-26-publishing-is-a-paste-on-github.md).
 * GitHub says who may. Nothing here signs in or writes.
 */
import type { Change, Published } from "./published";

const REPO = "fddemarco/truco-js";
export const PUBLISHED_PATH = "frontend/src/lib/published.json";
/** GitHub's editor, with the file as `main` has it. */
export const EDIT_URL = `https://github.com/${REPO}/edit/main/${PUBLISHED_PATH}`;

/**
 * What `main` has now. It can be ahead of what this build was released with, and the draft goes
 * over it, so that pasting the whole file doesn't undo what others published since.
 */
export async function publishedInMain(): Promise<Published> {
  const response = await fetch(
    `https://api.github.com/repos/${REPO}/contents/${PUBLISHED_PATH}?ref=main`,
    { cache: "no-store", headers: { accept: "application/vnd.github.raw+json" } },
  );
  if (!response.ok) throw new Error(`GitHub respondió ${response.status}`);
  // Without voices, from before there were any.
  return { voices: {}, ...(await response.json()) };
}

const OF = {
  site: "Site",
  app: "App",
  feature: "Feature",
  game: "Game in the app",
  time: "Time on screen",
  voices: "MVP's voices",
};
const line = ({ name, of, time, from, to }: Change) =>
  `- ${OF[of]}: \`${name}${time ? `.${time}` : ""}\` ${from} → **${to}**`;
/** Everyone loses a deprecated game or feature, so it isn't "in the app". */
function inOneLine({ name, of, time, to }: Change): string {
  if (time) return `Publish ${name}'s ${time} time: ${to}`;
  if (of === "voices") return `Publish ${name}'s voices: ${to}`;
  if (of === "feature" || to === "deprecated") return `Publish ${name}: ${to}`;
  return `Publish ${name}: ${to} in the ${of === "site" ? "site" : "app"}`;
}

/** The pull request's words. English, like the rest of the repository's. */
export function describeChanges(changes: Change[]): { title: string; body: string } {
  const title =
    changes.length === 1 ? inOneLine(changes[0]) : `Publish ${changes.length} changes from /dev`;
  const body = `Made in \`/dev\`.\n\n${changes.map(line).join("\n")}\n\nIt takes effect with the next release: the site with its version tag, and the app with the Android release made after it.\n`;
  return { title, body };
}
