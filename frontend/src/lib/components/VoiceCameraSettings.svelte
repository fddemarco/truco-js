<script lang="ts">
  import { SENA_NAMES, SPOTS } from "$lib/avatar/avatar";
  import { flags } from "$lib/flags";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { HARD_SENAS, profile, updateProfile, type HardSena } from "$lib/profile.svelte";
  import { ALTERNATIVES, type Alternative } from "$lib/senas/gestures";
  import Switch from "./Switch.svelte";

  /**
   * Voice cantos and camera señas: both opt-in and off by default. Opting into the camera only
   * puts a camera button at the table; the camera starts off in every game. Everything runs in
   * this browser: the privacy note says so where the choice is made.
   */

  function setGesture(sena: HardSena, value: string) {
    const next = { ...profile.cameraGestures };
    if ((ALTERNATIVES as readonly string[]).includes(value)) next[sena] = value as Alternative;
    else delete next[sena];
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
        {#each HARD_SENAS as sena (sena)}
          <label class="block">
            <span class="block font-semibold"
              >{t("inputs.gestureFor", { sena: SENA_NAMES[sena] })}</span
            >
            <select
              class="input mt-1"
              value={profile.cameraGestures[sena] ?? sena}
              onchange={(e) => setGesture(sena, e.currentTarget.value)}
            >
              <option value={sena}
                >{t("inputs.official")}: {t(`sena.gesture.${SPOTS[sena][0]}` as MessageKey)}</option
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
