<script lang="ts">
  import { RATES, rateAfter, SPEEDS, type SpeedId } from "./game";

  // How the speed climbs with each ball found (B3.2): the chosen one bright, the others behind.
  // With `found`, a dot says where the game is.
  let { speed, found }: { speed: SpeedId; found?: number } = $props();

  const LAST = 15; // balls found at the right edge: every curve is flat by then
  const [W, H] = [120, 44];
  const TOP = Math.max(...SPEEDS.map((s) => RATES[s][1])) * 1.08;
  const x = (n: number) => (Math.min(n, LAST) / LAST) * W;
  const y = (rate: number) => H - (rate / TOP) * H;
  const curve = (s: SpeedId) =>
    Array.from({ length: LAST * 2 + 1 }, (_, i) => i / 2)
      .map((n, i) => `${i ? "L" : "M"}${x(n).toFixed(1)} ${y(rateAfter(s, n)).toFixed(1)}`)
      .join("");
</script>

<svg viewBox="-3 -3 {W + 6} {H + 6}" class="w-full" aria-hidden="true">
  <path d="M0 0V{H}H{W}" fill="none" stroke="currentColor" stroke-opacity="0.3" />
  {#each SPEEDS as s (s)}
    <path
      d={curve(s)}
      fill="none"
      stroke={s === speed ? "#fbbf24" : "currentColor"}
      stroke-opacity={s === speed ? 1 : 0.22}
      stroke-width={s === speed ? 2.2 : 1.2}
      stroke-linecap="round"
    />
  {/each}
  {#if found !== undefined}
    <circle cx={x(found)} cy={y(rateAfter(speed, found))} r="3.2" fill="#fff7e0" />
  {/if}
</svg>
