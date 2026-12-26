/**
 * Publishing what was changed in /dev: a pull request that changes `published.json`, made by
 * whoever signs in with GitHub (docs/adr/2026-12-26-dev-publishes-with-a-pull-request.md). GitHub
 * says who may: someone who can't write to the repository can't open it. The token it gives lives
 * in this page only, for as long as that takes, and is never kept.
 *
 * The API is called with `fetch` and not with `$lib/api/client`, which finds no server while this
 * browser looks at the site as the app.
 */
import type { Schemas } from "$lib/api/client";
import {
  changesOf,
  withDraft,
  writePublished,
  type Change,
  type Draft,
  type Published,
} from "./published";

export const PUBLISHED_PATH = "frontend/src/lib/published.json";
const KEY = "publish.signin";

type Fetch = typeof globalThis.fetch;

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

/** The page GitHub comes back to: this one, without its query. */
const here = () => location.origin + location.pathname;

/** The GitHub App people sign in with, or null when the server has none. */
export async function githubApp(): Promise<Schemas["GitHubAppRead"] | null> {
  const response = await fetch("/api/github/app");
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`El servidor respondió ${response.status}`);
  return response.json();
}

/** Where to go to sign in. What comes back is checked against what is kept here. */
export async function signInUrl(clientId: string): Promise<string> {
  const [state, verifier] = [random(), random()];
  sessionStorage.setItem(KEY, JSON.stringify({ state, verifier }));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: here(),
    state,
    code_challenge: base64url(new Uint8Array(digest)),
    code_challenge_method: "S256",
  });
  return `https://github.com/login/oauth/authorize?${query}`;
}

/** Back from GitHub: the token, once. Null when this address isn't a way back. */
export async function finishSignIn(query: URLSearchParams): Promise<string | null> {
  if (!query.has("state")) return null;
  const kept = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as {
    state: string;
    verifier: string;
  } | null;
  sessionStorage.removeItem(KEY);
  if (!kept || kept.state !== query.get("state"))
    throw new Error("Esa vuelta de GitHub no es de este navegador. Publicá de nuevo.");
  const code = query.get("code");
  if (!code) throw new Error("GitHub no dio permiso.");
  const body: Schemas["GitHubSignIn"] = {
    code,
    code_verifier: kept.verifier,
    redirect_uri: here(),
  };
  const response = await fetch("/api/github/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("GitHub no aceptó el ingreso. Publicá de nuevo.");
  return ((await response.json()) as Schemas["GitHubTokenRead"]).token;
}

const OF = {
  site: "Site",
  app: "App",
  feature: "Feature",
  game: "Game in the app",
  time: "Time on screen",
};
const line = ({ name, of, time, from, to }: Change) =>
  `- ${OF[of]}: \`${name}${time ? `.${time}` : ""}\` ${from} → **${to}**`;
/** Everyone loses a deprecated game or feature, so it isn't "in the app". */
function inOneLine({ name, of, time, to }: Change): string {
  if (time) return `Publish ${name}'s ${time} time: ${to}`;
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

/**
 * Open the pull request. The draft goes over what `main` has now, not over what this build was
 * released with, so what others published since stays. Null: `main` already has all of it.
 */
export async function openPullRequest(
  repo: string,
  token: string,
  draft: Draft,
  request: Fetch = fetch,
  now = new Date(),
): Promise<string | null> {
  async function github<T>(method: string, path: string, body?: object): Promise<T> {
    const response = await request(`https://api.github.com/repos/${repo}/${path}`, {
      method,
      cache: "no-store",
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${token}` },
      body: body && JSON.stringify(body),
    });
    if (response.ok) return response.json();
    if (response.status === 403 || response.status === 404)
      throw new Error(
        `Tu cuenta de GitHub no puede escribir en ${repo}, o la GitHub App no está instalada ahí.`,
      );
    const { message = "" } = await response.json().catch(() => ({}));
    throw new Error(`GitHub respondió ${response.status}. ${message}`);
  }

  const { object: head } = await github<{ object: { sha: string } }>("GET", "git/ref/heads/main");
  const file = await github<{ sha: string; content: string }>(
    "GET",
    `contents/${PUBLISHED_PATH}?ref=${head.sha}`,
  );
  const main = JSON.parse(atob(file.content)) as Published;
  const changes = changesOf(main, draft);
  if (!changes.length) return null;

  const branch = `publish/${now.toISOString().replace(/\D/g, "")}`;
  const { title, body } = describeChanges(changes);
  await github("POST", "git/refs", { ref: `refs/heads/${branch}`, sha: head.sha });
  await github("PUT", `contents/${PUBLISHED_PATH}`, {
    branch,
    message: title,
    content: btoa(writePublished(withDraft(main, draft))),
    sha: file.sha,
  });
  const pull = await github<{ html_url: string }>("POST", "pulls", {
    title,
    body,
    head: branch,
    base: "main",
  });
  return pull.html_url;
}
