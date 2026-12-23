/**
 * What is behind a page: the bar's table (bar-table.css) on the hub and truco's home, the paper
 * (app.css) on the others. `data-floor` on <html> says it: app.html sets it before the first
 * paint with these same addresses, and routes/+layout.svelte keeps it as the player moves around.
 */
const ON_THE_TABLE = ["/", "/truco"];

export type Floor = "wood" | "paper";
export const floorAt = (path: string): Floor => (ON_THE_TABLE.includes(path) ? "wood" : "paper");
