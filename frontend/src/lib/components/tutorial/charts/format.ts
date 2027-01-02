import { i18n } from "$lib/i18n.svelte";

/** A chance as each language writes it, rounded: 33 %, 33%. */
export const percent = (p: number, digits = 0): string =>
  `${(p * 100).toLocaleString(i18n.locale, { maximumFractionDigits: digits })}${i18n.locale === "es" ? "\u00a0%" : "%"}`;

/** Points won or lost, signed: +0,8, −1. */
export function signed(v: number, digits = 1): string {
  const text = Math.abs(v).toLocaleString(i18n.locale, { maximumFractionDigits: digits });
  return text === "0" ? "0" : `${v < 0 ? "−" : "+"}${text}`;
}

export const PERCENT_TICKS = [0, 0.25, 0.5, 0.75, 1];

/** The stakes a chart can be about: accepted, not accepted, and what the hand was worth before. */
export type Stake = { name: string; accepted: number; noAccepted: number; base: number };
export const TRUCOS: Stake[] = [
  { name: "Truco", accepted: 2, noAccepted: 1, base: 1 },
  { name: "Retruco", accepted: 3, noAccepted: 2, base: 2 },
  { name: "Vale cuatro", accepted: 4, noAccepted: 3, base: 3 },
];
export const ENVIDOS: Stake[] = [
  { name: "Envido", accepted: 2, noAccepted: 1, base: 0 },
  { name: "Real envido", accepted: 3, noAccepted: 1, base: 0 },
  { name: "Envido, envido", accepted: 4, noAccepted: 2, base: 0 },
];

/** 10 to the `n`, as an axis writes it. */
export const power = (n: number): string =>
  `10${[...String(n)].map((digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]).join("")}`;

/** How many, short: 7.770, or 1,6 × 10¹⁸ when nobody would read the digits. */
export function count(n: number): string {
  if (n < 1e6) return Math.round(n).toLocaleString(i18n.locale, { useGrouping: "always" });
  const exponent = Math.floor(Math.log10(n));
  const digits = (n / 10 ** exponent).toLocaleString(i18n.locale, { maximumFractionDigits: 1 });
  return `${digits} × ${power(exponent)}`;
}
