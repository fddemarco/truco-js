<script lang="ts">
  import type { RulesView } from "$lib/api/client";
  import { SIGNALS, SPOTS } from "$lib/avatar/avatar";
  import { SIGNAL_NAMES } from "$lib/avatar/names";
  import Examples from "$lib/guide/Examples.svelte";
  import KeyList from "$lib/guide/KeyList.svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { inThisBuild, keyLabel, PLAY_COMMANDS, type PlayCommand } from "$lib/keys";
  import { bindings, profile } from "$lib/profile.svelte";
  import { appScreen } from "$lib/screen.svelte";
  import { variantsOf } from "$lib/setup/variants";
  import { TRUCO_EXAMPLES } from "$lib/tutorial/guide";
  import Avatar from "./Avatar.svelte";
  import ControlScheme from "./ControlScheme.svelte";

  /**
   * How to play truco: the controls at the top, then examples with cards for someone new to it,
   * and the signals with the face that makes each one (the other games': guide/GuideView).
   * `rules`: the variants of the table it is opened at, said first.
   * `link`: a last line that leads to the rulebook, where it isn't on the same page.
   */
  let { link = true, rules }: { link?: boolean; rules?: RulesView } = $props();
  const variants = $derived(
    rules
      ? variantsOf({
          target: 0,
          chains: rules.own_points,
          falta: rules.falta,
          flor: rules.flor,
          early_fold: rules.early_fold === 2 ? 2 : 1,
          pica_pica: rules.pica_pica,
        })
      : [],
  );

  const keys = $derived(bindings());
  // The keys a player needs most, in the order of play.
  const MAIN: PlayCommand[] = [
    "card1",
    "card2",
    "card3",
    "quiero",
    "no_quiero",
    "envido",
    "real_envido",
    "falta_envido",
    "truco",
    "son_buenas",
    "fold",
    "look_left",
    "look_right",
  ];
  const rest = PLAY_COMMANDS.filter((c) => inThisBuild(c) && !MAIN.includes(c));
  const listed = (commands: PlayCommand[]) =>
    commands.map((c) => ({ key: keyLabel(keys[c]), does: t(`keys.cmd.${c}` as MessageKey) }));
  const heading = "text-lg font-black text-slate-900";
</script>

<div class="space-y-6 text-sm">
  {#if variants.length}
    <section class="space-y-2" data-testid="table-variants">
      <h2 class={heading}>{t("howto.variants")}</h2>
      <ul class="space-y-2">
        {#each variants as v (v)}
          <li>
            <p class="font-bold text-slate-900">{t(`variant.${v}.name`)}</p>
            <p class="text-slate-700">{t(`variant.${v}`)}</p>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <section class="space-y-2" data-testid="guide-controls">
    <h2 class={heading}>{t("guide.controls")}</h2>
    <ControlScheme />
    <KeyList keys={listed(MAIN)} testid="howto-keys" />
    {#if appScreen.keys}
      <details>
        <summary class="cursor-pointer py-1 font-semibold text-slate-700">
          {t("howto.moreKeys")}
        </summary>
        <KeyList keys={listed(rest)} />
      </details>
    {/if}
  </section>

  <section class="space-y-2">
    <h2 class={heading}>{t("guide.examples")}</h2>
    <Examples examples={TRUCO_EXAMPLES} />
  </section>

  <section>
    <h2 class={heading}>{t("howto.signals.title")}</h2>
    <p class="mb-2 text-slate-600">{t("howto.signals")}</p>
    <ul class="grid gap-2 sm:grid-cols-2" data-testid="howto-signals">
      {#each SIGNALS as s (s)}
        <li class="flex items-center gap-3 rounded-xl bg-slate-50 p-2">
          <Avatar character={profile.character} label={SIGNAL_NAMES[s]} signal={s} class="w-16" />
          <div class="min-w-0 flex-1">
            <p class="font-bold text-slate-900">{SIGNAL_NAMES[s]}</p>
            <p class="text-slate-700">{t(`signal.gesture.${SPOTS[s][0]}` as MessageKey)}</p>
          </div>
          {#if appScreen.keys}<kbd
              class="mr-1 min-w-8 rounded-md border border-slate-300 bg-white px-2 text-center font-mono font-bold"
              aria-label={t("howto.signals.key")}>{keyLabel(keys[s]) || "—"}</kbd
            >{/if}
        </li>
      {/each}
    </ul>
  </section>

  {#if link}
    <p class="text-slate-600">
      {t("howto.more")}
      <a class="font-semibold text-indigo-700 underline" href="/truco/rules">{t("nav.rules")}</a>
    </p>
  {/if}
</div>
