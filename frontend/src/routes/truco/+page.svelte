<script lang="ts">
  import { page } from "$app/state";
  import GameHome from "$lib/components/GameHome.svelte";
  import HomeMenu from "$lib/components/HomeMenu.svelte";
  import { lookAt } from "$lib/look/look.svelte";
</script>

<!-- Truco's own home is laid on its painted banner; any other look takes the home every
     game has. -->
{#if lookAt(page.url.pathname) === "classic"}<HomeMenu />{:else}<GameHome game="truco" />{/if}
