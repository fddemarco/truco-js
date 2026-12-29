/**
 * Asking Google who the player is. It answers with an ID token, which only our server can judge
 * (backend/app/accounts/google.py). In the app Android asks, through our own plugin
 * (android/app/src/accounts/java/app/ignitro/GoogleSignInPlugin.java); on the site, Google's button.
 */
import { i18n } from "$lib/i18n.svelte";
import { SERVER } from "./token";

interface GoogleSignIn {
  /** Without a token: the player closed it. */
  signIn(options: { clientId: string }): Promise<{ idToken?: string }>;
  signOut(): Promise<void>;
}
let plugin: Promise<{ google: GoogleSignIn }> | null = null;
/** In an object: a plugin answers to any name, `then` too, so a promise can't give it bare. */
const thePlugin = () =>
  (plugin ??= import("@capacitor/core").then((core) => ({
    google: core.registerPlugin<GoogleSignIn>("GoogleSignIn"),
  })));

/** Android's own screen to choose an account. Null when they close it. */
export const askInApp = async (): Promise<string | null> =>
  (await (await thePlugin()).google.signIn({ clientId: SERVER.googleClientId })).idToken ?? null;

/** So that the next time Android asks which account again. */
export const forgetInApp = async (): Promise<void> => (await thePlugin()).google.signOut();

interface Gsi {
  initialize(options: {
    client_id: string;
    callback: (answer: { credential: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: Gsi } };
  }
}

let script: Promise<Gsi> | null = null;
/** Google's script, which has to come from Google. Another try after a failure. */
const theScript = () =>
  (script ??= new Promise<Gsi>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = "https://accounts.google.com/gsi/client";
    tag.onload = () => (window.google ? resolve(window.google.accounts.id) : reject(new Error()));
    tag.onerror = () => reject(new Error("Google's script didn't load"));
    document.head.append(tag);
  }).catch((error) => {
    script = null;
    throw error;
  }));

/** Draw Google's button in `parent`: Google only gives a page its answer through it. */
export async function drawButton(
  parent: HTMLElement,
  signedIn: (idToken: string) => void,
): Promise<void> {
  const gsi = await theScript();
  gsi.initialize({
    client_id: SERVER.googleClientId,
    callback: ({ credential }) => signedIn(credential),
  });
  gsi.renderButton(parent, { size: "large", shape: "pill", locale: i18n.locale });
}
