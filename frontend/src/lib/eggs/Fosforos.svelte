<script lang="ts">
  // Five fósforos fall into a tally's square, in the order the points are drawn (Scoreboard),
  // and light up one after the other. Each is drawn upright, its head on top, then placed.
  const PLACES = [
    { x: 40, y: 120, turn: 0 }, // left
    { x: 120, y: 40, turn: 90 }, // top
    { x: 200, y: 120, turn: 180 }, // right
    { x: 120, y: 200, turn: -90 }, // bottom
    { x: 120, y: 120, turn: 45, long: true }, // the diagonal
  ];
</script>

<svg viewBox="0 0 240 240" aria-hidden="true">
  {#each PLACES as p, i (i)}
    <g transform="translate({p.x} {p.y}) rotate({p.turn})">
      <g class="match" style="--i: {i}">
        <g transform={p.long ? "scale(1 1.25)" : undefined}>
          <rect x="-5" y="-62" width="10" height="134" rx="2" fill="#e8c88a" class="edge" />
          <path d="M-2-50V66" stroke="#f8e3b4" stroke-width="2.5" />
          <ellipse cy="-66" rx="9" ry="13" fill="#d6402f" class="edge" />
          <ellipse class="burnt edge" cy="-66" rx="9" ry="13" fill="#2b211c" />
        </g>
        <g transform="translate(0 {p.long ? -86 : -70}) rotate({-p.turn})">
          <g class="flame">
            <circle r="38" fill="url(#fosforo-glow)" />
            <path
              d="M0-44c4 14 18 22 18 38 0 12-8 20-18 20s-18-8-18-20c0-16 14-24 18-38z"
              fill="#f58b1f"
            />
            <path
              d="M0-24c3 9 10 14 10 24 0 7-4 12-10 12S-10 7-10 0c0-10 7-15 10-24z"
              fill="#ffe27a"
            />
          </g>
        </g>
      </g>
    </g>
  {/each}
  <defs>
    <radialGradient id="fosforo-glow">
      <stop offset="0" stop-color="#ffb84a" stop-opacity="0.65" />
      <stop offset="1" stop-color="#ffb84a" stop-opacity="0" />
    </radialGradient>
  </defs>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    overflow: visible;
    fill: none;
    stroke-linecap: round;
  }
  .edge {
    stroke: #1d120b;
    stroke-width: 3;
  }
  .match {
    animation: drop calc(0.7s * var(--pace, 1)) cubic-bezier(0.3, 0.8, 0.4, 1.15)
      calc(var(--i) * 0.45s * var(--pace, 1)) both;
  }
  @keyframes drop {
    from {
      opacity: 0;
      transform: translate(30px, -160px) rotate(150deg) scale(1.5);
    }
    40% {
      opacity: 1;
    }
  }
  /* Lit in the order they fell; they burn down together. */
  .flame {
    animation:
      light calc(4.6s * var(--pace, 1)) ease-out calc((3.4s + var(--i) * 0.3s) * var(--pace, 1))
        both,
      flicker 0.24s ease-in-out infinite alternate;
    transform-origin: 0 10px;
  }
  @keyframes light {
    0% {
      opacity: 0;
      scale: 0.1;
    }
    7% {
      opacity: 1;
      scale: 1.4;
    }
    14%,
    80% {
      opacity: 1;
      scale: 1;
    }
    100% {
      opacity: 0;
      scale: 0.2;
    }
  }
  @keyframes flicker {
    from {
      transform: skewX(-4deg) scaleY(0.94);
    }
    to {
      transform: skewX(5deg) scaleY(1.07);
    }
  }
  .burnt {
    opacity: 0;
    animation: burn calc(3s * var(--pace, 1)) ease-in calc((4s + var(--i) * 0.3s) * var(--pace, 1))
      forwards;
  }
  @keyframes burn {
    to {
      opacity: 1;
    }
  }
</style>
