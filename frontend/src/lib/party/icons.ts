/**
 * The modifiers' icons: one simple line drawing per meaning (24×24, stroke only, drawn in the
 * marker's power colour by PartyMarker.svelte). The marker's outline says the audience, so
 * these stay small enough to sit inside a 24-unit circle, shield or hexagon.
 */
export const MOD_ICONS: Record<string, string> = {
  // jugador
  robo: '<path d="M6 12V7a2 2 0 0 1 4 0v4"/><path d="M10 10V5.5a2 2 0 0 1 4 0V10"/><path d="M14 10V7a2 2 0 0 1 4 0v6a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4a1.8 1.8 0 0 1 3-2l1 1.2"/>',
  cambio:
    '<path d="M4 9a8 8 0 0 1 14-3l2 2"/><path d="M20 4v4h-4"/><path d="M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M4 20v-4h4"/>',
  comodin_blanco:
    '<path d="M12 3 7 9c-2 2.5-.5 6 2.5 6 1 0 2-.5 2.5-1.3.5.8 1.5 1.3 2.5 1.3 3 0 4.5-3.5 2.5-6z"/><path d="M12 14v6"/><path d="M9 20h6"/>',
  comodin_negro:
    '<path d="M9 4 7 20"/><path d="M17 4l-2 16"/><path d="M4 9h17"/><path d="M3 15h17"/>',
  barajar_de_nuevo:
    '<path d="M3 7h3a5 5 0 0 1 4 2l4 6a5 5 0 0 0 4 2h3"/><path d="M3 17h3a5 5 0 0 0 4-2"/><path d="M14 9a5 5 0 0 1 4-2h3"/><path d="m18 4 3 3-3 3"/><path d="m18 14 3 3-3 3"/>',
  espia:
    '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 6 6"/><circle cx="10.5" cy="10.5" r="1.5"/>',
  mudo: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 12 5"/><path d="M12 18v3"/><path d="M3 3l18 18"/>',
  ancho_asegurado:
    '<path d="M12 2v14"/><path d="M9 5.5 12 2l3 3.5"/><path d="M7 16h10"/><path d="M12 16v4"/><circle cx="12" cy="21" r="1"/>',
  carta_oculta:
    '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 7l6 10"/><path d="M15 7 9 17"/>',
  carta_falsa:
    '<path d="M4 6c3-1.5 13-1.5 16 0 0 7-3 13-8 13S4 13 4 6z"/><path d="M8 10.5c.7-.7 2.3-.7 3 0"/><path d="M13 10.5c.7-.7 2.3-.7 3 0"/><path d="M9.5 15c1.5 1 3.5 1 5 0"/>',
  carta_falsa_fuerte:
    '<path d="M4 8c3-1.5 13-1.5 16 0 0 6.5-3 12-8 12S4 14.5 4 8z"/><path d="M8 12c.7-.7 2.3-.7 3 0"/><path d="M13 12c.7-.7 2.3-.7 3 0"/><path d="M9.5 16c1.5 1 3.5 1 5 0"/><path d="m8 5 2-2.5L12 4l2-1.5L16 5"/>',
  // equipo
  seguro_de_truco:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="m6.3 6.3 3.2 3.2"/><path d="m14.5 14.5 3.2 3.2"/><path d="m17.7 6.3-3.2 3.2"/><path d="m9.5 14.5-3.2 3.2"/>',
  tanto_magico:
    '<path d="m4 20 11-11"/><path d="m13 7 4 4"/><path d="M18 3v4"/><path d="M16 5h4"/><path d="M20 12v3"/><path d="M18.5 13.5h3"/>',
  truco_cargado: '<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>',
  senas_claras:
    '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
  rebobinar: '<path d="M11 6 4 12l7 6z"/><path d="M20 6l-7 6 7 6z"/>',
  pase_entre_socios:
    '<path d="M4 8h14"/><path d="m14 4 4 4-4 4"/><path d="M20 16H6"/><path d="m10 12-4 4 4 4"/>',
  escudo: '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v6a2 2 0 0 0 4 0"/><path d="M12 3v1"/>',
  // mesa
  carta_trucha:
    '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M10 9.5a2 2 0 1 1 2.5 2c-.5.2-.5.7-.5 1.5"/><path d="M12 16.5h.01"/>',
  al_reves:
    '<path d="M8 3v18"/><path d="m4 7 4-4 4 4"/><path d="M16 21V3"/><path d="m12 17 4 4 4-4"/>',
  robin_hood:
    '<path d="M5 19 19 5"/><path d="M14 5h5v5"/><path d="M5 15v4h4"/><path d="M8 19l-3 0"/>',
  doble_o_nada:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1"/><circle cx="16" cy="16" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="8" cy="16" r="1"/>',
  envido_picante:
    '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-9-1 2-2 3-3 3 0-2-1-4-3-6 0 4-4 6-4 12 0 4 3 7 7 7z"/><path d="M12 22c-1.5 0-3-1.2-3-3 0-2 2-3 3-5 1 2 3 3 3 5 0 1.8-1.5 3-3 3z"/>',
  truco_caro:
    '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  jerarquia_al_reves:
    '<path d="M5 4v16"/><path d="M10 4v12"/><path d="M15 4v8"/><path d="M20 4v4"/>',
  muerte_subita:
    '<path d="M6 2h12"/><path d="M6 22h12"/><path d="M7 2c0 6 10 6 10 10S7 16 7 22"/><path d="M17 2c0 6-10 6-10 10s10 4 10 10"/>',
  boca_arriba:
    '<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 13s1.2-2 3-2 3 2 3 2-1.2 2-3 2-3-2-3-2z"/><path d="M12 2v1"/><path d="M7.5 3 8 3.8"/><path d="M16.5 3 16 3.8"/>',
  silencio:
    '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M5 5l14 14"/>',
  flor: '<circle cx="12" cy="9" r="2.5"/><path d="M12 6.5C11 3 13 3 12 6.5"/><path d="M12 6.5a3 3 0 1 1 2.4 1"/><path d="M14.4 7.5a3 3 0 1 1-.6 3.4"/><path d="M13.8 10.9a3 3 0 1 1-3.6 0"/><path d="M10.2 10.9a3 3 0 1 1-.6-3.4"/><path d="M9.6 7.5A3 3 0 1 1 12 6.5"/><path d="M12 11.5V21"/><path d="M12 17c-2 0-3.5-1-4-2.5"/>',
  cuatro_cartas:
    '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  pasala:
    '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 3v4h-4"/><path d="M12 9v6"/><path d="m9 12 3 3 3-3"/>',
  // the challenge while a carta falsa is about
  desafiar:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="M2 12h4"/><path d="M18 12h4"/>',
};

/** A slot of the deck not revealed yet. */
export const HIDDEN_ICON =
  '<path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><path d="M12 17h.01"/>';

/** The outline per audience (24×24): circle = one player, shield = a team, hexagon = the table. */
export const SHAPES = {
  jugador: '<circle cx="12" cy="12" r="11"/>',
  equipo: '<path d="M12 1 22 4.5v7c0 6-4.5 10.2-10 11.5C6.5 21.7 2 17.5 2 11.5v-7z"/>',
  mesa: '<path d="M12 1 21.5 6.5v11L12 23 2.5 17.5v-11z"/>',
} as const;
