<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import Home from "$lib/components/Home.svelte";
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
    void goto("/ball/play", { replaceState: true });
  }
</script>

<Home game="ball">
  {#snippet play(Choice)}
    <div class="space-y-3">
      <Choice
        main
        icon="play"
        title={t(going ? "ball.resume" : "ball.play")}
        hint={t("ball.way", {
          cups: options.cups,
          speed: t(`ball.speed.${options.speed}`).toLowerCase(),
        }) +
          (options.party ? `. ${t("play.party")}` : "") +
          (going ? `. ${t("ball.count", { n: going.found })}` : "")}
        href="/ball/play"
      />
      <Choice
        icon="sliders"
        title={t("ball.new")}
        hint={t("ball.newHint")}
        onclick={() => openSheet("ball")}
      />
      {#if best}
        <p class="text-center text-sm font-semibold" data-testid="records">
          {t("ball.best", { n: best })}
        </p>
      {/if}
    </div>
  {/snippet}
</Home>

{#if page.state.sheet === "ball"}
  <NewGame {options} {records} loses={going !== null} onStart={start} onClose={closeSheets} />
{/if}
