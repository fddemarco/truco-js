<script lang="ts">
  /** The red mark on the corner of a button that leads to something waiting for the player. What it
   * is goes in `label`, for screen readers. Its parent is `position: relative`. */
  let { label }: { label: string } = $props();
</script>

<span class="waiting" data-testid="waiting"
  ><span aria-hidden="true">!</span><span class="sr-only">{label}</span></span
>

<style>
  .waiting {
    position: absolute;
    z-index: 1;
    top: -0.45rem;
    right: -0.45rem;
    display: grid;
    width: 1.5rem;
    height: 1.5rem;
    place-items: center;
    border: 2px solid #fff;
    border-radius: 999px;
    background: #c81e1e;
    box-shadow: 0 0.1rem 0.3rem rgb(0 0 0 / 0.45);
    color: #fff;
    font-size: 0.95rem;
    font-weight: 900;
    line-height: 1;
  }
</style>
