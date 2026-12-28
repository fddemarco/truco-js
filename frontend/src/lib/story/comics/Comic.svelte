<script lang="ts">
  import { onMount } from "svelte";
  import { playFile, scoreScene } from "$lib/audio.svelte";
  import { avatarSrc, CHARACTER_NAMES } from "$lib/avatar/avatar";
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n.svelte";
  import type { MessageKey } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";
  import { musicOf, pictureOf, shotsOf, type ComicId, type Shot, type View } from "./comics";

  // A comic over the whole window, one picture at a time, with a dialog box under it as in the
  // consoles of the nineties: who speaks, and their line, letter by letter. A tap ends the line,
  // and the next one brings the next line or the next picture. On a narrow screen the picture is
  // cut at the sides and the camera goes across it.
  // `more` is whether another comic comes after this one.
  let {
    comic,
    more = false,
    onDone,
  }: { comic: ComicId; more?: boolean; onDone: () => void } = $props();

  const shots = $derived(shotsOf(comic));
  let at = $state(0);
  let line = $state(0);
  const shot = $derived(shots[at]);
  const says = $derived(shot.says ?? []);
  /** The picture before stays under the one that comes in. */
  const shown = $derived(at ? [at - 1, at] : [0]);
  let back = $state(false);

  const calm =
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The next pictures are here before their turn.
  $effect(() => {
    for (const next of shots.slice(at + 1, at + 4)) new Image().src = pictureOf(comic, next);
  });

  $effect(() => {
    if (!shot.hold || calm || back) return;
    const timer = setTimeout(next, shot.hold);
    return () => clearTimeout(timer);
  });

  // ---- What is said
  const say = (key: string) => t(`truco.comic.${comic}.${key}` as MessageKey);
  const LETTER_MS = 28;
  /** The picture is seen for a moment before anybody speaks over it. */
  const PAUSE_MS = 700;
  const who = $derived(says[line] ?? null);
  const text = $derived(says.length ? say(`${shot.id}.${line}`) : "");
  let written = $state(0);
  const writing = $derived(written < text.length);

  $effect(() => {
    const { length } = text;
    if (calm || back) {
      written = length;
      return;
    }
    written = 0;
    // A line with a voice is heard, not typed.
    const voice = line + 1 === says.length && shot.voice;
    const pitch = who === "roca" ? 0.7 : who ? 1.5 : 1;
    let timer = setTimeout(write, line ? 0 : PAUSE_MS);
    function write() {
      if (written >= length) return; // a tap has written it all
      if (!written && voice) playFile(voice);
      written += 1;
      const letter = text[written - 1];
      if (!voice && written % 3 === 1 && letter !== " ") playFile("/audio/story/letter.ogg", pitch);
      if (written >= length) return;
      timer = setTimeout(write, /[.,:?!]/.test(letter) ? LETTER_MS * 6 : LETTER_MS);
    }
    return () => clearTimeout(timer);
  });

  // ---- What sounds
  let score: ReturnType<typeof scoreScene> | null = null;
  function sound() {
    const { music, rain } = musicOf(shots, at);
    score?.play(music, rain ? "/audio/story/rain.ogg" : null);
  }
  onMount(() => {
    score = scoreScene();
    sound();
    return () => score?.stop();
  });

  function next() {
    if (writing) {
      written = text.length;
      return sound();
    }
    back = false;
    if (line + 1 < says.length) line += 1;
    else if (at + 1 >= shots.length) return onDone();
    else {
      at += 1;
      line = 0;
    }
    sound();
  }
  /** Going back stops the clock and shows the line whole: whoever does it wants to look. */
  function previous() {
    if (!at && !line) return;
    back = true;
    if (line) line -= 1;
    else {
      at -= 1;
      line = Math.max(0, (shots[at].says?.length ?? 0) - 1);
    }
    sound();
  }
  /** These come in piece by piece, over nothing. */
  const ALONE = ["dark", "halves", "thirds"];

  const STILL: [View, View] = [{ z: 1 }, { x: 0.5, y: 0.5, z: 1.06 }];
  function camera({ wide = STILL, tall, slow = 4 }: Shot): string {
    const [from, to] = wide;
    return [
      `--x0:${from.x ?? 0.5};--y0:${from.y ?? 0.5};--z0:${from.z}`,
      `--x1:${to.x ?? 0.5};--y1:${to.y ?? 0.5};--z1:${to.z}`,
      `--t0:${tall[0]};--t1:${tall[1]};--slow:${slow}s`,
    ].join(";");
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions
  (the button does the same for a keyboard) -->
<dialog
  class="theme-table"
  aria-label={t("truco.comic.title")}
  oncancel={(event) => {
    event.preventDefault();
    onDone();
  }}
  onclick={next}
  onmousedown={(event) => event.preventDefault()}
  onkeydown={(event) => {
    if (event.key === "ArrowRight") next();
    if (event.key === "ArrowLeft") previous();
  }}
  {@attach (el) => el.showModal()}
>
  <div class="bar">
    <span class="progress" aria-hidden="true"
      ><span style:width="{((at + 1) / shots.length) * 100}%"></span></span
    >
    <button
      type="button"
      class="skip"
      aria-label={t("truco.comic.mute")}
      aria-pressed={profile.muted}
      onclick={(event) => {
        event.stopPropagation();
        updateProfile({ muted: !profile.muted });
      }}><Icon name={profile.muted ? "mute" : "sound"} class="h-5 w-5" /></button
    >
    <button
      type="button"
      class="skip"
      onclick={(event) => {
        event.stopPropagation();
        onDone();
      }}>{t("truco.comic.skip")}</button
    >
  </div>
  <div class="room">
    <div class="stage">
      {#each shown as i (i)}
        {@const each = shots[i]}
        <div
          class="shot {each.enter}"
          class:under={i !== at}
          class:gone={i !== at && ALONE.includes(shot.enter)}
          aria-hidden={i !== at}
          data-shot={each.id}
        >
          <div class="camera" style={camera(each)}>
            <img
              src={pictureOf(comic, each)}
              alt={say(`${each.id}.alt`)}
              class:shake={each.shake}
              draggable="false"
            />
            {#each each.words ?? [] as words (words.text)}
              <p
                class={words.as}
                style:--x="{words.x}%"
                style:--tall="{words.tall ?? words.x}%"
                style:top="{words.y}%"
                style:max-width="{words.width}%"
                style:--size={words.size}
                style:rotate="{words.tilt ?? 0}deg"
                style:--late="{words.late ?? 0}s"
              >
                {say(words.text)}
              </p>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </div>
  <div class="foot">
    <div class="box" class:silent={!text}>
      {#if who}
        <img class="face" src={avatarSrc(who)} alt="" draggable="false" />
        <span class="name">{CHARACTER_NAMES[who]}</span>
      {/if}
      <!-- All of it is there from the start, so that no word jumps to the next line. -->
      <p class="line" class:told={!who} aria-hidden="true">
        {text.slice(0, written)}<span class="unwritten">{text.slice(written)}</span>
      </p>
      <p class="sr-only" aria-live="polite">{text}</p>
      {#if text && !writing}<span class="more" aria-hidden="true"></span>{/if}
    </div>
    <button
      type="button"
      class="skip"
      disabled={!at && !line}
      onclick={(event) => {
        event.stopPropagation();
        previous();
      }}>{t("truco.comic.back")}</button
    >
    <!-- svelte-ignore a11y_autofocus -->
    <button type="button" class="btn btn-primary go" autofocus
      >{t(
        !more && at + 1 >= shots.length && line + 1 >= says.length
          ? "truco.comic.end"
          : "truco.comic.next",
      )}</button
    >
  </div>
</dialog>

<style>
  dialog {
    display: flex;
    width: 100vw;
    max-width: none;
    height: 100dvh;
    max-height: none;
    flex-direction: column;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
      env(safe-area-inset-left);
    background: #0d0a0a;
    cursor: pointer;
    user-select: none;
  }
  .bar {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.4rem 0.75rem;
  }
  .progress {
    height: 4px;
    flex: 1;
    overflow: hidden;
    border-radius: 2px;
    background: rgb(255 244 226 / 0.18);
  }
  .progress span {
    display: block;
    height: 100%;
    background: var(--color-amber-300);
    transition: width 0.3s;
  }
  .skip {
    min-height: 2.75rem;
    padding-inline: 0.75rem;
    color: #fff4e2;
    font-weight: 700;
  }
  .skip:disabled {
    visibility: hidden;
  }
  /* The box: its letters are large, its edge is double, and it is always as tall. */
  .foot {
    display: grid;
    flex: none;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 0.4rem 0.75rem;
    padding: 0.4rem 0.75rem 0.6rem;
  }
  .foot .skip {
    justify-self: start;
  }
  .box {
    position: relative;
    display: flex;
    min-height: 6.9rem;
    grid-column: 1 / -1;
    align-items: center;
    gap: 0.9rem;
    border: 3px solid #fff4e2;
    border-radius: 0.6rem;
    margin-top: 0.7rem;
    padding: 0.8rem 1.6rem 0.8rem 0.8rem;
    background: linear-gradient(#2b2f6b, #14163a);
    box-shadow:
      0 0 0 3px #14163a,
      0 0 0 5px #b98a3e,
      inset 0 0 0 2px #0b0c22;
    color: #fff;
  }
  .silent {
    visibility: hidden;
  }
  .face {
    width: 4.5rem;
    height: 4.5rem;
    flex: none;
    border: 2px solid #fff4e2;
    border-radius: 0.35rem;
    background: #6f86c9;
    object-fit: cover;
  }
  .name {
    position: absolute;
    top: -0.95rem;
    left: 0.9rem;
    border: 2px solid #fff4e2;
    border-radius: 0.35rem;
    padding: 0.05rem 0.7rem;
    background: #7a1f2b;
    font-weight: 800;
  }
  .line {
    flex: 1;
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1.35;
    text-shadow: 1px 2px 0 #07081a;
  }
  .told {
    padding-left: 0.6rem;
    color: #ffe9b8;
  }
  .unwritten {
    visibility: hidden;
  }
  .more {
    position: absolute;
    right: 0.8rem;
    bottom: 0.6rem;
    border: 0.45rem solid transparent;
    border-top-color: var(--color-amber-300);
    border-bottom: 0;
    animation: more 0.9s steps(2) infinite;
  }
  @keyframes more {
    to {
      translate: 0 0.35rem;
    }
  }
  .go {
    min-width: 9rem;
    min-height: 2.75rem;
    justify-content: center;
    font-size: 1.05rem;
  }
  @media (min-width: 800px), (max-height: 480px) {
    .foot {
      width: min(100%, 76rem);
      grid-template-columns: auto 1fr auto;
      align-self: center;
    }
    .box {
      min-height: 6.4rem;
      grid-column: 2;
      grid-row: 1;
    }
    .foot .skip {
      grid-column: 1;
    }
    .line {
      font-size: 1.35rem;
    }
  }
  /* A phone on its side has no room for all that. */
  @media (max-height: 480px) {
    .box {
      min-height: 4.4rem;
      padding-block: 0.4rem;
    }
    .face {
      width: 3.4rem;
      height: 3.4rem;
    }
    .line {
      font-size: 1.05rem;
    }
  }
  /* The stage is as large as fits, from the picture's own shape to one a little wider than tall. */
  .room {
    display: grid;
    min-height: 0;
    flex: 1;
    place-items: center;
    container-type: size;
  }
  .stage {
    position: relative;
    overflow: hidden;
    width: min(100cqw, 179.17cqh);
    height: min(100cqh, max(55.81cqw, min(100cqh, 90.9cqw)));
    background: #000;
    container-type: size;
  }
  .shot {
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: #000;
  }
  .gone {
    visibility: hidden;
  }
  .camera {
    position: absolute;
    top: 0;
    left: 0;
    width: 179.17cqh;
    height: 100cqh;
    transform: translate(
        calc(var(--x1) * (100cqw - 179.17cqh * var(--z1))),
        calc(var(--y1) * (100cqh - 100cqh * var(--z1)))
      )
      scale(var(--z1));
    transform-origin: 0 0;
    animation: camera var(--slow) ease-in-out;
  }
  .under .camera {
    animation: none;
  }
  .camera img {
    width: 100%;
    max-width: none;
    height: 100%;
  }
  .camera p {
    position: absolute;
    left: var(--x);
    width: max-content;
    color: #17100f;
    font-size: calc(var(--size) * 1cqh);
    font-weight: 800;
    line-height: 1.1;
    text-align: center;
    text-wrap: balance;
    translate: -50% -50%;
    animation: say 0.3s ease-out calc(0.35s + var(--late)) backwards;
  }
  .caption {
    border: 0.5cqh solid #17100f;
    padding: 0.8cqh 2.2cqh;
    background: #ffe08a;
  }
  .shout {
    font-style: italic;
    font-weight: 900;
    animation-name: shout;
  }
  /* A narrow stage: from side to side, with no zoom. */
  @container (max-aspect-ratio: 1.6) {
    .camera {
      transform: translateX(calc(var(--t1) * (100cqw - 179.17cqh)));
      animation-name: across;
    }
    .camera p {
      left: var(--tall);
    }
  }

  .shot:not(.under) {
    animation: fade 0.5s ease-out;
  }
  .shot.dark:not(.under) {
    animation: dark 1s ease-out;
  }
  .shot.wipe:not(.under) {
    animation: wipe 0.55s ease-in-out;
  }
  .shot.push:not(.under) {
    animation: push 0.45s cubic-bezier(0.2, 0.8, 0.3, 1);
  }
  .shot.iris:not(.under) {
    animation: iris 0.9s ease-in-out;
  }
  .shot.flash:not(.under) {
    animation: flash 0.45s ease-out;
  }
  .shot.halves:not(.under) {
    animation: halves 1.8s;
  }
  .shot.thirds:not(.under) {
    animation: thirds 3.8s;
  }
  .shake {
    animation: shake 0.16s linear 0.5s 10;
  }

  @keyframes camera {
    from {
      transform: translate(
          calc(var(--x0) * (100cqw - 179.17cqh * var(--z0))),
          calc(var(--y0) * (100cqh - 100cqh * var(--z0)))
        )
        scale(var(--z0));
    }
  }
  @keyframes across {
    0%,
    20% {
      transform: translateX(calc(var(--t0) * (100cqw - 179.17cqh)));
    }
  }
  @keyframes say {
    from {
      opacity: 0;
      scale: 0.85;
    }
  }
  @keyframes shout {
    from {
      opacity: 0;
      scale: 1.8;
    }
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @keyframes dark {
    0% {
      opacity: 0;
      filter: brightness(0);
    }
    35% {
      opacity: 1;
      filter: brightness(0);
    }
  }
  @keyframes wipe {
    from {
      clip-path: inset(0 100% 0 0);
    }
    to {
      clip-path: inset(0);
    }
  }
  @keyframes push {
    from {
      transform: translateX(100%);
    }
  }
  @keyframes iris {
    from {
      clip-path: circle(0% at 50% 45%);
    }
    to {
      clip-path: circle(80% at 50% 45%);
    }
  }
  @keyframes flash {
    0% {
      filter: brightness(3);
      transform: scale(1.12);
    }
    45% {
      transform: scale(0.99) translateX(0.8%);
    }
    70% {
      transform: translateX(-0.5%);
    }
  }
  /* The two halves of a picture, and the three strips of another, one after the other. */
  @keyframes halves {
    0% {
      clip-path: inset(0 100% 0 0);
    }
    20%,
    75% {
      clip-path: inset(0 50.4% 0 0);
    }
    100% {
      clip-path: inset(0);
    }
  }
  @keyframes thirds {
    0% {
      clip-path: inset(0 0 100% 0);
    }
    10%,
    40% {
      clip-path: inset(0 0 66.4% 0);
    }
    50%,
    85% {
      clip-path: inset(0 0 32.7% 0);
    }
    100% {
      clip-path: inset(0);
    }
  }
  @keyframes shake {
    50% {
      transform: translateX(0.35%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .shot.shot,
    .camera,
    .camera p,
    .more,
    .shake {
      animation: none;
    }
  }
</style>
