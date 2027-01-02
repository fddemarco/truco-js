<script lang="ts">
  import { nameOf } from "$lib/avatar/names";
  import { avatarSrc, countryOf, type Character } from "$lib/avatar/avatar";
  import Flag from "$lib/avatar/Flag.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n.svelte";
  import { PLAYER, type Row } from "./league";
  import { hasFlags, type Tier } from "./tiers";

  // The league's table of positions. The player's row is lit, and the champion's, where there is one, has its cup.
  let { tier, rows, me }: { tier: Tier; rows: Row[]; me: { name: string; character: Character } } =
    $props();

  const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
  const teamOf = (team: number) => (team === PLAYER ? me : tier.rivals[team - 1]);
</script>

<section aria-labelledby="story-positions">
  <h2 id="story-positions" class="mb-2 text-lg font-black text-amber-200">
    {t("truco.story.table")}
  </h2>
  <table class="w-full text-left" data-testid="positions">
    <thead>
      <tr class="text-sm text-amber-100/70">
        <th scope="col"><span class="sr-only">#</span></th>
        <th scope="col" class="font-semibold">{t("truco.story.team")}</th>
        <th scope="col" class="num"
          ><abbr title={t("truco.story.played")}>{t("truco.story.playedShort")}</abbr></th
        >
        <th scope="col" class="num"
          ><abbr title={t("truco.story.won")}>{t("truco.story.wonShort")}</abbr></th
        >
        <th scope="col" class="num"
          ><abbr title={t("truco.story.lostColumn")}>{t("truco.story.lostShort")}</abbr></th
        >
        <th scope="col" class="num wide"
          ><abbr title={t("truco.story.difference")}>{t("truco.story.differenceShort")}</abbr></th
        >
      </tr>
    </thead>
    <tbody>
      {#each rows as row, i (row.team)}
        {@const who = teamOf(row.team)}
        <tr class:mine={row.team === PLAYER}>
          <td class="min-w-8 pr-2 pl-2 text-right font-bold text-amber-100/80 tabular-nums"
            >{i + 1}</td
          >
          <td class="w-full max-w-0">
            <span class="flex items-center gap-2 py-1.5">
              <img
                src={avatarSrc(who.character)}
                alt=""
                class="h-8 w-8 shrink-0 rounded-full bg-amber-950 object-cover"
              />
              <span class="truncate font-semibold text-amber-50">{nameOf(who)}</span>
              {#if hasFlags(tier.id)}<Flag
                  country={row.team === PLAYER
                    ? "ar"
                    : countryOf(tier.rivals[row.team - 1].character)}
                />{/if}
              {#if tier.series && row.team === tier.rivals.length}
                <span class="shrink-0 text-amber-300" title={t("truco.story.champion")}>
                  <Icon name="trophy" class="h-4 w-4" />
                  <span class="sr-only">{t("truco.story.champion")}</span>
                </span>
              {/if}
            </span>
          </td>
          <td class="num">{row.played}</td>
          <td class="num font-black text-amber-200">{row.won}</td>
          <td class="num">{row.played - row.won}</td>
          <td class="num wide">{signed(row.difference)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>

<style>
  .num {
    min-width: 2.25rem;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  .wide {
    min-width: 3rem;
  }
  abbr {
    text-decoration: none;
  }
  tbody tr {
    border-top: 1px solid rgb(255 236 200 / 0.12);
  }
  .mine {
    background: rgb(251 191 36 / 0.16);
  }
</style>
