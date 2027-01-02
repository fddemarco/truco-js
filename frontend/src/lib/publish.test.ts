// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { describeChanges, EDIT_URL, publishedInMain, PUBLISHED_PATH } from "./publish";
import { changesOf, withDraft, writePublished, type Published } from "./published";

afterEach(() => vi.unstubAllGlobals());

// Someone else took online: on from it after this browser's version came out.
const main: Published = {
  features: { shop: { site: false, app: true }, online: { site: false, app: false } },
  games: { truco: "ready" },
  times: {},
  voices: {},
};
const draft = { features: { shop: { site: true } }, games: {}, times: {}, voices: {} };

describe("publishing", () => {
  it("changes only what the draft does, over what main has", async () => {
    const github = vi.fn(
      async (..._: Parameters<typeof fetch>) => new Response(writePublished(main)),
    );
    vi.stubGlobal("fetch", github);
    const now = await publishedInMain();
    expect(String(github.mock.calls[0][0])).toContain(`${PUBLISHED_PATH}?ref=main`);
    expect(JSON.parse(writePublished(withDraft(now, draft)))).toEqual({
      ...main,
      features: { ...main.features, shop: { site: true, app: true } },
    });
    expect(describeChanges(changesOf(now, draft)).title).toBe("Publish shop: on in the site");
  });

  it("starts from a main without voices, and says an avatar's", async () => {
    const { voices: _, ...before } = main;
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(before)));
    const now = await publishedInMain();
    const rock = { ...draft, features: {}, voices: { rock: ["patience", "finished"] } };
    const { title, body } = describeChanges(changesOf(now, rock));
    expect(title).toBe("Publish rock's voices: finished, patience");
    expect(body).toContain("`rock` none → **finished, patience**");
  });

  it("stops when it can't read main, rather than undo what is there", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 403 }));
    await expect(publishedInMain()).rejects.toThrow("403");
  });

  it("opens the file that is there", async () => {
    const { existsSync } = await import("node:fs");
    expect(existsSync(`../${PUBLISHED_PATH}`)).toBe(true);
    expect(EDIT_URL).toBe(`https://github.com/fddemarco/truco-js/edit/main/${PUBLISHED_PATH}`);
  });
});
