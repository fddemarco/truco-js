<script lang="ts">
  import { t, type MessageKey } from "$lib/i18n.svelte";

  /**
   * How the table is played, beside the keys: cards, cantos, señas and turning to a player, on
   * a computer and a phone. Cards and cantos act at once; only señas are held.
   */
  const LINES: MessageKey[] = [
    "controls.touch.cards",
    "controls.touch.cantos",
    "controls.touch.senas",
    "controls.touch.look",
    "controls.keyHints",
  ];
</script>

<ul class="list-disc space-y-1 pl-5 text-sm text-slate-700" data-testid="touch-gestures">
  {#each LINES as key (key)}<li>{t(key)}</li>{/each}
</ul>
