<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import Fosforos from "./Fosforos.svelte";
  import { purse } from "./purse.svelte";

  // The way into the shop from the home screen, printed like truco's signs ($lib/hub/PlaySign),
  // with what there is to spend.
</script>

<a href="/shop" class="sign" aria-label={t("shop.open", { n: purse.fosforos })}>
  <span class="title">{t("shop.title")}</span>
  <span class="text-lg"><Fosforos n={purse.fosforos} /></span>
</a>

<style>
  .sign {
    display: grid;
    justify-items: center;
    gap: 0.15rem;
    border-radius: 6px;
    padding: 0.7rem 1.4rem;
    background: #14252c;
    box-shadow:
      0 0 0 1.5px #1d1512,
      0 0.2rem 0.3rem rgb(30 12 2 / 0.35),
      0 0.6rem 1rem rgb(30 12 2 / 0.35);
    color: #fff3d2;
    transform: rotate(1.5deg);
  }
  .sign:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 5px;
  }
  .title {
    color: #ffc52e;
    font-family: "Ranchers", "Arial Black", sans-serif;
    font-size: 1.9rem;
    line-height: 1.05;
  }
</style>
