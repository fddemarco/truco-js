<script lang="ts">
  import { MediaQuery } from "svelte/reactivity";
  import { MOBILE_QUERY } from "$lib/controls";
  import { flags } from "$lib/flags";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { appScreen } from "$lib/screen.svelte";

  /**
   * How the table is played, beside the keys: cards, calls, signals and turning to a player, on
   * the layout this screen gets: a phone never reads about a computer, nor the other way round.
   * Cards and calls act at once; only signals are held.
   */
  const phone = new MediaQuery(MOBILE_QUERY, false);
  const shown = $derived<MessageKey[]>([
    "controls.touch.cards",
    phone.current ? "controls.phone.calls" : "controls.desk.calls",
    ...(flags.interactive ? (["controls.more"] as const) : []),
    phone.current ? "controls.phone.signals" : "controls.desk.signals",
    "controls.touch.look",
    ...(appScreen.keys ? (["controls.keyHints"] as const) : []),
  ]);

  /** Each line is "what: how"; its first words go in bold, so the eye finds the one it needs. */
  const lines = $derived(shown.map((key) => ({ key, text: t(key).split(/(?<=^[^:]+:)/) })));
</script>

<ul class="list-disc space-y-1 pl-5 text-sm text-slate-700" data-testid="touch-gestures">
  {#each lines as { key, text } (key)}
    <li>
      <strong>{text[0]}</strong>{text[1]}
    </li>
  {/each}
</ul>
