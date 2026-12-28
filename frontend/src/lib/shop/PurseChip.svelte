<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import Fosforos from "./Fosforos.svelte";
  import { purse } from "./purse.svelte";

  // What there is to spend, in the header of the homes and of the shop, and a second way into it.
  // It has no "+": fósforos are earned by playing, never bought.
  let {
    class: cls = "bg-slate-950/45 text-white backdrop-blur hover:bg-slate-950/65",
  }: { class?: string } = $props();
</script>

<a
  href="/shop"
  class="flex h-10 shrink-0 items-center rounded-full pr-3.5 pl-3 text-sm {cls}"
  aria-label={t("shop.open", { n: purse.fosforos })}
  data-testid="purse"><Fosforos n={purse.fosforos} /></a
>
