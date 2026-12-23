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

  /** Each line is "what: how"; its first words go in bold, so the eye finds the one it needs. */
  const lines = $derived(LINES.map((key) => ({ key, text: t(key).split(/(?<=^[^:]+:)/) })));
</script>

<ul class="list-disc space-y-1 pl-5 text-sm text-slate-700" data-testid="touch-gestures">
  {#each lines as { key, text } (key)}
    <li class={key === "controls.keyHints" ? "pointer-coarse:hidden" : ""}>
      <strong>{text[0]}</strong>{text[1]}
    </li>
  {/each}
</ul>
