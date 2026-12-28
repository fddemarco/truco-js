/** The story on truco's home: the first way to play, and what opens Partida local after it. */
import { flags } from "$lib/flags";
import { t } from "$lib/i18n.svelte";
import { localIsOpen } from "./opens";
import { story } from "./story.svelte";

export const storyFirst = () =>
  flags.story
    ? {
        first: {
          title: t(story().hero ? "truco.story.goOn" : "truco.story.title"),
          hint: t("truco.story.hint"),
          href: "/truco/story",
        },
        shut: localIsOpen() ? null : t("truco.story.opensLocal"),
      }
    : {};
