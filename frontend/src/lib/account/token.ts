/**
 * Whether this build has accounts, and this device's key to the player's: the token the server gave
 * when they signed in. Apart from the account itself, because the purse asks as it opens.
 *
 * `server.json` says where the accounts' server is (the site's own, if empty) and the id Google
 * knows us by. Neither is secret. Without the id nobody can sign in, so there are no accounts.
 */
import { flags, IN_APP } from "$lib/flags";
import server from "./server.json";

export const SERVER: Readonly<typeof server> = server;

export const accountsHere = (): boolean =>
  flags.accounts && flags.shop && !!server.googleClientId && (!IN_APP || !!server.url);

const KEY = "account";

export function readToken(): string | null {
  try {
    return accountsHere() ? localStorage.getItem(KEY) : null;
  } catch {
    return null;
  }
}

export function keepToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {
    // not kept; fine for this session
  }
}
