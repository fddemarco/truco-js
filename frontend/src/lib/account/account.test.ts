import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "$lib/api/client";
import { itemOf, type Item } from "$lib/shop/items";
import { addMatchsticks, buy, emptyPurse, gift, has, purse, spend } from "$lib/shop/purse.svelte";
import { flags, type Flags } from "$lib/flags";
import { account, erase, openAccounts, signIn, signOut, sync } from "./account.svelte";
import { readToken } from "./token";

vi.mock("./address.json", () => ({ default: { url: "", googleClientId: "ours" } }));

const switches = flags as Flags;
const were = { ...switches };
const back = itemOf("back-eyes") as Item & { price: number };

/** The server, as far as these tests need it: what the account has, and what it was asked. */
const server = {
  has: { matchsticks: 0, items: [] as string[], gifts: [] as string[] },
  up: true,
  /** What it answers instead, when it refuses. */
  status: 200,
  asked: [] as { path: string; body: any; token: string | null }[],
  /** Something that happens while it answers. */
  meanwhile: () => {},
};
const PRIZE = 30;

const overTheWire = <T>(data: T): T => JSON.parse(JSON.stringify(data));
/** As openapi-fetch answers. */
const said = (status: number, data?: unknown) =>
  ({ data, response: new Response(null, { status }) }) as never;

async function answer(where: string, options?: any): Promise<never> {
  if (!server.up) throw new TypeError("offline");
  const path = where.replace("/api/account", "");
  const { body = null, params } = options ?? {};
  server.asked.push({ path, body, token: params?.header["x-account-token"] ?? null });
  server.meanwhile();
  if (server.status !== 200) return said(server.status);
  const { has: kept } = server;
  if (path === "/sign-in") return said(200, overTheWire({ token: "key", account: kept }));
  if (path === "/gifts") {
    const due = body.gifts.filter((g: string) => !kept.gifts.includes(g));
    kept.matchsticks += due.length * PRIZE;
    kept.gifts = [...kept.gifts, ...due];
    return said(200, overTheWire(kept));
  }
  if (path === "/spend") {
    kept.matchsticks -= body.matchsticks;
    if (body.kind === "item") kept.items = [...kept.items, body.what];
    return said(200, overTheWire(kept));
  }
  return said(204);
}
const asked = (path: string) => server.asked.filter((one) => one.path === path);

beforeEach(() => {
  Object.assign(switches, { shop: true, accounts: true });
  Object.assign(server, {
    has: { matchsticks: 0, items: [], gifts: [] },
    up: true,
    status: 200,
    asked: [],
    meanwhile: () => {},
  });
  vi.spyOn(api, "POST").mockImplementation(answer);
  vi.spyOn(api, "DELETE").mockImplementation(answer);
  emptyPurse();
});
afterEach(async () => {
  server.up = true;
  server.status = 200;
  await signOut();
  account.trouble = account.ended = null;
  emptyPurse();
  Object.assign(switches, were);
  vi.restoreAllMocks();
});

describe("signing in", () => {
  it("shows what the account has, and says nothing of what the phone had", async () => {
    addMatchsticks(800);
    server.has = { matchsticks: 5, items: [back.id], gifts: [] };
    expect(await signIn("google's")).toBe(true);
    expect(asked("/sign-in")[0].body).toEqual({ id_token: "google's" });
    expect([purse.matchsticks, has(back), readToken()]).toEqual([5, true, "key"]);
  });

  it("leaves nothing for whoever signs in next", async () => {
    server.has = { matchsticks: 5, items: [back.id], gifts: ["a"] };
    await signIn("google's");
    await signOut();
    expect(asked("/sign-out")[0].token).toBe("key");
    expect([readToken(), account.ended, has(back), purse.gifts]).toEqual([null, null, false, []]);
    server.has = { matchsticks: 200, items: [], gifts: [] };
    await signIn("another's");
    await sync();
    expect([purse.matchsticks, server.has.gifts]).toEqual([200, []]);
  });

  it("tells the account later what it couldn't be told before the sign-out", async () => {
    await signIn("google's");
    await sync();
    server.up = false;
    gift("a", PRIZE);
    await signOut();
    server.up = true;
    await signIn("google's");
    await sync();
    expect([purse.matchsticks, server.has.gifts]).toEqual([PRIZE, ["a"]]);
  });

  it("changes nothing when it fails", async () => {
    const had = purse.matchsticks;
    server.status = 401;
    expect(await signIn("nobody's")).toBe(false);
    server.up = false;
    expect(await signIn("google's")).toBe(false);
    expect([purse.matchsticks, account.token]).toEqual([had, null]);
  });

  it("is needed to spend", async () => {
    const had = purse.matchsticks;
    expect([await buy(back), purse.matchsticks]).toEqual([false, had]);
    expect(server.asked).toEqual([]);
  });
});

describe("with an account", () => {
  beforeEach(async () => {
    server.has.matchsticks = 1000;
    await signIn("google's");
    await sync();
    server.asked = [];
  });

  it("buys through the server, and uses the thing", async () => {
    const had = purse.matchsticks;
    expect(await buy(back)).toBe(true);
    expect(asked("/spend")[0]).toMatchObject({
      token: "key",
      body: { kind: "item", what: back.id, matchsticks: back.price },
    });
    expect([purse.matchsticks, has(back)]).toEqual([had - back.price, true]);
  });

  it("spends nothing without a connection, and says why", async () => {
    const had = purse.matchsticks;
    server.up = false;
    expect([await buy(back), await spend("wait", 10)]).toEqual([false, false]);
    expect([purse.matchsticks, has(back), account.trouble]).toEqual([had, false, "offline"]);
  });

  it("asks again for a payment nobody answered as the same one", async () => {
    server.status = 503;
    await spend("wait", 10);
    server.status = 200;
    await spend("wait", 10);
    await spend("wait", 10);
    const [first, again, another] = asked("/spend").map((one) => one.body.what);
    expect(again).toBe(first);
    expect(another).not.toBe(first);
  });

  it("looks at the account again when the server says no", async () => {
    server.meanwhile = () => {
      server.has.matchsticks = 3;
      server.status = asked("/gifts").length ? 200 : 409;
    };
    expect(await spend("rename", 10)).toBe(false);
    expect(account.trouble).toBe("refused");
    await vi.waitFor(() => expect(purse.matchsticks).toBe(3));
  });

  it("wins without a connection, and is paid once it is back", async () => {
    const had = purse.matchsticks;
    server.up = false;
    gift("a", 999);
    await sync();
    expect(purse.matchsticks).toBe(had + 999);
    server.up = true;
    await sync();
    // The server's price, not the phone's.
    expect([purse.matchsticks, server.has.gifts]).toEqual([had + PRIZE, ["a"]]);
  });

  it("goes again for what was won while the server was answering", async () => {
    const had = purse.matchsticks;
    server.meanwhile = () => gift("late", PRIZE);
    await sync();
    await sync();
    expect([purse.matchsticks, server.has.gifts]).toEqual([had + PRIZE, ["late"]]);
  });

  it("signs out, and says so, when the server doesn't know it", async () => {
    server.up = false;
    gift("a", PRIZE);
    server.up = true;
    server.status = 401;
    await sync();
    expect([account.token, account.ended]).toEqual([null, "over"]);
    server.status = 200;
    await signIn("google's");
    await sync();
    // What was won in the meantime is paid all the same.
    expect([account.ended, server.has.gifts]).toEqual([null, ["a"]]);
  });

  it("deletes it, and only when the server did", async () => {
    server.up = false;
    expect([await erase(), account.token]).toEqual([false, "key"]);
    server.up = true;
    gift("a", PRIZE);
    expect([await erase(), account.token, account.ended]).toEqual([true, null, "erased"]);
    expect(purse.gifts).toEqual([]);
  });

  it("asks what it has each time the player comes back", async () => {
    const stop = openAccounts();
    server.has.matchsticks = 7;
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.waitFor(() => expect(purse.matchsticks).toBe(7));
    stop();
  });
});

it("asks nobody anything where there are no accounts", async () => {
  switches.accounts = false;
  openAccounts()();
  gift("a", PRIZE);
  expect(await buy(back)).toBe(true);
  expect(server.asked).toEqual([]);
});

it("isn't there while its flag is off", () => {
  localStorage.setItem("account", "key");
  switches.accounts = false;
  expect(readToken()).toBeNull();
  localStorage.removeItem("account");
});
