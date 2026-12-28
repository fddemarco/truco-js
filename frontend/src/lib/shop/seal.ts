/**
 * The seal on the purse: an HMAC of what is stored, so that a balance edited by hand isn't believed
 * (docs/adr/2026-12-28-the-purse-is-sealed-until-a-server-keeps-it.md). It stops casual edits and
 * nothing more: the key is in the app, for whoever reads its code. What is sold for money can't
 * rest on it.
 */
import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";

/** Never change it, nor what is sealed: every player's purse would stop being believed. */
const KEY = utf8ToBytes("ignitro.purse.1:un-fosforo-no-se-imprime");

const sealOf = (text: string): string => bytesToHex(hmac(sha256, KEY, utf8ToBytes(text)));

export const sealed = (text: string): string => `${sealOf(text)}.${text}`;

/** The text under a seal, or null if either was touched or there is no seal. */
export function unsealed(raw: string): string | null {
  const dot = raw.indexOf(".");
  const text = raw.slice(dot + 1);
  return dot > 0 && raw.slice(0, dot) === sealOf(text) ? text : null;
}
