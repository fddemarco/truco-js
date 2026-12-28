<script lang="ts">
  import BotGrid from "$lib/components/BotGrid.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import TeamBotBuilder from "$lib/components/TeamBotBuilder.svelte";
  import { page } from "$app/state";
  import { shownElo } from "$lib/elo";
  import { t } from "$lib/i18n.svelte";
  import { markerUrl } from "$lib/markers";
  import type { BotMenu } from "./game";
  import Sheet from "./Sheet.svelte";
  import { backSheet, closeSheets, openSheet } from "./sheets";

  /**
   * Choosing bots, as floating menus: a few to pick at a tap (and the dice), every bot by Elo
   * one page in, and the team bot builder one more. Draws whichever of them is open: `bots`,
   * `allBots` or `buildBots`.
   */
  interface Props {
    menu: BotMenu;
    /** The bot chosen now, "" when the seats' bots differ. */
    value: string;
    /** Whom the choice is for. */
    hint: string;
    onPick: (value: string) => void;
    onDice?: () => void;
    /** The builder saved or deleted a bot. */
    onBuilt: () => void;
  }
  let { menu, value, hint, onPick, onDice, onBuilt }: Props = $props();

  const sheet = $derived(page.state.sheet);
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
      {#each menu.short as b (b.value)}
        {@const chosen = b.value === value}
        <li>
          <button
            type="button"
            class="flex h-full w-full items-center gap-2.5 rounded-xl border p-2.5 text-left transition enabled:hover:border-amber-300/60 disabled:opacity-60 {chosen
              ? 'border-amber-400 bg-amber-400/20'
              : 'border-amber-100/15 bg-black/35'}"
            aria-pressed={chosen}
            data-value={b.value}
            disabled={!!b.locked}
            onclick={() => pick(b.value)}
          >
            {#if b.marker}<img src={markerUrl(b.marker)} alt="" class="h-9 w-9 shrink-0" />{/if}
            <span class="min-w-0">
              <span class="line-clamp-2 leading-tight font-bold text-amber-50">{b.name}</span>
              {#if b.locked}
                <span class="flex items-center gap-1 text-sm leading-tight text-amber-200"
                  ><Icon name="lock" class="h-3.5 w-3.5 shrink-0" />{b.locked}</span
                >
              {:else}
                <span class="block truncate text-sm text-amber-100/75 tabular-nums"
                  >{[b.sub, shownElo(b.elo)].filter(Boolean).join(" · ")}</span
                >
              {/if}
            </span>
          </button>
        </li>
      {/each}
    </ul>
    {#if menu.more}
      <button
        type="button"
        class="mt-3 flex min-h-12 w-full items-center justify-between border-t border-amber-100/15 pt-3 text-left font-bold text-amber-50"
        onclick={() => openSheet("allBots")}
        >{t(menu.builds ? "setup.allBotsBuild" : "setup.allBots")}
        <span class="text-2xl text-amber-100/75" aria-hidden="true">›</span></button
      >
    {/if}
  </Sheet>
{:else if sheet === "allBots"}
  <Sheet title={t("setup.allBots")} wide onClose={closeSheets} onBack={backSheet}>
    {#if menu.builds}
      <button
        type="button"
        class="mb-5 flex min-h-12 w-full items-center gap-3 rounded-xl border border-dashed border-amber-200/40 px-4 font-bold text-amber-50 hover:border-amber-300"
        onclick={() => openSheet("buildBots")}
        ><Icon name="bot" class="h-6 w-6" />{t("setup.buildBot")}</button
      >
    {/if}
    <BotGrid groups={menu.groups(value)} {value} onPick={pick} />
  </Sheet>
{:else if sheet === "buildBots"}
  <Sheet title={t("play.tab.teamBots")} wide onClose={closeSheets} onBack={backSheet}>
    <TeamBotBuilder onChange={onBuilt} />
  </Sheet>
{/if}
