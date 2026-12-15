<script lang="ts">
  import { SENA_NAMES, SPOTS } from "$lib/avatar/avatar";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { CAMERA_WHEN, type CameraWhen } from "$lib/inputs";
  import { HARD_SENAS, profile, updateProfile, type HardSena } from "$lib/profile.svelte";
  import { ALTERNATIVES, type Alternative } from "$lib/senas/gestures";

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

<div class="max-w-xl space-y-5 text-sm">
  <p
    class="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-emerald-900"
    data-testid="inputs-privacy"
  >
    {t("inputs.privacy")}
  </p>

  <section class="space-y-2">
    <label class="flex items-start gap-2">
      <input
        type="checkbox"
        class="mt-0.5"
        checked={profile.voice}
        onchange={(e) => updateProfile({ voice: e.currentTarget.checked })}
      />
      <span>
        <span class="block font-semibold">{t("inputs.voice")}</span>
        <span class="block text-xs text-slate-600">{t("inputs.voiceHint")}</span>
      </span>
    </label>
  </section>

  <section class="space-y-3">
    <label class="flex items-start gap-2">
      <input
        type="checkbox"
        class="mt-0.5"
        checked={profile.camera}
        onchange={(e) => updateProfile({ camera: e.currentTarget.checked })}
      />
      <span>
        <span class="block font-semibold">{t("inputs.camera")}</span>
        <span class="block text-xs text-slate-600">{t("inputs.cameraHint")}</span>
      </span>
    </label>

    {#if profile.camera}
      <fieldset class="space-y-1 pl-6">
        <legend class="font-semibold">{t("inputs.cameraWhen")}</legend>
        {#each CAMERA_WHEN as when (when)}
          <label class="flex items-center gap-2">
            <input
              type="radio"
              name="camera-when"
              checked={profile.cameraWhen === when}
              onchange={() => updateProfile({ cameraWhen: when as CameraWhen })}
            />
            {t(`inputs.cameraWhen.${when}` as MessageKey)}
          </label>
        {/each}
      </fieldset>

      <div class="space-y-2 pl-6">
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
                <option value={g}>{t(`lab.senas.do.${g}` as MessageKey)}</option>
              {/each}
            </select>
          </label>
        {/each}
      </div>
    {/if}
  </section>
</div>
