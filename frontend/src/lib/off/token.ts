/** In place of $lib/account/token where there are no accounts (scripts/left-out.ts). */
import type * as Real from "$lib/account/token";

export const SERVER: typeof Real.SERVER = { url: "", googleClientId: "" };
export const accountsHere: typeof Real.accountsHere = () => false;
export const forAccounts: typeof Real.forAccounts = () => null;
