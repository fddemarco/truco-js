<script lang="ts">
  import { page } from "$app/state";
  import GameHome from "$lib/components/GameHome.svelte";
  import HomeMenu from "$lib/components/HomeMenu.svelte";
  import { arcadeGame } from "$lib/look/look.svelte";
</script>

<!-- Truco's own home is laid on its painted banner; the arcade look takes the one every other
     game has. -->
{#if arcadeGame(page.url.pathname)}<GameHome game="truco" />{:else}<HomeMenu />{/if}
