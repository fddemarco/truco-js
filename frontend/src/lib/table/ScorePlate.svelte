<script lang="ts">
  // One side's score, at the top of a card table (CardTable): the name over the number.
  interface Props {
    name: string;
    value: number;
    of: number;
    mine?: boolean;
    out?: boolean;
    extra?: string;
  }
  let { name, value, of, mine = false, out = false, extra = "" }: Props = $props();
</script>

<div class="plate" class:mine class:out>
  <span class="w-full truncate text-center text-[0.7rem] leading-4 font-semibold">{name}</span>
  <span class="text-sm leading-4 whitespace-nowrap tabular-nums"
    ><b class="font-black">{value}</b><span class="of text-xs opacity-70">{" / "}{of}</span
    >{#if extra}<span class="ml-1 text-xs">{extra}</span>{/if}</span
  >
</div>

<style>
  .plate {
    container-type: inline-size;
    display: flex;
    min-width: 0;
    max-width: 10rem;
    flex: 1 1 0;
    flex-direction: column;
    align-items: center;
    border-radius: 0.8rem;
    background: var(--table-plate);
    padding: 0.25rem 0.5rem;
  }
  /* With many at the table there is room only for the points. */
  @container (width < 4.4rem) {
    .of {
      display: none;
    }
  }
  .mine {
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--table-accent-lit) 70%, transparent);
  }
  .out {
    opacity: 0.5;
    text-decoration: line-through;
  }
</style>
