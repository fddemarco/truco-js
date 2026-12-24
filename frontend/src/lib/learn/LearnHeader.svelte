<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";

  /** The top of a learning page: a cross to leave it and its name. Nothing else goes here. */
  let { title, back, backLabel }: { title: string; back: string; backLabel: string } = $props();
</script>

<header class="flex items-center gap-2">
  <a
    href={back}
    class="-ml-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    aria-label={backLabel}
    title={backLabel}><Icon name="close" class="h-6 w-6" /></a
  >
  <h1 class="text-2xl font-black text-slate-900">{title}</h1>
</header>
