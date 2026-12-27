/**
 * Adding a pack to WhatsApp, which only an app on the phone can do: it takes the stickers from us
 * (android/app/src/main/java/app/ignitro/Stickers*.java). A developer looking at the app from a
 * browser gets a pretend one, which adds nothing.
 */
import { chosen, IN_APP } from "$lib/flags";

export interface WhatsApp {
  /** Which of these packs it has already. */
  added(ids: string[]): Promise<string[]>;
  /** WhatsApp asks the player. `missing`: it isn't on this phone, or it is too old. */
  add(pack: { id: string; name: string }): Promise<"added" | "cancelled" | "missing">;
}

/** Whether there is a WhatsApp to add them to, real or pretend. */
export const hasWhatsApp: boolean = IN_APP || chosen.as === "app";

async function phones(): Promise<WhatsApp> {
  const { registerPlugin } = await import("@capacitor/core");
  const plugin = registerPlugin<{
    added(options: { ids: string[] }): Promise<{ ids: string[] }>;
    add(options: {
      id: string;
      name: string;
    }): Promise<{ outcome: Awaited<ReturnType<WhatsApp["add"]>> }>;
  }>("Stickers");
  return {
    added: async (ids) => (await plugin.added({ ids })).ids,
    add: async ({ id, name }) => (await plugin.add({ id, name })).outcome,
  };
}

const KEY = "pretend-stickers";
const pretend: WhatsApp = {
  added: async (ids) =>
    ids.filter((id) => (localStorage.getItem(KEY) ?? "").split(",").includes(id)),
  add: async ({ id }) => {
    localStorage.setItem(KEY, `${localStorage.getItem(KEY) ?? ""},${id}`);
    return "added";
  },
};

let one: Promise<WhatsApp> | null = null;
export const theWhatsApp = (): Promise<WhatsApp> =>
  (one ??= IN_APP ? phones() : Promise.resolve(pretend));
