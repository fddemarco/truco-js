#!/usr/bin/env node
/**
 * Tries the app on a phone or an emulator: opens it, starts the story and then a truco against a bot, and
 * waits for its cards, which takes the offline engine and every file being where the app looks for them.
 * `node scripts/app-smoke.mjs <http://localhost:9222> [folder for the screenshots]`: the address is
 * the WebView's debugger, which a debug build opens and `adb forward` brings here
 * (.github/workflows/android-release.yml).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const [debuggerUrl = "http://localhost:9222", shots] = process.argv.slice(2);
const PATIENCE = 120_000; // an emulator without a graphics card is slow

/** Asks until there is an answer. */
async function until(what, ask) {
  const end = Date.now() + PATIENCE;
  for (;;) {
    const answer = await Promise.resolve(ask()).catch(() => null);
    if (answer) return answer;
    if (Date.now() > end) throw new Error(`waited too long for ${what}`);
    await wait(500);
  }
}

const target = await until("the app's page", async () => {
  const pages = await (await fetch(`${debuggerUrl}/json`)).json();
  return pages.find((p) => p.type === "page" && p.url.startsWith("http"));
});
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((open, fail) => {
  socket.onopen = open;
  socket.onerror = () => fail(new Error("the debugger didn't answer"));
});
const waiting = new Map();
const problems = [];
socket.onmessage = ({ data }) => {
  const { id, method, params, result } = JSON.parse(data);
  if (id) waiting.get(id)?.(result);
  if (method === "Runtime.exceptionThrown")
    problems.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
};
let sent = 0;
const send = (method, params = {}) =>
  new Promise((done) => {
    waiting.set(++sent, done);
    socket.send(JSON.stringify({ id: sent, method, params }));
  });
const run = async (expression) =>
  (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result
    ?.value;

const shoot = (name) => {
  if (!shots) return;
  mkdirSync(shots, { recursive: true });
  const image = execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 1 << 26 });
  writeFileSync(join(shots, `${name}.png`), image);
};
/** Presses what matches the selector and has this text, or this name if it is an icon, once it is there. */
const press = (selector, text) =>
  until(`"${text}"`, () =>
    run(`(() => {
      const it = [...document.querySelectorAll(${JSON.stringify(selector)})]
        .find((e) => (e.ariaLabel ?? e.textContent).includes(${JSON.stringify(text)}) && !e.disabled);
      it?.click();
      return !!it;
    })()`),
  );

await send("Runtime.enable");
console.log("webview:", await run("navigator.userAgent"));
// Someone who has been here before, in Spanish: no welcome dialog. Nobody signs in to anything.
await until("the app", () => run("!!document.querySelector('h1')"));
await run(`localStorage.setItem("profile", JSON.stringify({ name: "Prueba" }));
  localStorage.setItem("locale", "es"); location.href = "/"`);
await until("the home screen", () => run("!!document.querySelector('[data-pet]')"));
await wait(2000);
shoot("1-home");

await press("a", "Tienda");
await until("the shop", () => run("!!document.querySelector('#shop-pet-night')"));
await wait(1500);
shoot("2-shop");

const purchases = await run(
  "globalThis.Capacitor?.isNativePlatform?.() ? Capacitor.isPluginAvailable('NativePurchases') : 'web'",
);
if (!purchases) throw new Error("the plugin for Google Play's payments isn't in the app");

await run("location.href = '/stickers'");
await press("button", "Agregar a WhatsApp");
if (await run("Capacitor.isNativePlatform()")) {
  // An emulator has no WhatsApp: the plugin says so, which takes it being there.
  const alert = await until("WhatsApp's answer", () =>
    run("document.querySelector('[role=alert]')?.textContent"),
  );
  if (!alert.includes("No encontramos WhatsApp")) throw new Error(`the stickers: ${alert}`);
  // Through Android, as WhatsApp gets them, they are the files that the page shows.
  for (const file of ["signals/shark-01.webp", "signals/tray.png", "fire/fire.webp"]) {
    const same = await run(`(async () => {
      const bytes = async (url) => {
        const res = await fetch(url);
        return res.ok ? new Uint8Array(await res.arrayBuffer()) : [];
      };
      const given = await bytes(
        Capacitor.convertFileSrc("content://app.ignitro.stickers/stickers_asset/${file}"),
      );
      const own = await bytes("/stickers/${file}");
      return own.length > 0 && own.length === given.length && own.every((b, i) => b === given[i]);
    })()`);
    if (!same) throw new Error(`the stickers' provider doesn't give ${file}`);
  }
}
shoot("3-stickers");

// The first game is the story's, which starts at once: its comic, and Rock's table. Local matches open after them.
await run("location.href = '/truco/story'");
await press("button", "Saltar");
await until("Rock's table", () => run("location.pathname.startsWith('/play/local.')"));
// The same button at the table and in the comic after it: the table has to be gone between the two.
await press("button", "Saltar");
await until("the rest of the comic", () => run("!location.pathname.startsWith('/play/local.')"));
await press("button", "Saltar");
await until("the end of the comic", () =>
  run("JSON.parse(localStorage.getItem('story')).read.includes('teacher')"),
);
await wait(1500);
shoot("4-story");

await run("location.href = '/truco/local'");
await press("button", "Empezar");
await until("the table", () => run("location.pathname.startsWith('/play/local.')"));
await until("the cards", () =>
  run("document.querySelectorAll('img[src*=\"/cards/\"]').length >= 3"),
);
await wait(4000);
shoot("5-table");
socket.close();
if (problems.length) throw new Error(`errors in the page:\n${problems.join("\n")}`);
console.log("the app opens, sells, offers its stickers and deals");
