<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import type { IconName } from "$lib/icons";

  /** Opens one of the setup's floating menus; its second line says what is set in it. */
  interface Props {
    icon: IconName;
    iconClass?: string;
    title: string;
    hint: string;
    /** Set to something other than the default. */
    active?: boolean;
    onclick: () => void;
  }
  let { icon, iconClass = "", title, hint, active = false, onclick }: Props = $props();
</script>

<button
  type="button"
  class="flex min-h-15 min-w-0 items-center gap-2 rounded-2xl border px-2.5 sm:gap-2.5 sm:px-3 py-2 text-left transition hover:border-amber-300/60 {active
    ? 'border-amber-400 bg-amber-400/20'
    : 'border-amber-100/15 bg-black/35'}"
  aria-haspopup="dialog"
  {onclick}
>
  <Icon name={icon} class="h-6 w-6 shrink-0 {iconClass}" />
  <span class="min-w-0">
    <span class="block truncate leading-tight font-bold text-amber-50">{title}</span>
    <span class="block truncate text-sm text-amber-100/75">{hint}</span>
  </span>
</button>
