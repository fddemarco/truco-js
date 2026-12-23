<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import BigChoice from "$lib/components/BigChoice.svelte";
  import GameHome from "$lib/components/GameHome.svelte";
  import { t } from "$lib/i18n.svelte";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import { newGame, recordKey, type Options } from "./game";
  import NewGame from "./NewGame.svelte";
  import { gameSave, loadOptions, optionsSave, recordsSave } from "./store";

  // The cup game's home: go on with the game left half way (or play one like the last), or
  // choose the cups and the speed.
  const saved = gameSave.load();
  const going = saved && saved.found + saved.missed > 0 ? saved : null;
  const options = going?.options ?? loadOptions();
  const records = recordsSave.load() ?? {};
  const best = records[recordKey(options)];

  function start(next: Options) {
    optionsSave.save(next);
    gameSave.save(newGame(next));
    // Over the menu's own history entry: going back from the table lands on this page.
    void goto("/bolita/play", { replaceState: true });
  }
</script>

<GameHome game="bolita">
  {#snippet play()}
    <div class="space-y-3">
      <BigChoice
        main
        icon="play"
        title={t(going ? "bolita.resume" : "bolita.play")}
        hint={t("bolita.way", {
          cups: options.cups,
          speed: t(`bolita.speed.${options.speed}`).toLowerCase(),
        }) +
          (options.party ? `. ${t("play.party")}` : "") +
          (going ? `. ${t("bolita.count", { n: going.found })}` : "")}
        href="/bolita/play"
      />
      <BigChoice
        icon="sliders"
        title={t("bolita.new")}
        hint={t("bolita.newHint")}
        onclick={() => openSheet("bolita")}
      />
      {#if best}
        <p class="text-center text-sm font-semibold text-amber-100/85" data-testid="records">
          {t("bolita.best", { n: best })}
        </p>
      {/if}
    </div>
  {/snippet}
</GameHome>

{#if page.state.sheet === "bolita"}
  <NewGame {options} {records} loses={going !== null} onStart={start} onClose={closeSheets} />
{/if}
