<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { GIFT } from "./album.svelte";

  // What the first pack gives, on the very button that gives it.
</script>

<span
  class="inline-flex items-center gap-1 rounded-full bg-[#14252c] py-1 pr-3 pl-2 text-lg leading-none font-black whitespace-nowrap text-amber-300"
>
  <img src="/ui/fosforo.svg" alt="" class="h-6 w-auto rotate-12" />
  <span aria-hidden="true">+{GIFT}</span><span class="sr-only"
    >{t("stickers.gift", { n: GIFT })}</span
  >
</span>
