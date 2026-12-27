import { fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { goto } from "$app/navigation";
import { createTable } from "$lib/table/create";
import { profile } from "$lib/profile.svelte";
import { flags, type Flags } from "$lib/flags";
import { addFosforos, emptyPurse, purse } from "$lib/shop/purse.svelte";
import StoryPage from "./StoryPage.svelte";
import StoryStart from "./StoryStart.svelte";
import { finish, setStory, sit, startLeague, story } from "./story.svelte";

vi.mock("$app/navigation", () => ({ goto: vi.fn() }));
vi.mock("$lib/table/create", () => ({ createTable: vi.fn() }));
vi.mock("$lib/local/server", async (original) => ({
  ...(await original<object>()),
  warmLocalTable: vi.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  profile.name = "Ana";
  setStory({ hero: "novato", read: ["opening"] });
});

const button = (name: string) => screen.getByRole("button", { name });

describe("the story's start", () => {
  it("takes the player as one of the two, with a name", async () => {
    setStory({});
    render(StoryStart);
    const name = screen.getByLabelText("Tu nombre");
    await fireEvent.input(name, { target: { value: " " } });
    expect(button("Empezar")).toHaveProperty("disabled", true);
    await fireEvent.input(name, { target: { value: "Beto" } });
    await fireEvent.click(screen.getByRole("radio", { name: "Novata" }));
    await fireEvent.click(button("Empezar"));
    expect(story().hero).toBe("novata");
    expect(profile.name).toBe("Beto");
    expect(goto).toHaveBeenCalledWith("/truco/story/barrial");
  });
});

describe("the map", () => {
  it("opens the leagues one at a time", () => {
    setStory({ hero: "novato", won: ["barrial"] });
    render(StoryPage, { id: "provincial" });
    expect(screen.getByTestId("tier-barrial").getAttribute("href")).toBe("/truco/story/barrial");
    expect(screen.getByTestId("tier-provincial").getAttribute("aria-current")).toBe("page");
    expect(screen.getByTestId("tier-nacional").getAttribute("href")).toBeNull();
    expect(screen.getByTestId("tier-nacional").title).toBe("Se abre al ganar: Liga provincial");
  });

  it("says where each rival is, and how it went", async () => {
    startLeague("barrial", 1);
    sit({ id: "a", tier: "barrial", kind: "match", rival: 1 });
    await finish("a", [15, 9]);
    render(StoryPage, { id: "barrial" });
    expect(button("Novata, La plaza: le ganaste")).toBeTruthy();
    // The next one is the one whose name is on the map, until another is tapped.
    expect(button("Chispita, La canchita").getAttribute("aria-pressed")).toBe("true");
    await fireEvent.click(button("Cantera, El club"));
    expect(button("Cantera, El club").getAttribute("aria-pressed")).toBe("true");
    expect(button("Chispita, La canchita").getAttribute("aria-pressed")).toBe("false");
  });
});

describe("a trip", () => {
  const switches = flags as Flags;
  beforeEach(async () => {
    switches.shop = true;
    emptyPurse();
    startLeague("barrial", 1);
    sit({ id: "a", tier: "barrial", kind: "match", rival: 1 });
    await finish("a", [15, 9]);
  });
  afterEach(() => {
    switches.shop = false;
    emptyPurse();
  });

  it("is waited for, or paid", async () => {
    addFosforos(1 - purse.fosforos);
    render(StoryPage, { id: "barrial" });
    expect(screen.queryByRole("button", { name: "Jugar" })).toBeNull();
    expect(screen.getByTestId("story-wait").textContent).toContain("En viaje a La canchita");
    expect(screen.getByRole("timer").textContent?.trim()).toMatch(/^(1:00|0:59)$/);
    await fireEvent.click(screen.getByRole("button", { name: /Llegar ya/ }));
    expect(purse.fosforos).toBe(0);
    expect(button("Jugar")).toBeTruthy();
  });

  it("can't be paid without enough fósforos", () => {
    addFosforos(-purse.fosforos);
    render(StoryPage, { id: "barrial" });
    expect(screen.getByRole("button", { name: /Llegar ya/ })).toHaveProperty("disabled", true);
    expect(screen.getByTestId("story-wait").textContent).toContain("No te alcanza");
  });
});

describe("a league's page", () => {
  it("starts it, deals the partido and goes to its table", async () => {
    vi.mocked(createTable).mockResolvedValue({ id: "local.n" });
    render(StoryPage, { id: "barrial" });
    await fireEvent.click(button("Empezar la liga"));
    expect(screen.getByRole("heading", { name: "Fecha 1 de 3" })).toBeTruthy();
    expect(within(screen.getByTestId("positions")).getAllByRole("row")).toHaveLength(5);
    await fireEvent.click(button("Jugar"));
    await waitFor(() => expect(goto).toHaveBeenCalledWith("/play/local.n"));
  });

  it("says why a partido couldn't be dealt", async () => {
    vi.mocked(createTable).mockResolvedValue({ error: "Sin motor" });
    startLeague("barrial", 1);
    render(StoryPage, { id: "barrial" });
    await fireEvent.click(button("Jugar"));
    expect((await screen.findByRole("alert")).textContent).toBe("Sin motor");
    expect(button("Jugar")).toHaveProperty("disabled", false);
  });

  it("explains the rival's version, and only what it changes", () => {
    setStory({ hero: "novato", won: ["barrial", "provincial"] });
    startLeague("nacional", 1);
    render(StoryPage, { id: "nacional" });
    expect(screen.getByRole("heading", { name: "Truco Mendocino" })).toBeTruthy();
    expect(screen.getAllByRole("definition")).toHaveLength(1);
    expect(screen.getByText("Al mejor de 3, a 30")).toBeTruthy();
  });

  it("asks before starting over, and then does", async () => {
    startLeague("barrial", 1);
    sit({ id: "a", tier: "barrial", kind: "match", rival: 1 });
    await finish("a", [9, 15]);
    render(StoryPage, { id: "barrial" });
    await fireEvent.click(button("Empezar la liga de nuevo"));
    await fireEvent.click(button("Cancelar"));
    expect(story().leagues.barrial?.matches).toHaveLength(2);
    await fireEvent.click(button("Empezar la liga de nuevo"));
    await fireEvent.click(button("Empezar de nuevo"));
    expect(story().leagues.barrial?.matches).toHaveLength(0);
  });

  it("opens the champion's series once the league is won", () => {
    setStory({ hero: "novato", won: ["barrial"], series: { barrial: [1, 2] } });
    render(StoryPage, { id: "barrial" });
    expect(screen.getByRole("heading", { name: "Serie contra Cantera" })).toBeTruthy();
    expect(screen.getByText(/Cantera ganó la serie 2 a 1/)).toBeTruthy();
    expect(button("Jugar otra serie")).toBeTruthy();
  });

  it("gives what was won, to put on there and then", async () => {
    startLeague("barrial", 1);
    for (const rival of [1, 2, 3]) {
      sit({ id: `w${rival}`, tier: "barrial", kind: "match", rival });
      await finish(`w${rival}`, [15, 3]);
    }
    render(StoryPage, { id: "barrial" });
    expect(screen.queryByRole("button", { name: "Cantera" })).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Chispita" }));
    expect(profile.character).toBe("chispita");
  });

  it("sends the player to the partido left in another league first", () => {
    setStory({ hero: "novato", won: ["barrial"] });
    startLeague("barrial", 1);
    startLeague("provincial", 1);
    sit({ id: "local.b", tier: "barrial", kind: "match", rival: 1 });
    render(StoryPage, { id: "provincial" });
    expect(screen.getByRole("link", { name: "Seguir el partido" }).getAttribute("href")).toBe(
      "/play/local.b",
    );
  });
});
