---
paths:
  - "frontend/src/lib/settings/**"
  - "frontend/src/routes/settings/**"
  - "frontend/src/lib/components/*Settings.svelte"
  - "frontend/src/lib/components/PanelDialog.svelte"
  - "frontend/src/lib/components/Switch.svelte"
---

# The settings

- **One menu everywhere** (`frontend/src/lib/settings/SettingsMenu.svelte`): at `/settings/<tab>`, and over every game's table in `SettingsDialog.svelte` (opened by `TableMenu` and truco's `GameTable`).
  Its rules are in `docs/table-design.md`, Screens and chrome.
- **A setting places itself:** a file in `lib/settings/blocks/`, found by a glob, whose default export is a `SettingsBlock` (`settings.ts`): its `tab`, its `order` there, its `title` (a message key) and the `component` that draws it.
  Don't list the settings anywhere.
  - The component takes no title or card around it, reads and writes the profile itself, and applies each change at once.
  - `only: "<game>"` is for what one game has: only its table offers it, and the page says so.
    `atTable` decides it by the game for anything else (`() => false`: only on the page).
  - `defaults` gives it a Restablecer: `profileDefaults(...fields)` for fields of the profile, `timingDefaults` for the speeds.
- **The tabs** are `SETTINGS_TABS` in `settings.ts`. One with nothing to show at a place isn't there.
  Add a setting to a tab before adding a tab: they have to fit across a phone.
- When a tab is renamed or a setting moves, `MOVED` keeps the old links working.
- `Switch.svelte` is the on or off control, `PanelDialog.svelte` the panel over a table (how to play uses it too).
