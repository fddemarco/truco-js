<script lang="ts">
  import PageHeader from "$lib/components/PageHeader.svelte";
  import Switch from "$lib/components/Switch.svelte";
  import { chooseFlags, FLAG_NAMES, FLAGS, flags, IN_APP, preset, type Flag } from "$lib/flags";
  import {
    nextOutcome,
    OUTCOMES,
    refundAll,
    setNextOutcome,
    settlePending,
  } from "$lib/shop/pretend";
  import { addFosforos, emptyPurse, purse } from "$lib/shop/purse.svelte";
  import { restore } from "$lib/shop/till.svelte";

  // The developer build's switches ($lib/flags). Only for whoever makes the app, so its words
  // are here and not in the messages.
  const PRESETS = [
    { name: "Como la app", flags: preset("app") },
    { name: "Como el sitio", flags: preset("site") },
    {
      name: "Todo prendido",
      flags: Object.fromEntries(FLAG_NAMES.map((f) => [f, true])) as typeof flags,
    },
  ];
  const RESULTS = {
    bought: "Se compra",
    pending: "Queda pendiente (efectivo)",
    cancelled: "Se cancela",
    failed: "Falla",
  };
  let next = $state(nextOutcome());
  async function purchases(change: () => void) {
    change();
    await restore();
  }
</script>

<div class="mx-auto max-w-2xl space-y-6">
  <PageHeader
    title="Funciones"
    intro="Qué se ve en este navegador. No le cambia nada a nadie más, y la app de Google Play no tiene esta página."
    back="/"
    backLabel="Inicio"
  />

  <section class="card space-y-4">
    <div class="flex flex-wrap gap-2">
      {#each PRESETS as { name, flags: these } (name)}
        <button type="button" class="btn" onclick={() => chooseFlags(these)}>{name}</button>
      {/each}
    </div>
    {#each FLAG_NAMES as name (name)}
      {@const flag: Flag = FLAGS[name]}
      <Switch
        label={flag.what}
        hint="App: {flag.app ? 'sí' : 'no'}. Sitio: {flag.site ? 'sí' : 'no'}.{IN_APP && flag.server
          ? ' En el teléfono no hay servidor.'
          : ''}"
        checked={flags[name]}
        onchange={(on) => chooseFlags({ ...flags, [name]: on })}
      />
    {/each}
  </section>

  {#if flags.shop}
    <section class="card space-y-4">
      <h2 class="text-lg font-black">Tienda</h2>
      <p>Tenés {purse.fosforos} fósforos.</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn" onclick={() => addFosforos(1000)}>Sumar 1000</button>
        <button type="button" class="btn" onclick={emptyPurse}>Empezar de cero</button>
      </div>
      <label class="block space-y-1">
        <span class="block text-sm font-semibold"
          >La próxima compra con plata (de prueba, no cobra)</span
        >
        <select class="input" bind:value={next} onchange={() => setNextOutcome(next)}>
          {#each OUTCOMES as outcome (outcome)}<option value={outcome}>{RESULTS[outcome]}</option
            >{/each}
        </select>
      </label>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn" onclick={() => purchases(settlePending)}
          >Acreditar pendientes</button
        >
        <button type="button" class="btn" onclick={() => purchases(refundAll)}>Devolver todo</button
        >
      </div>
    </section>
  {/if}
</div>
