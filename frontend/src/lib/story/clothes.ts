import { isSkin, wearerOf, type Character } from "$lib/avatar/avatar";
import { SKINS } from "$lib/avatar/skins";
import { i18n, t } from "$lib/i18n.svelte";
import { prizeOf, SECRET } from "./prizes";

/** What the clothes of an avatar are called: a skin's name, or where they were won. Null for its own. */
export function clothesName(character: Character): string | null {
  if (isSkin(character)) return SKINS[character][i18n.locale];
  if (character === SECRET) return t("profile.championClothes");
  const prize = prizeOf(character);
  if (!prize || character === wearerOf(character)) return null;
  return t(`truco.story.${prize.tier}.area`);
}
