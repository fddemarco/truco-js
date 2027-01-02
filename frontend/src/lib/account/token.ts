/**
 * Whether this build has accounts, and this device's key to the player's: the token the server gave
 * when they signed in. Apart from the account itself, because the purse asks as it opens.
 *
 * `address.json` says where the players' server is and the id Google knows us by. Neither is secret.
 * Without the id nobody can sign in, so there are no accounts. The site is only for its developers
 * and asks its own server, so what they try never lands among the players' accounts.
 */
import { flags, IN_APP } from "$lib/flags";
import server from "./address.json";

export const SERVER: Readonly<typeof server> = { ...server, url: IN_APP ? server.url : "" };

/** Where there are accounts, everyone signs in before anything else (SignIn.svelte). */
export const accountsHere = (): boolean =>
  flags.accounts && flags.shop && !!SERVER.googleClientId && (!IN_APP || !!SERVER.url);

/** A request about an account, to where the accounts are: they have their own server, which the
 * phone's app can reach too. Null when it is about something else. */
export function forAccounts(request: Request): Request | null {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith("/api/account/") && pathname !== "/api/account") return null;
  return SERVER.url ? new Request(SERVER.url + pathname, request) : request;
}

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
