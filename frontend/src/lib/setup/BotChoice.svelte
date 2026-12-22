<script lang="ts">
  import BotGrid from "$lib/components/BotGrid.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import TeamBotBuilder from "$lib/components/TeamBotBuilder.svelte";
  import { page } from "$app/state";
  import { t } from "$lib/i18n.svelte";
  import { markerUrl } from "$lib/markers";
  import { botGroups, championOf, shortlist, type BotSources } from "./bots";
  import Sheet from "./Sheet.svelte";
  import { backSheet, closeSheets, openSheet } from "./sheets";

  /**
   * Choosing bots, as floating menus: a few to pick at a tap (and the dice), every bot by Elo
   * one page in, and the team bot builder one more. Draws whichever of them is open: `bots`,
   * `allBots` or `buildBots`.
   */
  interface Props {
    src: BotSources;
    /** The bot chosen now, "" when the seats' bots differ. */
    value: string;
    /** Whom the choice is for. */
    hint: string;
    onPick: (value: string) => void;
    onDice?: () => void;
    /** The builder saved or deleted a bot. */
    onBuilt: () => void;
  }
  let { src, value, hint, onPick, onDice, onBuilt }: Props = $props();

  const sheet = $derived(page.state.sheet);
  const champion = $derived(championOf(src.size));
  const pick = (bot: string) => {
    onPick(bot);
    closeSheets();
  };
</script>

{#if sheet === "bots"}
  <Sheet title={t("setup.bots")} onClose={closeSheets}>
    <div class="mb-3 flex items-center justify-between gap-3">
      <p class="text-sm text-amber-100/80">{hint}</p>
      {#if onDice}
        <button
          type="button"
          class="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-amber-100/15 bg-black/35 px-3 font-bold text-amber-50 hover:border-amber-300/60"
          onclick={() => {
            onDice();
            closeSheets();
          }}><Icon name="dice" class="h-5 w-5" />{t("setup.random")}</button
        >
      {/if}
    </div>
    <ul class="grid grid-cols-2 gap-2.5">
      {#each shortlist(src) as b (b.value)}
        {@const chosen = b.value === value}
        <li>
          <button
            type="button"
            class="flex h-full w-full items-center gap-2.5 rounded-xl border p-2.5 text-left transition hover:border-amber-300/60 {chosen
              ? 'border-amber-400 bg-amber-400/20'
              : 'border-amber-100/15 bg-black/35'}"
            aria-pressed={chosen}
            data-value={b.value}
            onclick={() => pick(b.value)}
          >
            {#if b.marker}<img src={markerUrl(b.marker)} alt="" class="h-9 w-9 shrink-0" />{/if}
            <span class="min-w-0">
              <span class="block truncate leading-tight font-bold text-amber-50">{b.name}</span>
              <span class="block truncate text-sm text-amber-100/75 tabular-nums"
                >{[src.size === 2 ? b.sub : b.value === champion && t("setup.champion"), b.elo]
                  .filter(Boolean)
                  .join(" · ")}</span
              >
            </span>
          </button>
        </li>
      {/each}
    </ul>
    <button
      type="button"
      class="mt-3 flex min-h-12 w-full items-center justify-between border-t border-amber-100/15 pt-3 text-left font-bold text-amber-50"
      onclick={() => openSheet("allBots")}
      >{t(src.size === 2 ? "setup.allBots" : "setup.allBotsBuild")}
      <span class="text-2xl text-amber-100/75" aria-hidden="true">›</span></button
    >
  </Sheet>
{:else if sheet === "allBots"}
  <Sheet title={t("setup.allBots")} wide onClose={closeSheets} onBack={backSheet}>
    {#if src.size > 2}
      <button
        type="button"
        class="mb-5 flex min-h-12 w-full items-center gap-3 rounded-xl border border-dashed border-amber-200/40 px-4 font-bold text-amber-50 hover:border-amber-300"
        onclick={() => openSheet("buildBots")}
        ><Icon name="bot" class="h-6 w-6" />{t("setup.buildBot")}</button
      >
    {/if}
    <BotGrid groups={botGroups(src, value)} {value} onPick={pick} />
  </Sheet>
{:else if sheet === "buildBots"}
  <Sheet title={t("play.tab.teamBots")} wide onClose={closeSheets} onBack={backSheet}>
    <TeamBotBuilder onChange={onBuilt} />
  </Sheet>
{/if}
