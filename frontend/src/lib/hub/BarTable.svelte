<!--
  The bar's table behind the hub and truco's home: the menus' wood, pale in the sun, so what is
  written on it is dark; by night the same wood with the lights off, and pale writing.
-->
<div class="table-top" aria-hidden="true"><div class="sun"></div></div>

<style>
  .table-top {
    position: fixed;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    background:
      linear-gradient(rgb(243 200 138 / 0.66), rgb(232 184 118 / 0.66)),
      url("/ui/wood-grain.webp") 0 0 / 56rem,
      #c08a50;
  }
  /* The window's light across it, with the shadow of its bars. */
  .sun {
    position: absolute;
    inset: -60% -10%;
    transform: rotate(-24deg);
    background: linear-gradient(
      90deg,
      transparent 12%,
      rgb(255 244 214 / 0.5) 12.4% 26%,
      transparent 26.4% 28%,
      rgb(255 244 214 / 0.5) 28.4% 42%,
      transparent 42.4% 62%,
      rgb(255 244 214 / 0.36) 62.4% 76%,
      transparent 76.4% 78%,
      rgb(255 244 214 / 0.36) 78.4% 92%,
      transparent 92.4%
    );
  }
  :global(:root[data-theme="night"]) .table-top {
    background:
      linear-gradient(rgb(30 13 8 / 0.72), rgb(22 9 8 / 0.8)),
      url("/ui/wood-grain.webp") 0 0 / 56rem,
      #1a0d08;
  }
  :global(:root[data-theme="night"]) .sun {
    display: none;
  }
</style>
