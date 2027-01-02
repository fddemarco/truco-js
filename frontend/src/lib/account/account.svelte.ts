/**
 * The player's account: their matchsticks and things kept on the server, once they sign in with Google
 * (docs/adr/2026-12-28-players-sign-in-with-google-and-the-server-keeps-their-matchsticks.md).
 *
 * The purse ($lib/shop/purse) shows a copy of what the server last said. Playing and winning work
 * without a connection: the phone adds the gift, and says all its gifts each time it can, which the
 * server pays once each. Spending asks the server first, so it needs one, and so does signing in.
 */
import { api, type Schemas } from "$lib/api/client";
import { IN_APP } from "$lib/flags";
import { log } from "$lib/log";
import { copyAccount, forgetAccount, keepWith, purse, type Payment } from "$lib/shop/purse.svelte";
import { forgetInApp } from "./google";
import { accountsHere, keepToken, readToken } from "./token";

type Kept = Schemas["AccountRead"];
export type Trouble = "offline" | "refused";

class Account {
  token = $state<string | null>(readToken());
  busy = $state(false);
  /** Why the last payment didn't go through: no connection, or the server said no
   * (AccountTrouble.svelte says it). */
  trouble = $state<Trouble | null>(null);
  /** Why nobody is signed in any more, when it wasn't by signing out: the server no longer knows
   * the token, or the player deleted the account (SignIn.svelte says it). */
  ended = $state<"over" | "erased" | null>(null);
}
export const account = new Account();

const TIMEOUT_MS = 10_000;
const header = (token: string) => ({ header: { "x-account-token": token } });

/** What the server answered: `kept`, or the status it refused with. Null: nobody answered. */
interface Answer {
  kept?: Kept;
  status: number;
}
type Ask = (
  token: string,
  signal: AbortSignal,
) => Promise<{ data?: Kept; response: { status: number } }>;

let line: Promise<unknown> = Promise.resolve();
/** One question at a time, so that an old answer never lands over a newer one. */
function ask(question: Ask): Promise<Answer | null> {
  const mine = line.then(async (): Promise<Answer | null> => {
    const { token } = account;
    if (!token) return null;
    try {
      const { data, response } = await question(token, AbortSignal.timeout(TIMEOUT_MS));
      if (account.token !== token) return null;
      if (response.status === 401) {
        log.warn("account.over");
        leave();
        account.ended = "over";
      }
      if (data) copyAccount(data);
      return { kept: data, status: response.status };
    } catch {
      return null; // no connection: api/client logs it
    }
  });
  line = mine;
  return mine;
}

/** Tell the server every gift this phone knows of, and take what it says the account has. False if
 * it couldn't be told. */
export async function sync(): Promise<boolean> {
  let told = false;
  for (let more = !!account.token; more;) {
    const gifts = [...purse.gifts];
    const answer = await ask((token, signal) =>
      api.POST("/api/account/gifts", { params: header(token), body: { gifts }, signal }),
    );
    const known = answer?.kept && new Set([...gifts, ...answer.kept.gifts]);
    told = !!known;
    // One won while the server was answering isn't in what it said: go again.
    more = !!known && purse.gifts.some((gift) => !known.has(gift));
  }
  return told;
}

/** The ids of payments nobody answered: asking again with the same one can't charge twice. */
const unanswered: Partial<Record<Payment["kind"], string>> = {};

async function pay({ kind, what, matchsticks }: Payment): Promise<boolean> {
  if (account.busy) return false;
  account.busy = true;
  account.trouble = null;
  try {
    const id = what ?? (unanswered[kind] ??= crypto.randomUUID());
    const answer = await ask((token, signal) =>
      api.POST("/api/account/spend", {
        params: header(token),
        body: { kind, what: id, matchsticks },
        signal,
      }),
    );
    if (answer && answer.status < 500) delete unanswered[kind];
    if (!answer?.kept) account.trouble ??= !answer || answer.status >= 500 ? "offline" : "refused";
    // It said no because the account isn't as this phone thought.
    if (answer?.status === 409) void sync();
    return !!answer?.kept;
  } finally {
    account.busy = false;
  }
}

const keeper = { pay, won: () => void sync() };

/** Sign in with Google's ID token. False when it couldn't be. */
export async function signIn(idToken: string): Promise<boolean> {
  if (account.busy || account.token) return false;
  account.busy = true;
  try {
    const { data } = await api.POST("/api/account/sign-in", {
      body: { id_token: idToken },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!data) return false;
    keepToken(data.token);
    account.token = data.token;
    account.trouble = account.ended = null;
    keepWith(keeper);
    copyAccount(data.account);
    log.info("account.signed_in");
    void sync(); // what was won here before the session was over
    return true;
  } catch (error) {
    log.warn("account.sign_in_failed", { error: String(error) });
    return false;
  } finally {
    account.busy = false;
  }
}

/** Nobody is signed in here any more. The copy of the account stays, with what it wasn't told. */
function leave(): void {
  keepToken(null);
  account.token = null;
  keepWith(null);
  if (IN_APP) void forgetInApp().catch(() => {});
}

/** Sign out here. The server is told if it can be; if not, nobody has the token any more. */
export async function signOut(): Promise<void> {
  const { token } = account;
  if (!token) return;
  // The next to sign in here may be somebody else, so nothing is left for them. Only what the
  // server couldn't be told waits.
  const told = await sync();
  leave();
  if (told) forgetAccount();
  await api
    .POST("/api/account/sign-out", { params: header(token), signal: AbortSignal.timeout(5000) })
    .catch(() => {});
}

/** Delete the account, for good. False when it couldn't be. */
export async function erase(): Promise<boolean> {
  const { token } = account;
  if (!token || account.busy) return false;
  account.busy = true;
  try {
    const { response } = await api.DELETE("/api/account", {
      params: header(token),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // 401: it was deleted already, from another phone or from the web.
    if (!response.ok && response.status !== 401) return false;
    leave();
    forgetAccount();
    account.ended = "erased";
    return true;
  } catch {
    return false;
  } finally {
    account.busy = false;
  }
}

/** Once, as the app opens: ask what the account has now, and again as the player comes back. */
export function openAccounts(): () => void {
  if (!accountsHere()) return () => {};
  if (account.token) keepWith(keeper);
  void sync();
  const again = () => {
    if (!document.hidden) void sync();
  };
  document.addEventListener("visibilitychange", again);
  window.addEventListener("online", again);
  return () => {
    document.removeEventListener("visibilitychange", again);
    window.removeEventListener("online", again);
  };
}
