import { expect, it } from "vitest";
import { ACHIEVEMENTS, prizesOf } from "$lib/achievements/award";
import { levelKey } from "$lib/achievements/levels";
import { GIFT, GIFT_ID } from "$lib/stickers/album.svelte";
import { ITEMS } from "./items";
import { WELCOME } from "./purse.svelte";

// The server does the sums of whoever has an account with the prices in this file, which is written
// from here: `make shop-prices`, after changing what something costs or pays.
it("are the ones the server has", async () => {
  const levels = Object.entries(ACHIEVEMENTS).flatMap(([game, { list }]) =>
    list.flatMap((each) => each.levels.map((level) => levelKey(game, each, level))),
  );
  const gifts = {
    [GIFT_ID]: GIFT,
    ...Object.fromEntries(levels.map((key) => [`achievement.${key}`, prizesOf([key])])),
  };
  const sold = ITEMS.filter((item) => item.price > 0);
  const items = Object.fromEntries(sold.map((item) => [item.id, item.price]));
  await expect(
    `${JSON.stringify({ welcome: WELCOME, gifts, items }, null, 2)}\n`,
  ).toMatchFileSnapshot("../../../../backend/app/accounts/prices.json");
});
