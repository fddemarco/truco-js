<script lang="ts">
  /**
   * A setting that is on or off: its name, a line on what it does, and a switch on the right.
   * The whole row takes the tap.
   */
  interface Props {
    checked: boolean;
    label: string;
    hint?: string;
    onchange: (checked: boolean) => void;
  }
  let { checked, label, hint, onchange }: Props = $props();
  const id = $props.id();
</script>

<label class="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm">
  <span class="min-w-0">
    <span id="{id}-label" class="block font-semibold">{label}</span>
    {#if hint}<span id="{id}-hint" class="block text-xs text-slate-600">{hint}</span>{/if}
  </span>
  <input
    type="checkbox"
    role="switch"
    class="switch"
    aria-labelledby="{id}-label"
    aria-describedby={hint ? `${id}-hint` : undefined}
    {checked}
    onchange={(e) => onchange(e.currentTarget.checked)}
  />
</label>

<style>
  .switch {
    position: relative;
    flex-shrink: 0;
    width: 3.25rem;
    height: 1.9rem;
    appearance: none;
    cursor: pointer;
    border-radius: 999px;
    border: 2px solid var(--color-slate-300);
    background: rgb(0 0 0 / 0.25);
    transition: background-color 0.15s;
  }
  .switch::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 0.2rem;
    width: 1.25rem;
    height: 1.25rem;
    translate: 0 -50%;
    border-radius: 50%;
    background: var(--table-bright);
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.4);
    transition: translate 0.15s;
  }
  .switch:checked {
    border-color: transparent;
    background: var(--color-indigo-600);
  }
  .switch:checked::before {
    translate: 1.25rem -50%;
  }
  .switch:focus-visible {
    outline: 2px solid var(--color-indigo-500);
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    .switch,
    .switch::before {
      transition: none;
    }
  }
</style>
