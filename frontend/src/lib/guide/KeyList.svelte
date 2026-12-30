<script lang="ts">
  import { appScreen } from "$lib/screen.svelte";

  // The keys and what each does. Not on a phone or a tablet, which have none.
  let { keys, testid }: { keys: { key: string; does: string }[]; testid?: string } = $props();
</script>

{#if appScreen.keys}
  <dl class="grid gap-x-6 text-sm sm:grid-cols-2" data-testid={testid}>
    {#each keys as { key, does }, i (i)}
      <div class="flex items-center justify-between gap-3 border-b border-slate-100 py-1">
        <dt class="text-slate-700">{does}</dt>
        <dd class="shrink-0">
          <kbd
            class="inline-block min-w-8 rounded-md border border-slate-300 bg-white px-2 text-center font-mono font-bold"
            >{key || "—"}</kbd
          >
        </dd>
      </div>
    {/each}
  </dl>
{/if}
