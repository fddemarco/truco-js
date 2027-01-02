<script lang="ts">
  import { beforeNavigate } from "$app/navigation";
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import CameraTest from "$lib/dev/CameraTest.svelte";
  import MediaSheet, { TABS, type Tab } from "$lib/dev/MediaSheet.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import Switch from "$lib/components/Switch.svelte";
  import TimeSliders from "$lib/components/TimeSliders.svelte";
  import {
    choose,
    FLAG_NAMES,
    FLAGS,
    flags,
    IN_APP,
    LEFT_OUT,
    PUBLISHED,
    readChosen,
    type Flag,
    type FlagName,
  } from "$lib/flags";
  import { ENTRIES, offered, type GameEntry } from "$lib/games";
  import { GAME_TIMES } from "$lib/gameTimes";
  import { describeChanges, EDIT_URL, publishedInMain } from "$lib/publish";
  import {
    changesOf,
    draftOf,
    emptyDraft,
    withDraft,
    writePublished,
    type Audience,
    type Change,
    type InApp,
    type Published,
  } from "$lib/published";
  import {
    nextOutcome,
    OUTCOMES,
    refundAll,
    setNextOutcome,
    settlePending,
  } from "$lib/shop/pretend";
  import { levelsReached, ACHIEVEMENTS } from "$lib/achievements/award";
  import { setCounts } from "$lib/achievements/book.svelte";
  import { unlocked } from "$lib/achievements/notices.svelte";
  import Matchsticks from "$lib/shop/Matchsticks.svelte";
  import { addMatchsticks, emptyPurse, purse } from "$lib/shop/purse.svelte";
  import { OFFER } from "$lib/shop/offer";
  import { askPrices, restore } from "$lib/shop/till.svelte";
  import { openSheet } from "$lib/setup/sheets";
  import { setStory, story } from "$lib/story/story.svelte";
  import { TIER_IDS } from "$lib/story/tiers";
  import { forgetTimes } from "$lib/times.svelte";

  // The developer build's switches ($lib/flags). Only for whoever makes the app, so its words
  // are here and not in the messages.
  const VIEWS: { as: Audience; name: string }[] = [
    { as: "site", name: "The site" },
    { as: "app", name: "The app" },
  ];
  const GAME_STATES = {
    off: "Not there",
    soon: "Coming soon",
    ready: "Playable",
    deprecated: "Deprecated",
  };
  const SAID: Record<string, string> = {
    ...GAME_STATES,
    on: "yes",
    off: "no",
    "in use": "in use",
    "its own": "the usual",
    none: "none",
  };
  const RESULTS = {
    bought: "Bought",
    pending: "Left pending (cash)",
    cancelled: "Cancelled",
    failed: "Failed",
  };

  const chosen = readChosen();
  let as = $state(chosen.as);
  let next = $state(withDraft(PUBLISHED, chosen.draft));
  const draft = $derived(draftOf(PUBLISHED, next));
  const changes = $derived(changesOf(PUBLISHED, draft));

  // The flags are read as the app starts: keep each change, and start again on the way out.
  let stale = false;
  function keep() {
    choose({ ...readChosen(), as, draft });
    stale = true;
  }
  /** The times are kept as they are moved, and need no new start. */
  function timed() {
    next.times = withDraft(PUBLISHED, readChosen().draft).times;
  }
  /** Go and try something as it is now, from a new start. */
  function tryAt(path: string, tuning = false) {
    choose({ ...readChosen(), tuning });
    location.assign(path);
  }
  const shows = (name: FlagName) =>
    !LEFT_OUT.includes(name) &&
    next.features[name][as] &&
    !(as === "app" && (FLAGS[name] as Flag).notInApp);
  const playable = $derived(
    offered(ENTRIES, shows("everyGame"), next.games)
      .filter((game) => !game.soon)
      .map((game) => game.id),
  );
  beforeNavigate(({ to, willUnload, cancel }) => {
    if (!stale || willUnload || !to) return;
    cancel();
    location.assign(to.url);
  });

  function look(audience: Audience) {
    as = audience;
    keep();
  }
  function turn(name: FlagName, audience: Audience, on: boolean) {
    next.features[name][audience] = on;
    keep();
  }
  /** Off for everyone, and back as it was released. */
  function deprecate(name: FlagName, on: boolean) {
    const { site, app } = PUBLISHED.features[name];
    next.features[name] = on ? { site: false, app: false, deprecated: true } : { site, app };
    keep();
  }
  function put(id: string, state: InApp | "off") {
    if (state === "off") delete next.games[id];
    else next.games[id] = state;
    keep();
  }
  let media = $state<Tab | null>(null);
  let testing = $state(false);
  /** What an avatar can say as the MVP. */
  function say(character: string, words: string[]) {
    next.voices[character] = words;
    keep();
  }
  function discard() {
    next = withDraft(PUBLISHED, emptyDraft()) as Published;
    forgetTimes();
    keep();
  }
  /** Why the app can't have a game yet. */
  const missing = (game: GameEntry) => (game.soon ? "it is still being made" : null);
  const nameOf = (id: string) =>
    (FLAGS as Record<string, Flag>)[id]?.what ??
    ENTRIES.find((g) => g.id === id)?.name ??
    (CHARACTER_NAMES as Record<string, string>)[id] ??
    id;
  /** What a change is of: the site, the app, or a time by its words. */
  function sideOf({ name, of, time }: Change): string {
    if (time) return GAME_TIMES[name]?.[time]?.what ?? time;
    return {
      site: "site",
      app: "app",
      game: "app",
      feature: "for everyone",
      time: "",
      voices: "voices",
    }[of];
  }

  // Publishing: the file as it would be, over what `main` has, to paste on GitHub.
  let reading = $state(false);
  let main = $state.raw<Published | null>(null);
  let problem = $state<string | null>(null);
  let copied = $state<string | null>(null);
  const toPublish = $derived(main && changesOf(main, draft));
  const file = $derived(main && writePublished(withDraft(main, draft)));
  const words = $derived(toPublish?.length ? describeChanges(toPublish) : null);
  async function publish() {
    reading = true;
    problem = copied = null;
    try {
      main = await publishedInMain();
    } catch (err) {
      main = null;
      const why = err instanceof Error ? err.message : String(err);
      problem = `Could not read what main has (${why}). Try again.`;
    } finally {
      reading = false;
    }
  }
  async function copy(what: string, text: string) {
    problem = copied = null;
    try {
      await navigator.clipboard.writeText(text);
      copied = `Copied: ${what}.`;
    } catch {
      problem = "The browser didn't allow the copy. Copy it by hand, from See the file.";
    }
  }

  let outcome = $state(nextOutcome());
  async function purchases(change: () => void) {
    change();
    await restore();
  }

  const LEAGUES = ["Local", "Provincial", "National", "World"];
  /** The story with every champion beaten: only Rock is left. */
  function startStoryAtTheEnd() {
    const all = [...TIER_IDS];
    setStory({ hero: story().hero ?? "rookie", won: all, beaten: all });
    storyAt = LEAGUES.at(-1)!;
  }
  /** The story with the leagues before one won, to try it. */
  let storyAt = $state<string | null>(null);
  function startStoryAt(tier: number) {
    setStory({ hero: story().hero ?? "rookie", won: TIER_IDS.slice(0, tier) });
    storyAt = LEAGUES[tier];
  }

  const winAll = () =>
    setCounts(
      Object.fromEntries(
        Object.entries(ACHIEVEMENTS).flatMap(([game, { list }]) =>
          list.map((each) => [`${game}.${each.id}`, each.levels.at(-1)!.goal]),
        ),
      ),
    );
  /** Truco's first two, as if they had just been won. */
  const showUnlocked = () =>
    unlocked.add(
      ACHIEVEMENTS.truco.list
        .slice(0, 2)
        .map((achievement) => ({ game: "truco", achievement, level: achievement.levels[0] })),
    );
</script>

<div class="mx-auto max-w-2xl space-y-6">
  <PageHeader
    title="Features"
    intro="What you change here is seen only in this browser, until you publish it."
    back="/"
    backLabel="Home"
  />

  <!-- First, and with the shop off too: what is added waits in the purse. -->
  <section class="card flex flex-wrap items-center justify-between gap-3" aria-label="Matchsticks">
    <p class="text-lg font-black" role="status"><Matchsticks n={purse.matchsticks} /></p>
    <button
      type="button"
      class="btn btn-primary min-h-12 px-5 text-base"
      onclick={() => addMatchsticks(9999)}>Add 9999 matchsticks</button
    >
  </section>

  <section class="card space-y-3">
    <h2 class="text-lg font-black">See this browser as</h2>
    <div class="flex flex-wrap gap-4">
      {#each VIEWS as view (view.as)}
        <label class="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
          <input
            type="radio"
            name="view"
            class="h-5 w-5"
            checked={as === view.as}
            onchange={() => look(view.as)}
          />{view.name}
        </label>
      {/each}
    </div>
  </section>

  <section class="card space-y-2">
    <h2 class="text-lg font-black">Look and listen</h2>
    <p class="text-sm">
      The animations, the pictures and the sounds, without playing. The MVP's scenes are where each
      one's voices are chosen.
    </p>
    <div class="flex flex-wrap gap-2">
      {#each Object.entries(TABS) as [tab, name] (tab)}
        <button type="button" class="btn" onclick={() => (media = tab as Tab)}>{name}</button>
      {/each}
    </div>
  </section>

  {#each FLAG_NAMES as name (name)}
    {@const flag: Flag = FLAGS[name]}
    {@const old = !!next.features[name].deprecated}
    <section class="card space-y-2" aria-label={flag.what}>
      <div class="flex items-start justify-between gap-3">
        <h2 class="font-black">{flag.what}</h2>
        {#if shows(name)}
          <button type="button" class="btn shrink-0 text-sm" onclick={() => tryAt(flag.at)}
            >Try it</button
          >
        {/if}
      </div>
      {#if name === "voiceAndCamera" && shows(name)}
        <p class="text-sm">
          <button type="button" class="btn mr-2 text-sm" onclick={() => (testing = true)}
            >Measure the camera</button
          >How many of your signals it reads right, in a minute.
        </p>
      {/if}
      {#if LEFT_OUT.includes(name)}
        <p class="text-sm">
          This version doesn't carry its code: publish it and it comes with the next one, or try it
          with <code>make dev</code>.
        </p>
      {/if}
      {#if flag.needs}
        <p class="text-sm">Needs: {FLAGS[flag.needs as FlagName].what}.</p>
      {/if}
      {#if old}
        <p class="text-sm">Off for everyone: what is left is deleting its code.</p>
      {:else}
        <Switch
          label="Site"
          hint={IN_APP && flag.server ? "There is no server on the phone." : undefined}
          checked={next.features[name].site}
          onchange={(on) => turn(name, "site", on)}
        />
        {#if flag.notInApp}
          <p class="text-sm"><b>App:</b> it can't, {flag.notInApp}.</p>
        {:else}
          <Switch
            label="App"
            checked={next.features[name].app}
            onchange={(on) => turn(name, "app", on)}
          />
        {/if}
      {/if}
      <Switch
        label="Deprecated"
        hint="Nobody has it, on the site or in the app."
        checked={old}
        onchange={(on) => deprecate(name, on)}
      />
    </section>
  {/each}

  <section class="card space-y-2">
    <h2 class="text-lg font-black">The app's games</h2>
    <p class="text-sm">A deprecated one isn't on the site either.</p>
    {#each ENTRIES as game (game.id)}
      {@const lacks = missing(game)}
      <label class="flex min-h-11 items-center justify-between gap-4 text-sm">
        <span class="min-w-0">
          <span class="block font-semibold">{game.name}</span>
          {#if lacks}<span class="block text-xs text-slate-600">It can't be played: {lacks}.</span
            >{/if}
        </span>
        <select
          class="input w-40 shrink-0"
          value={next.games[game.id] ?? "off"}
          onchange={(e) => put(game.id, e.currentTarget.value as InApp | "off")}
        >
          {#each Object.entries(GAME_STATES) as [state, said] (state)}
            <option value={state} disabled={state === "ready" && !!lacks}>{said}</option>
          {/each}
        </select>
      </label>
    {/each}
  </section>

  <section class="card space-y-2" aria-label="Times on screen">
    <h2 class="text-lg font-black">Times on screen</h2>
    <p class="text-sm">
      How long each thing that happens in a game is seen, for the site and the app. <b>Try it</b> opens
      the game with a panel to change them as you play and see each one again. Making one much longer
      can shorten the pause between hands.
    </p>
    {#each ENTRIES.filter((game) => GAME_TIMES[game.id]) as game (game.id)}
      <details class="rounded-lg border border-slate-200 p-3">
        <summary class="min-h-8 cursor-pointer font-semibold"
          >{game.name}{next.times[game.id] ? " (changed)" : ""}</summary
        >
        <div class="space-y-3 pt-2">
          {#if playable.includes(game.id)}
            <button
              type="button"
              class="btn text-sm"
              aria-label="Try {game.name}"
              onclick={() => tryAt(`/${game.id}/local`, true)}>Try it</button
            >
          {:else}
            <p class="text-sm">As you see this browser, it can't be played.</p>
          {/if}
          <TimeSliders game={game.id} times={GAME_TIMES[game.id]} onchange={timed} />
        </div>
      </details>
    {/each}
  </section>

  <section class="card space-y-4" aria-label="Publish">
    <h2 class="text-lg font-black">Publish</h2>
    {#if changes.length}
      <ul class="list-disc space-y-1 pl-5 text-sm">
        {#each changes as change (`${change.of} ${change.name} ${change.time}`)}
          <li>
            {nameOf(change.name)}, {sideOf(change)}: {SAID[change.from] ?? change.from} →
            <b>{SAID[change.to] ?? change.to}</b>
          </li>
        {/each}
      </ul>
      <p class="text-sm">
        It is published with a pull request that you open on GitHub. It counts once it is merged and
        a version comes out.
      </p>
      <div class="flex flex-wrap gap-2">
        {#if IN_APP}
          <p class="text-sm">Nothing is published from the phone: do it on the site.</p>
        {:else}
          <button type="button" class="btn btn-primary" disabled={reading} onclick={publish}
            >{reading ? "Preparing…" : "Publish"}</button
          >
        {/if}
        <button type="button" class="btn" disabled={reading} onclick={discard}>Discard</button>
      </div>
      {#if file && words}
        <ol class="list-decimal space-y-3 pl-5 text-sm" aria-label="Steps to publish">
          <li>
            <button type="button" class="btn text-sm" onclick={() => copy("the file", file)}
              >Copy the file</button
            >
          </li>
          <li>
            <a class="btn text-sm" href={EDIT_URL} target="_blank" rel="noreferrer"
              >Open it on GitHub</a
            >
            <span class="mt-1 block">Select everything there and paste over it.</span>
          </li>
          <li>
            <b>Commit changes</b>, with <b>Create a new branch</b> and not straight to main. As the
            title:
            <span class="font-semibold">{words.title}</span>
          </li>
          <li>
            <button
              type="button"
              class="btn text-sm"
              onclick={() => copy("the description", words.body)}>Copy the description</button
            >
            <span class="mt-1 block"
              >Paste it in the pull request. <b>Files changed</b> must hold only these changes.</span
            >
          </li>
        </ol>
        <details class="text-sm">
          <summary class="min-h-8 cursor-pointer">See the file</summary>
          <textarea class="input h-48 font-mono text-xs" readonly aria-label="The file" value={file}
          ></textarea>
        </details>
      {:else if main}
        <p role="status">That is already in main: a version is still to come out.</p>
      {/if}
      {#if copied}<p role="status" class="text-sm">{copied}</p>{/if}
    {:else}
      <p class="text-sm">No changes: this is what came out with this version.</p>
    {/if}
    {#if problem}<p role="alert" class="font-semibold text-red-700">{problem}</p>{/if}
  </section>

  {#if flags.shop}
    <section class="card space-y-4">
      <h2 class="text-lg font-black">Shop</h2>
      <button type="button" class="btn" onclick={emptyPurse}>Start from scratch</button>
      <label class="block space-y-1">
        <span class="block text-sm font-semibold"
          >The next purchase with money (a test, it charges nothing)</span
        >
        <select class="input" bind:value={outcome} onchange={() => setNextOutcome(outcome)}>
          {#each OUTCOMES as each (each)}<option value={each}>{RESULTS[each]}</option>{/each}
        </select>
      </label>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn" onclick={() => purchases(settlePending)}
          >Settle the pending ones</button
        >
        <button type="button" class="btn" onclick={() => purchases(refundAll)}
          >Refund everything</button
        >
        {#if flags.payments}
          <button
            type="button"
            class="btn"
            onclick={async () => {
              await askPrices();
              openSheet(OFFER);
            }}>See the full Ignitro offer</button
          >
        {/if}
      </div>
    </section>
  {/if}

  {#if flags.achievements}
    <section class="card space-y-4">
      <h2 class="text-lg font-black">Achievements</h2>
      <p>This browser has {levelsReached().length} levels.</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn" onclick={winAll}>Win them all</button>
        <button type="button" class="btn" onclick={() => setCounts({})}>Start from scratch</button>
        <button type="button" class="btn" onclick={showUnlocked}>See the notice</button>
      </div>
    </section>
  {/if}

  {#if flags.story}
    <section class="card space-y-4">
      <h2 class="text-lg font-black">Story</h2>
      <p>Deletes this browser's story and leaves it at the start of a league.</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn" onclick={() => setStory({})}>From scratch</button>
        {#each LEAGUES as league, i (league)}
          <button type="button" class="btn" onclick={() => startStoryAt(i)}>{league}</button>
        {/each}
        <button
          type="button"
          class="btn"
          onclick={() => setStory({ hero: story().hero ?? "rookie", won: [...TIER_IDS] })}
          >All won</button
        >
        <button type="button" class="btn" onclick={startStoryAtTheEnd}>The end</button>
        <button
          type="button"
          class="btn"
          onclick={() =>
            setStory({
              hero: story().hero ?? "rookie",
              won: [...TIER_IDS],
              beaten: [...TIER_IDS],
              final: true,
            })}>Finished</button
        >
      </div>
      {#if storyAt}<p role="status" class="text-sm">Ready for the {storyAt} league.</p>{/if}
    </section>
  {/if}
</div>

{#if media}
  <MediaSheet bind:tab={media} voices={next.voices} onvoices={say} onClose={() => (media = null)} />
{/if}
{#if testing}<CameraTest onClose={() => (testing = false)} />{/if}
