<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";
  import CharacterPicker from "./CharacterPicker.svelte";

  // The player's name and face, as the others at the table see them.
</script>

<div class="space-y-4">
  <label class="block max-w-sm">
    <span class="text-sm font-semibold">{t("profile.name")}</span>
    <input
      class="input mt-1"
      maxlength="40"
      value={profile.name}
      onchange={(e) => {
        if (e.currentTarget.value.trim()) updateProfile({ name: e.currentTarget.value });
      }}
    />
  </label>
  <div>
    <p class="mb-1 text-sm font-semibold">{t("profile.character")}</p>
    <CharacterPicker
      value={profile.character}
      onChange={(c) => c && updateProfile({ character: c })}
    />
  </div>
</div>
