<script lang="ts">
  import { PAGE, type Words } from "./comics";

  // The words over a drawing: a balloon with its tail, a caption or a shout. Everything is measured in the
  // page's width (cqw), so a comic is the same one at any size.
  let { words, text }: { words: Words; text: string } = $props();

  const tail = $derived(words.tail);
  const upright = $derived(tail?.side === "top" || tail?.side === "bottom");
</script>

<p
  class={words.as}
  style:left="{(words.x / PAGE.width) * 100}%"
  style:top="{(words.y / PAGE.height) * 100}%"
  style:max-width="{(words.width / PAGE.width) * 100}cqw"
>
  {#if words.as === "shout"}
    <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M4 30L34 28L26 6L62 18L82 2L104 17L134 1L142 20L176 8L170 30L197 34L178 51L198 72L166 72L172 94L138 81L116 98L94 82L62 97L54 79L20 91L30 68L2 66L22 48Z"
      />
    </svg>
  {/if}
  {#if tail}
    <svg
      class="tail {tail.side}"
      viewBox="0 0 40 44"
      style={upright ? `left: ${tail.at}%` : `top: ${tail.at}%`}
      aria-hidden="true"
    >
      <path d="M5 0Q8 24 {20 + (tail.lean ?? -6)} 42Q28 26 35 0" />
    </svg>
  {/if}
  <span>{text}</span>
</p>

<style>
  p {
    position: absolute;
    width: max-content;
    color: #17100f;
    font-weight: 800;
    line-height: 1.12;
    text-align: center;
    white-space: pre-line;
    transform: translate(-50%, -50%);
  }
  span {
    position: relative;
  }
  .speech {
    border: 0.75cqw solid #17100f;
    border-radius: 6cqw;
    padding: 2.2cqw 3.6cqw;
    background: #fffdf6;
    font-size: 5cqw;
  }
  .caption {
    border: 0.75cqw solid #17100f;
    padding: 1.4cqw 2.6cqw;
    background: #ffe08a;
    font-size: 4.3cqw;
  }
  .shout {
    white-space: nowrap;
    padding: 8cqw 6.5cqw;
    font-size: 8.4cqw;
    font-style: italic;
    font-weight: 900;
    letter-spacing: 0.02em;
    rotate: -5deg;
  }
  .shout svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    fill: #fffdf6;
    stroke: #17100f;
    stroke-width: 1cqw;
    stroke-linejoin: round;
  }
  .shout path {
    vector-effect: non-scaling-stroke;
  }
  /* Over the balloon's own line, so that the two are one shape. */
  .tail {
    position: absolute;
    width: 5.6cqw;
    height: 6.2cqw;
    fill: #fffdf6;
    stroke: #17100f;
    stroke-width: 5.4;
    stroke-linejoin: round;
  }
  .bottom {
    top: calc(100% - 0.1cqw);
    translate: -50% 0;
  }
  .top {
    bottom: calc(100% - 0.1cqw);
    translate: -50% 0;
    transform: rotate(180deg);
  }
  .left {
    right: calc(100% - 0.4cqw);
    translate: 0 -50%;
    transform: rotate(90deg);
  }
  .right {
    left: calc(100% - 0.4cqw);
    translate: 0 -50%;
    transform: rotate(-90deg);
  }
</style>
