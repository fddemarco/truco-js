import { wearerOf, type Character } from "$lib/avatar/avatar";
import { t } from "$lib/i18n.svelte";
import { prizeOf } from "./prizes";

/** What the clothes of an avatar are called: where they were won. Null for its own. */
export function clothesName(character: Character): string | null {
  const prize = prizeOf(character);
  if (!prize || character === wearerOf(character)) return null;
  return character.endsWith("_inicio")
    ? t("profile.firstClothes")
    : t(`truco.story.${prize.tier}.area`);
}
