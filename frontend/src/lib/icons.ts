/**
 * Line icons for the menus (24×24, stroke only, drawn with currentColor by Icon.svelte).
 * Keep them simple: they sit beside a label, never alone without an aria-label.
 */
export const ICONS = {
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  pause: '<path d="M8 4v16"/><path d="M16 4v16"/>',
  previous: '<polygon points="19 4 8 12 19 20 19 4"/><path d="M5 5v14"/>',
  next: '<polygon points="5 4 16 12 5 20 5 4"/><path d="M19 5v14"/>',
  repeat:
    '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  notes:
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/>',
  learn:
    '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/><path d="M22 10v6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  shop: '<path d="M4 10v10h16V10"/><path d="M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M10 20v-5h4v5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 13.5a7 7 0 0 1 4 6.5"/>',
  controls:
    '<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 12h4"/><path d="M8 10v4"/><circle cx="15.5" cy="11" r="1"/><circle cx="18" cy="13.5" r="1"/>',
  sound:
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
  mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="m16 9 6 6"/><path d="m22 9-6 6"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  musicOff:
    '<path d="M9 18V9.5"/><path d="M9.5 4.9 21 3v11.5"/><circle cx="6" cy="18" r="3"/><path d="M20 18a3 3 0 0 1-4-4"/><path d="M3 3l18 18"/>',
  speed:
    '<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/><circle cx="12" cy="14" r="1"/>',
  brush:
    '<path d="M9.5 14.5 19 5a2.1 2.1 0 0 0-3-3l-9.5 9.5"/><path d="M7 13a4 4 0 0 0-4 4c0 2-1 3-1 3 3 1 8 .5 8-4a3 3 0 0 0-3-3z"/>',
  cards:
    '<rect x="3" y="6" width="10" height="15" rx="1.5"/><path d="M9 3.5 10.6 3a1.5 1.5 0 0 1 1.9 1L21 18a1.5 1.5 0 0 1-1 1.9l-3.5 1"/>',
  language:
    '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v4"/><path d="M8 21h8"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  trophy:
    '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3"/><path d="M7 5H4v2a3 3 0 0 0 3 3"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 4v4"/><circle cx="12" cy="3" r="1"/><path d="M9 13h.01"/><path d="M15 13h.01"/><path d="M9 17h6"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01"/><path d="M16 8h.01"/><path d="M12 12h.01"/><path d="M8 16h.01"/><path d="M16 16h.01"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  share:
    '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  expand:
    '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  shrink:
    '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18.5h2"/>',
  computer:
    '<rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8 20.5h8"/><path d="M12 16.5v4"/>',
  install:
    '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 7v7"/><path d="m9 11 3 3 3-3"/><path d="M11 18.5h2"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',
  flag: '<path d="M5 22V4"/><path d="M5 4h13l-3 4.5L18 13H5"/>',
  stop: '<circle cx="12" cy="12" r="10"/><path d="M9 9h6v6H9z"/>',
  check: '<path d="M4.5 12.5 10 18 20 6.5" stroke-width="3.5"/>',
  pencil:
    '<path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/><path d="M14 6.5 17.5 10"/>',
  close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  sliders:
    '<path d="M3 8h9"/><path d="M18 8h3"/><circle cx="15" cy="8" r="3"/><path d="M3 16h3"/><path d="M12 16h9"/><circle cx="9" cy="16" r="3"/>',
  devil:
    '<path d="M5.2 9.3C3.4 8 2.8 5.5 3.5 2.5c1.2 2 2.8 3 5 3.3"/><path d="M18.8 9.3C20.600 8 21.2 5.5 20.5 2.5c-1.2 2-2.8 3-5 3.3"/><path d="M8.5 5.8a9 9 0 0 1 7 0 7.5 7.5 0 0 1 4 6.7c0 4.5-3.5 7.5-7.5 9-4-1.5-7.5-4.5-7.5-9a7.5 7.5 0 0 1 4-6.7z"/><path d="m8 11 2.5 1.2"/><path d="m16 11-2.5 1.2"/><path d="M8.5 15.5c2 1.7 5 1.7 7 0"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  bulb: '<path d="M9 18h6"/><path d="M10 21.5h4"/><path d="M8.5 15a6.5 6.5 0 1 1 7 0c-.6.5-.8 1.2-.8 2H9.3c0-.8-.2-1.5-.8-2z"/>',
  shuffle:
    '<path d="M3 7h3.5c2 0 3.3 1 4.5 3l2 4c1.2 2 2.5 3 4.5 3H21"/><path d="M3 17h3.5c1.5 0 2.6-.6 3.5-1.7"/><path d="M14 8.7C14.9 7.6 16 7 17.5 7H21"/><path d="m18 4 3 3-3 3"/><path d="m18 14 3 3-3 3"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  shapes:
    '<path d="M12 3l4.5 7h-9z"/><rect x="3.5" y="14" width="7" height="7" rx="1"/><circle cx="17" cy="17.5" r="3.5"/>',
  restart: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  balls:
    '<circle cx="7.5" cy="8" r="4.5"/><circle cx="17" cy="9.5" r="3.5"/><circle cx="12.5" cy="17.5" r="4"/>',
  palette:
    '<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.6.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="11" cy="7.5" r="1"/><circle cx="16" cy="9" r="1"/>',
  beer: '<path d="M6 9v10.5A1.5 1.5 0 0 0 7.5 21h7a1.5 1.5 0 0 0 1.5-1.5V9"/><path d="M16 11h2.5a2 2 0 0 1 2 2v2.5a2 2 0 0 1-2 2H16"/><path d="M5.5 9a3 3 0 0 1 .5-5.5 4 4 0 0 1 6.5-.5A3.2 3.2 0 0 1 16.5 9z"/><path d="M9.5 12.5v5"/><path d="M12.5 12.5v5"/>',
  boot: '<path d="M4 4v13.5h16.5c0-3-2-4.5-5-5.2C12.5 11.5 11 9.5 11 4z"/><path d="M4 17.5V20h16.5v-2.5"/><path d="m12 10.5 2.5-1.5"/><path d="M4 7.5h7"/>',
  recycle:
    '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
  finish: '<path d="m6 11 6-6 6 6"/><path d="m6 18 6-6 6 6"/>',
  lock: `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`,
  leave:
    '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
} as const;

export type IconName = keyof typeof ICONS;
