<script lang="ts">
  import ProfilePage from "$lib/profile/ProfilePage.svelte";
</script>

<!-- It fills what the window leaves under the bar: only the faces scroll. -->
<div class="absolute inset-0 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-6">
  <ProfilePage />
</div>
