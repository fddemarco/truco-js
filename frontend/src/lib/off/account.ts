/** In place of $lib/account/account.svelte where there are no accounts (scripts/left-out.ts). */
import type * as Real from "$lib/account/account.svelte";

export const account = {
  token: null,
  busy: false,
  trouble: null,
  ended: null,
} satisfies typeof Real.account;
export const openAccounts: typeof Real.openAccounts = () => () => {};
