import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { finishSignIn, githubApp, openPullRequest, PUBLISHED_PATH, signInUrl } from "./publish";
import { writePublished, type Published } from "./published";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("signing in with GitHub", () => {
  it("comes back with a token, once", async () => {
    const server = vi.fn(async (..._: Parameters<typeof fetch>) => json({ token: "ghu_1" }));
    vi.stubGlobal("fetch", server);
    const url = new URL(await signInUrl("Iv1.id"));
    expect(url.searchParams.get("code_challenge")).toMatch(/^[\w-]{43}$/);
    const back = new URLSearchParams({ code: "abc", state: url.searchParams.get("state")! });
    expect(await finishSignIn(back)).toBe("ghu_1");
    const sent = JSON.parse(server.mock.calls[0][1]!.body as string);
    expect(sent).toMatchObject({ code: "abc", redirect_uri: url.searchParams.get("redirect_uri") });
    expect(sent.code_verifier).toMatch(/^[\w-]{43}$/);
    await expect(finishSignIn(back)).rejects.toThrow("no es de este navegador");
    expect(server).toHaveBeenCalledTimes(1);
  });

  it("isn't taken from a link made elsewhere, nor when GitHub says no", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const url = new URL(await signInUrl("Iv1.id"));
    const state = url.searchParams.get("state")!;
    await expect(finishSignIn(new URLSearchParams({ state, error: "denied" }))).rejects.toThrow(
      "permiso",
    );
    await signInUrl("Iv1.id");
    await expect(finishSignIn(new URLSearchParams({ state: "x", code: "abc" }))).rejects.toThrow();
    expect(await finishSignIn(new URLSearchParams())).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("isn't there where the server has no GitHub App", async () => {
    vi.stubGlobal("fetch", async () => json({}, 404));
    expect(await githubApp()).toBeNull();
  });
});

describe("the pull request", () => {
  // Someone else published online: off after this browser's version came out.
  const main: Published = {
    features: { shop: { site: false, app: true }, online: { site: false, app: false } },
    games: { truco: "ready" },
    times: {},
  };
  function repository(answers: Record<string, () => Response> = {}) {
    const calls: { route: string; body: any; auth: string | null }[] = [];
    const request = async (url: RequestInfo | URL, init: RequestInit = {}) => {
      const route = `${init.method} ${String(url).split("/repos/o/r/")[1]}`;
      const auth = new Headers(init.headers).get("authorization");
      calls.push({ route, body: init.body && JSON.parse(init.body as string), auth });
      const answer = answers[route];
      if (answer) return answer();
      if (route.startsWith("GET git")) return json({ object: { sha: "head" } });
      if (route.startsWith("GET contents"))
        return json({ sha: "file", content: `${btoa(writePublished(main))}\n` });
      return json({ html_url: "https://github.com/o/r/pull/7" }, 201);
    };
    return { calls, request };
  }
  const draft = { features: { shop: { site: true } }, games: {}, times: {} };
  const now = new Date("2026-12-26T10:00:00.000Z");

  it("changes only what the draft does, over what main has", async () => {
    const { calls, request } = repository();
    const url = await openPullRequest("o/r", "ghu_1", draft, request, now);
    expect(url).toBe("https://github.com/o/r/pull/7");
    const [, read, branch, commit, pull] = calls;
    expect(read.route).toBe(`GET contents/${PUBLISHED_PATH}?ref=head`);
    expect(branch.body).toEqual({ ref: "refs/heads/publish/20261226100000000", sha: "head" });
    expect(JSON.parse(atob(commit.body.content))).toEqual({
      ...main,
      features: { ...main.features, shop: { site: true, app: true } },
    });
    expect(commit.body.sha).toBe("file");
    expect(pull.body).toMatchObject({
      title: "Publish shop: on in the site",
      head: "publish/20261226100000000",
      base: "main",
    });
    expect(calls.every((call) => call.auth === "Bearer ghu_1")).toBe(true);
  });

  it("isn't made when main already has it", async () => {
    const { calls, request } = repository();
    const merged = { features: { shop: { app: true } }, games: {}, times: {} };
    expect(await openPullRequest("o/r", "t", merged, request)).toBeNull();
    expect(calls).toHaveLength(2);
  });

  it("is refused to who can't write there", async () => {
    const { request } = repository({ "POST git/refs": () => json({}, 403) });
    await expect(openPullRequest("o/r", "t", draft, request)).rejects.toThrow("no puede escribir");
  });
});
