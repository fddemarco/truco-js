<script lang="ts">
  import type { IconName } from "$lib/icons";

  // A way to play on truco's home: a plain sign lying on the bar's table, in the matchbook's
  // inks, the yellow one first and then the dark one. No matches here: the matchbook beside it
  // has them. Same props as BigChoice, which every other home uses.
  interface Props {
    icon: IconName;
    title: string;
    hint: string;
    main?: boolean;
    disabled?: boolean;
    href?: string;
    onclick?: () => void;
  }
  let { title, hint, main = false, disabled = false, href, onclick }: Props = $props();
</script>

{#snippet print()}
  <span class="title">{title}</span>
  <span class="hint">{hint}</span>
{/snippet}

{#if href}
  <a {href} class="sign" class:main>{@render print()}</a>
{:else}
  <button type="button" class="sign" class:main {disabled} {onclick}>{@render print()}</button>
{/if}

<style>
  .sign {
    --paper: #14252c;
    --title: #ffc52e;
    --text: #fff3d2;
    display: block;
    width: 100%;
    border-radius: 6px;
    padding: 1rem 1.25rem;
    background: var(--paper);
    box-shadow:
      0 0 0 1.5px #1d1512,
      0 0.2rem 0.3rem rgb(30 12 2 / 0.35),
      0 0.6rem 1rem rgb(30 12 2 / 0.35);
    text-align: left;
    transition: transform 160ms ease-out;
  }
  .main {
    --paper: #fbb81f;
    --title: #14252c;
    --text: #14252c;
  }
  .sign:disabled {
    opacity: 0.6;
  }
  .sign:not(:disabled):hover {
    transform: translateY(-2px);
  }
  .sign:not(:disabled):active {
    transform: translateY(1px);
  }
  .sign:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 5px;
  }
  .title {
    display: block;
    color: var(--title);
    font-family: "Ranchers", "Arial Black", sans-serif;
    font-size: 1.9rem;
    line-height: 1.05;
  }
  .hint {
    display: block;
    margin-top: 0.2rem;
    color: var(--text);
    font-size: 0.95rem;
    font-weight: 500;
    line-height: 1.3;
  }
  @media (prefers-reduced-motion: reduce) {
    .sign {
      transition: none;
    }
  }
</style>
