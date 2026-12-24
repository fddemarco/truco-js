<script lang="ts">
  import { play } from "$lib/audio.svelte";
  import type { IconName } from "$lib/icons";
  import { t } from "$lib/i18n.svelte";
  import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
  import Icon from "./Icon.svelte";
  import Switch from "./Switch.svelte";

  /**
   * Music and effects: each with a big button that turns it off and back to where it was, and
   * its volume. Letting go of the effects' slider plays one, to hear how loud they are.
   */
  type Volume = "musicVolume" | "sfxVolume";
  const VOLUMES = [
    { key: "musicVolume", label: "settings.music", on: "music", off: "musicOff" },
    { key: "sfxVolume", label: "settings.sfx", on: "sound", off: "mute" },
  ] as const satisfies { key: Volume; label: string; on: IconName; off: IconName }[];

  /** What each goes back to when it is turned on again. */
  const last: Record<Volume, number> = {
    musicVolume: profile.musicVolume || DEFAULT_PROFILE.musicVolume,
    sfxVolume: profile.sfxVolume || DEFAULT_PROFILE.sfxVolume,
  };
  const heard = (key: Volume) => !profile.muted && profile[key] > 0;

  function set(key: Volume, value: number) {
    if (value) last[key] = value;
    updateProfile({ [key]: value, ...(value ? { muted: false } : {}) });
  }
  function sample(key: Volume) {
    if (key === "sfxVolume") play("card");
  }
  function toggle(key: Volume) {
    set(key, heard(key) ? 0 : profile[key] || last[key]);
    sample(key);
  }
</script>

<div class="space-y-4">
  {#each VOLUMES as { key, label, on, off } (key)}
    {@const percent = Math.round(profile[key] * 100)}
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 transition {heard(
          key,
        )
          ? 'border-indigo-500 bg-indigo-100 text-indigo-700'
          : 'border-slate-200 text-slate-400'}"
        aria-label={t(label)}
        aria-pressed={heard(key)}
        onclick={() => toggle(key)}
      >
        <Icon name={heard(key) ? on : off} class="h-7 w-7" />
      </button>
      <label class="block min-w-0 flex-1 text-sm">
        <span class="flex justify-between gap-2 font-semibold">
          <span>{t(label)}</span><span class="tabular-nums">{percent}%</span>
        </span>
        <input
          class="mt-1 h-8 w-full {heard(key) ? '' : 'opacity-50'}"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={profile[key]}
          aria-label={t(label)}
          aria-valuetext="{percent}%"
          oninput={(e) => set(key, Number(e.currentTarget.value))}
          onchange={() => sample(key)}
        />
      </label>
    </div>
  {/each}
  <Switch
    checked={profile.muted}
    label={t("settings.mute")}
    onchange={(muted) => updateProfile({ muted })}
  />
</div>
