<script lang="ts">
  import { SPOTS } from "$lib/avatar/avatar";
  import { SIGNAL_NAMES } from "$lib/avatar/names";
  import { flags } from "$lib/flags";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { HARD_SIGNALS, profile, updateProfile, type HardSignal } from "$lib/profile.svelte";
  import { ALTERNATIVES, type Alternative } from "$lib/signals/gestures";
  import Switch from "./Switch.svelte";

  /**
   * Voice calls and camera signals: both opt-in and off by default. Opting into the camera only
   * puts a camera button at the table; the camera starts off in every game. Everything runs in
   * this browser: the privacy note says so where the choice is made.
   */

  function setGesture(signal: HardSignal, value: string) {
    const next = { ...profile.cameraGestures };
    if ((ALTERNATIVES as readonly string[]).includes(value)) next[signal] = value as Alternative;
    else delete next[signal];
    updateProfile({ cameraGestures: next });
  }
</script>

<div class="space-y-5 text-sm">
  <section class="space-y-2">
    <Switch
      checked={profile.voice}
      label={t("inputs.voice")}
      hint={t("inputs.voiceHint")}
      onchange={(voice) => updateProfile({ voice })}
    />
  </section>

  <section class="space-y-3">
    <Switch
      checked={profile.camera}
      label={t("inputs.camera")}
      hint={`${t("inputs.cameraHint")} ${t(flags.interactive ? "inputs.cameraBoth" : "inputs.cameraStrict")}`}
      onchange={(camera) => updateProfile({ camera })}
    />

    {#if profile.camera}
      <div class="space-y-2 sm:pl-4">
        <p class="text-xs text-slate-600">{t("inputs.gestureHint")}</p>
        {#each HARD_SIGNALS as signal (signal)}
          <label class="block">
            <span class="block font-semibold"
              >{t("inputs.gestureFor", { signal: SIGNAL_NAMES[signal] })}</span
            >
            <select
              class="input mt-1"
              value={profile.cameraGestures[signal] ?? signal}
              onchange={(e) => setGesture(signal, e.currentTarget.value)}
            >
              <option value={signal}
                >{t("inputs.official")}: {t(
                  `signal.gesture.${SPOTS[signal][0]}` as MessageKey,
                )}</option
              >
              {#each ALTERNATIVES as g (g)}
                <option value={g}>{t(`inputs.gesture.${g}` as MessageKey)}</option>
              {/each}
            </select>
          </label>
        {/each}
      </div>
    {/if}
  </section>

  <p class="note text-xs" data-testid="inputs-privacy">
    {t("inputs.privacy")}
  </p>
</div>
