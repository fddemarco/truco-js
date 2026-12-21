<script lang="ts">
  import { avatarPortrait } from "$lib/avatar/avatar";
  import Icon from "$lib/components/Icon.svelte";
  import MarkerBadge from "$lib/components/MarkerBadge.svelte";
  import type { TableView } from "./types";
  import { t } from "$lib/i18n.svelte";

  // The seats of a game: who has joined and is online, the link to share, joining an open
  // seat, and (for the host, who created the game) freeing a seat whose player lost it. Any
  // table game: `gameName` names it in the invite, `seatNote` adds the game's word on a seat
  // (truco: its team). Before the start, a countdown to the time the server drops the game
  // if its seats aren't all taken (`lobby_until`; `offset` is the server's clock minus this
  // device's).
  let {
    view,
    offset = 0,
    mySeats,
    isHost,
    url,
    gameName,
    name = $bindable(""),
    onJoin,
    onReset,
    seatNote,
  }: {
    view: TableView;
    offset?: number;
    mySeats: number[];
    isHost: boolean;
    url: string;
    gameName: string;
    name?: string;
    onJoin: (seat: number) => void;
    onReset: (seat: number) => void;
    seatNote?: (seat: number) => string | null;
  } = $props();

  const canJoin = $derived(!mySeats.length);

  let now = $state(Date.now());
  $effect(() => {
    if (view.started || !view.lobby_until) return;
    const timer = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(timer);
  });
  const left = $derived(
    !view.started && view.lobby_until
      ? Math.max(0, Math.ceil((view.lobby_until - offset - now) / 1000))
      : null,
  );
  const countdown = $derived(
    left === null ? "" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`,
  );
  let copied = $state(false);
  let linkInput: HTMLInputElement | undefined = $state();

  // The invite: one line naming the game, and the link. On phones (and most desktops) the
  // system's share sheet sends it to WhatsApp, Telegram or any other app; where there is
  // none, direct WhatsApp and Telegram links do.
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const invite = $derived(t("game.invite", { game: gameName }));
  const whatsapp = $derived(`https://wa.me/?text=${encodeURIComponent(`${invite} ${url}`)}`);
  const telegram = $derived(
    `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(invite)}`,
  );

  async function share() {
    try {
      await navigator.share({ text: invite, url });
    } catch (e) {
      // Closing the share sheet is no error; any other failure copies the link instead.
      if ((e as DOMException)?.name !== "AbortError") await copy();
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      // No clipboard API (a page served over plain http on the local network): the old way.
      linkInput?.select();
      copied = document.execCommand?.("copy") ?? false;
    }
    if (copied) setTimeout(() => (copied = false), 2000);
  }
</script>

<section class="theme-table table-panel mx-auto mb-4 max-w-2xl space-y-4 rounded-2xl p-5">
  <h1 class="text-xl font-black tracking-wide text-amber-200">
    {view.started ? t("game.joinTitle") : t("game.waiting")}
  </h1>

  {#if left !== null}
    <p class="text-sm text-amber-100/90" role="timer" data-testid="lobby-countdown">
      {t("game.lobbyCloses", { time: countdown })}
    </p>
  {/if}

  {#if !view.started}
    <div class="space-y-2 text-sm">
      <p>{t("game.share")}</p>
      <div class="flex flex-wrap gap-2">
        {#if canShare}
          <button class="btn btn-primary flex-1 justify-center py-2 text-base" onclick={share}>
            <Icon name="share" />{t("game.shareInvite")}
          </button>
        {:else}
          <a
            class="btn flex-1 justify-center"
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer">WhatsApp</a
          >
          <a
            class="btn flex-1 justify-center"
            href={telegram}
            target="_blank"
            rel="noopener noreferrer">Telegram</a
          >
        {/if}
      </div>
      <div class="flex gap-2">
        <input
          bind:this={linkInput}
          class="input flex-1 font-mono text-xs"
          readonly
          value={url}
          aria-label="URL"
        />
        <button class="btn" onclick={copy}>
          <Icon name="link" class="h-4 w-4" />{copied ? t("game.copied") : t("game.copyLink")}
        </button>
      </div>
    </div>
  {/if}

  {#if canJoin}
    <input class="input max-w-xs" placeholder={t("play.name")} bind:value={name} />
  {/if}

  <ul class="grid gap-2 sm:grid-cols-2">
    {#each view.seats as s (s.seat)}
      <li class="flex items-center gap-3 rounded-xl bg-black/20 p-2" data-seat={s.seat}>
        <div class="relative shrink-0">
          <img src={avatarPortrait(s.character)} alt="" class="h-10 w-10 rounded-full" />
          <MarkerBadge marker={s.marker} class="-top-1.5 -left-1.5 h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold">
            {s.name}
            {#if mySeats.includes(s.seat)}<span class="text-amber-300">· {t("game.you")}</span>{/if}
          </p>
          <p class="text-xs text-slate-400">
            {#if seatNote?.(s.seat)}{seatNote(s.seat)} ·{/if}
            {#if s.kind === "bot"}
              Bot
            {:else if !s.joined}
              {t("game.seatOpen")}
            {:else if s.online}
              <span class="text-emerald-400">{t("game.online")}</span>
            {:else}
              <span class="text-red-400">{t("game.away")}</span>
            {/if}
          </p>
        </div>
        {#if s.kind === "human" && !s.joined && canJoin}
          <button class="btn btn-primary" onclick={() => onJoin(s.seat)}>{t("game.join")}</button>
        {:else if isHost && s.kind === "human" && s.joined && !mySeats.includes(s.seat)}
          <button class="btn" title={t("game.resetHint")} onclick={() => onReset(s.seat)}>
            {t("game.resetSeat")}
          </button>
        {/if}
      </li>
    {/each}
  </ul>

  {#if canJoin && !view.seats.some((s) => s.kind === "human" && !s.joined)}
    <p class="text-sm text-slate-400">{t("game.noSeats")}</p>
  {/if}
</section>
