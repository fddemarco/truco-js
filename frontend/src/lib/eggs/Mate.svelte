<!-- A mate being served: the termo leans over and pours, the mate steams, and both go. Each
     part's animation lasts the whole show (--show). Decoration only. -->
<svg viewBox="0 0 256 230" aria-hidden="true">
  <ellipse cx="118" cy="214" rx="104" ry="10" fill="rgb(0 0 0 / 0.4)" />
  <!-- the water, between the termo's beak and the mate -->
  <path class="water" d="M112 66c-22 4-30 22-30 52" pathLength="1" />
  <g class="termo">
    <rect x="152" y="70" width="58" height="142" rx="12" fill="#2f7f86" class="edge" />
    <path d="M152 104h58M152 186h58" class="edge" />
    <path d="M166 116v58" stroke="#6fbcc0" stroke-width="7" />
    <path d="M210 96c26 0 26 64 0 64" class="edge" stroke-width="16" />
    <path d="M210 96c26 0 26 64 0 64" stroke="#c9ccd1" stroke-width="7" />
    <path d="M160 70c0-20 6-28 14-28h14c8 0 14 8 14 28z" fill="#c9ccd1" class="edge" />
    <path d="M168 48l-18-8 4-10 26 8z" fill="#c9ccd1" class="edge" />
    <rect x="174" y="24" width="16" height="16" rx="5" fill="#23262e" class="edge" />
  </g>
  <g class="mate">
    <path d="M108 120l34-62" class="edge" stroke-width="13" />
    <path d="M108 120l34-62" stroke="#dfe3e8" stroke-width="6" />
    <path d="M140 61l16-11" class="edge" stroke-width="13" />
    <path d="M140 61l16-11" stroke="#e8c15a" stroke-width="6" />
    <path
      d="M44 126c-16 20-18 56 0 74 14 14 62 14 76 0 18-18 16-54 0-74z"
      fill="#8d4a22"
      class="edge"
    />
    <path d="M46 146c-6 16-4 34 6 44" stroke="#c07a45" stroke-width="7" />
    <!-- a fileteado flower, as on the old ones -->
    <path
      d="M84 150c8 0 8 12 0 14 8 2 8 14 0 14s-8-12 0-14c-8-2-8-14 0-14zM66 164c0-6 14-6 16 0-2 6-16 6-16 0zM102 164c0-6-14-6-16 0 2 6 16 6 16 0z"
      fill="#f2c14e"
    />
    <circle cx="84" cy="164" r="5" fill="#d6402f" />
    <ellipse cx="82" cy="124" rx="42" ry="13" fill="#dfe3e8" class="edge" />
    <ellipse cx="82" cy="123" rx="32" ry="8" fill="#5f8a2c" class="edge" />
    <path d="M60 121c8-4 14 2 20-1s14 0 20-1" stroke="#a9cc5c" stroke-width="4" />
    <path d="M108 120l8-15" class="edge" stroke-width="13" />
    <path d="M107 121l9-16" stroke="#dfe3e8" stroke-width="6" />
  </g>
  <g class="steam">
    <path d="M62 104c-10-12 8-18 0-32s6-18 0-28" />
    <path d="M82 100c-10-12 8-18 0-32s6-18 0-28" />
    <path d="M98 88c-8-10 6-14 0-26" />
  </g>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    overflow: visible;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .edge {
    stroke: #1d120b;
    stroke-width: 4;
  }
  .edge[stroke-width="13"] {
    stroke-width: 13;
  }
  .edge[stroke-width="16"] {
    stroke-width: 16;
  }
  .termo {
    translate: 16px 0;
    transform-origin: 180px 150px;
    animation: pour var(--show) ease-in-out both;
  }
  @keyframes pour {
    0%,
    16%,
    46%,
    100% {
      transform: none;
    }
    24%,
    38% {
      transform: translate(-12px, -36px) rotate(-52deg);
    }
  }
  .water {
    stroke: #bfe6ff;
    stroke-width: 7;
    stroke-dasharray: 1;
    animation: water var(--show) linear both;
  }
  @keyframes water {
    0%,
    24% {
      stroke-dashoffset: 1;
    }
    27%,
    36% {
      stroke-dashoffset: 0;
    }
    39%,
    100% {
      stroke-dashoffset: -1;
    }
  }
  .steam path {
    stroke: rgb(255 255 255 / 0.75);
    stroke-width: 6;
    opacity: 0;
    animation: steam calc(2.4s * var(--pace, 1)) ease-in-out infinite;
  }
  .steam path:nth-child(2) {
    animation-delay: calc(0.8s * var(--pace, 1));
  }
  .steam path:nth-child(3) {
    animation-delay: calc(1.5s * var(--pace, 1));
  }
  @keyframes steam {
    0% {
      opacity: 0;
      transform: translateY(14px);
    }
    40% {
      opacity: 0.9;
    }
    100% {
      opacity: 0;
      transform: translateY(-22px);
    }
  }
  /* Somebody takes a sip. */
  .mate {
    transform-origin: 84px 208px;
    animation: sip var(--show) ease-in-out both;
  }
  @keyframes sip {
    0%,
    54%,
    82%,
    100% {
      transform: none;
    }
    60%,
    76% {
      transform: rotate(14deg);
    }
    64%,
    72% {
      transform: rotate(11deg);
    }
    68% {
      transform: rotate(15deg);
    }
  }
</style>
