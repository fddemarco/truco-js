import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "$lib/api/client";
import { itemOf } from "$lib/shop/items";
import { addFosforos, buy, emptyPurse, gift, has, purse, spend } from "$lib/shop/purse.svelte";
import { flags, type Flags } from "$lib/flags";
import { account, erase, openAccounts, signIn, signOut, sync } from "./account.svelte";
import { readToken } from "./token";

vi.mock("./server.json", () => ({ default: { url: "", googleClientId: "ours" } }));

const switches = flags as Flags;
const were = { ...switches };
const back = itemOf("back-ojos")!;

/** The server, as far as these tests need it: what the account has, and what it was asked. */
const server = {
  has: { fosforos: 0, items: [] as string[], gifts: [] as string[] },
  imported: true,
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
  if (path === "/sign-in") {
    if (server.imported)
      Object.assign(kept, { fosforos: body.phone.fosforos, items: body.phone.items });
    return said(200, overTheWire({ token: "key", account: kept, imported: server.imported }));
  }
  if (path === "/gifts") {
    const due = body.gifts.filter((g: string) => !kept.gifts.includes(g));
    kept.fosforos += due.length * PRIZE;
    kept.gifts = [...kept.gifts, ...due];
    return said(200, overTheWire(kept));
  }
  if (path === "/spend") {
    kept.fosforos -= body.fosforos;
    if (body.kind === "item") kept.items = [...kept.items, body.what];
    return said(200, overTheWire(kept));
  }
  return said(204);
}
const asked = (path: string) => server.asked.filter((one) => one.path === path);

beforeEach(() => {
  Object.assign(switches, { shop: true, accounts: true });
  Object.assign(server, {
    has: { fosforos: 0, items: [], gifts: [] },
    imported: true,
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
  account.trouble = null;
  emptyPurse();
  Object.assign(switches, were);
  vi.restoreAllMocks();
});

describe("signing in", () => {
  it("brings in what the phone had, and leaves it out of the phone's own purse", async () => {
    addFosforos(800);
    await buy(back);
    const had = purse.fosforos;
    expect(await signIn("google's")).toBe("imported");
    expect(asked("/sign-in")[0].body).toEqual({
      id_token: "google's",
      phone: { fosforos: had, items: [back.id], gifts: [] },
    });
    expect([purse.fosforos, has(back), readToken()]).toEqual([had, true, "key"]);
    await signOut();
    expect([purse.fosforos, has(back), readToken()]).toEqual([0, false, null]);
    expect(asked("/sign-out")[0].token).toBe("key");
  });

  it("keeps the phone's own for later when the account had its own", async () => {
    addFosforos(800);
    const had = purse.fosforos;
    Object.assign(server, { imported: false, has: { fosforos: 5, items: [back.id], gifts: [] } });
    expect(await signIn("google's")).toBe("kept");
    expect([purse.fosforos, has(back)]).toEqual([5, true]);
    await signOut();
    expect([purse.fosforos, has(back)]).toEqual([had, false]);
  });

  it("tells the account what was won on this phone and it didn't know", async () => {
    gift("a", PRIZE);
    Object.assign(server, { imported: false, has: { fosforos: 5, items: [], gifts: ["b"] } });
    await signIn("google's");
    await sync();
    expect([purse.fosforos, [...purse.gifts].sort()]).toEqual([5 + PRIZE, ["a", "b"]]);
  });

  it("changes nothing when it fails", async () => {
    const had = purse.fosforos;
    server.status = 401;
    expect(await signIn("nobody's")).toBe("failed");
    server.up = false;
    expect(await signIn("google's")).toBe("failed");
    expect([purse.fosforos, account.token]).toEqual([had, null]);
  });
});

describe("with an account", () => {
  beforeEach(async () => {
    addFosforos(800);
    await signIn("google's");
    await sync();
    server.asked = [];
  });

  it("buys through the server, and uses the thing", async () => {
    const had = purse.fosforos;
    expect(await buy(back)).toBe(true);
    expect(asked("/spend")[0]).toMatchObject({
      token: "key",
      body: { kind: "item", what: back.id, fosforos: back.price },
    });
    expect([purse.fosforos, has(back)]).toEqual([had - back.price, true]);
  });

  it("spends nothing without a connection, and says why", async () => {
    const had = purse.fosforos;
    server.up = false;
    expect([await buy(back), await spend("wait", 10)]).toEqual([false, false]);
    expect([purse.fosforos, has(back), account.trouble]).toEqual([had, false, "offline"]);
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
      server.has.fosforos = 3;
      server.status = asked("/gifts").length ? 200 : 409;
    };
    expect(await spend("rename", 10)).toBe(false);
    expect(account.trouble).toBe("refused");
    await vi.waitFor(() => expect(purse.fosforos).toBe(3));
  });

  it("wins without a connection, and is paid once it is back", async () => {
    const had = purse.fosforos;
    server.up = false;
    gift("a", 999);
    await sync();
    expect(purse.fosforos).toBe(had + 999);
    server.up = true;
    await sync();
    // The server's price, not the phone's.
    expect([purse.fosforos, server.has.gifts]).toEqual([had + PRIZE, ["a"]]);
  });

  it("goes again for what was won while the server was answering", async () => {
    const had = purse.fosforos;
    server.meanwhile = () => gift("late", PRIZE);
    await sync();
    await sync();
    expect([purse.fosforos, server.has.gifts]).toEqual([had + PRIZE, ["late"]]);
  });

  it("signs out, and says so, when the account is gone", async () => {
    server.status = 401;
    await sync();
    expect([account.token, account.trouble, purse.fosforos]).toEqual([null, "over", 0]);
  });

  it("deletes it, and only when the server did", async () => {
    server.up = false;
    expect([await erase(), account.token]).toEqual([false, "key"]);
    server.up = true;
    expect([await erase(), account.token, purse.fosforos]).toEqual([true, null, 0]);
  });

  it("asks what it has each time the player comes back", async () => {
    const stop = openAccounts();
    server.has.fosforos = 7;
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.waitFor(() => expect(purse.fosforos).toBe(7));
    stop();
  });
});

it("asks nobody anything without an account", async () => {
  openAccounts()();
  gift("a", PRIZE);
  await buy(back);
  expect(server.asked).toEqual([]);
});

it("isn't there while its flag is off", () => {
  localStorage.setItem("account", "key");
  switches.accounts = false;
  expect(readToken()).toBeNull();
  localStorage.removeItem("account");
});
