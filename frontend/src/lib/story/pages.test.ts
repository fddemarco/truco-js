import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { goto, pushState } from "$app/navigation";
import { createTable } from "$lib/table/create";
import { profile } from "$lib/profile.svelte";
import { flags, type Flags } from "$lib/flags";
import { addFosforos, emptyPurse, purse } from "$lib/shop/purse.svelte";
import { OFFER } from "$lib/shop/offer";
import { scoringFor } from "./partido";
import StoryPage from "./StoryPage.svelte";
import StoryStart from "./StoryStart.svelte";
import { finish, setStory, sit, startLeague, story, type Story } from "./story.svelte";
import { versionFor } from "./league";
import { ROCA, TIER_IDS, TIERS } from "./tiers";

vi.mock("$app/navigation", () => ({ goto: vi.fn(), pushState: vi.fn() }));
vi.mock("$lib/table/create", () => ({ createTable: vi.fn() }));
vi.mock("$lib/local/localTable", async (original) => ({
  ...(await original<object>()),
  warmLocalTable: vi.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  profile.name = "Ana";
  setStory({ hero: "novato" });
});

const button = (name: string) => screen.getByRole("button", { name });

describe("the story's start", () => {
  const switches = flags as Flags;
  afterEach(() => {
    switches.novataStory = false;
  });

  it("begins as Novato at once, while Novata can't be chosen", async () => {
    setStory({});
    render(StoryStart);
    expect(screen.queryByRole("radio")).toBeNull();
    await waitFor(() =>
      expect(goto).toHaveBeenCalledWith("/truco/story/barrial", { replaceState: true }),
    );
    expect(goto).toHaveBeenCalledOnce();
    expect(story().hero).toBe("novato");
  });

  it("asks for no username", async () => {
    setStory({});
    profile.name = "";
    render(StoryStart);
    await waitFor(() => expect(story().hero).toBe("novato"));
  });

  it("takes the player as one of the two, with the username they have", async () => {
    switches.novataStory = true;
    setStory({});
    render(StoryStart);
    expect(screen.queryByRole("textbox")).toBeNull();
    await fireEvent.click(screen.getByRole("radio", { name: "Novata" }));
    await fireEvent.click(button("Empezar"));
    expect(story().hero).toBe("novata");
    expect(profile.name).toBe("Ana");
    expect(goto).toHaveBeenCalledWith("/truco/story/barrial");
  });
});

describe("the map", () => {
  it("only shows the leagues already open", () => {
    setStory({ hero: "novato", won: ["barrial"], read: ["road"] });
    render(StoryPage, { id: "provincial" });
    expect(screen.getByTestId("tier-barrial").getAttribute("href")).toBe("/truco/story/barrial");
    expect(screen.getByTestId("tier-provincial").getAttribute("aria-current")).toBe("page");
    expect(screen.queryByTestId("tier-nacional")).toBeNull();
  });

  it("has no flags before the Mundial", () => {
    setStory({ hero: "novato", won: ["barrial", "provincial", "nacional"] });
    startLeague("nacional", 1);
    startLeague("mundial", 1);
    const national = render(StoryPage, { id: "nacional" });
    expect(national.container.querySelectorAll('img[src*="/flags/"]')).toHaveLength(0);
    national.unmount();
    const { container } = render(StoryPage, { id: "mundial" });
    expect(container.querySelectorAll('img[src*="/flags/"]').length).toBeGreaterThan(0);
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

describe("what comes before the first league", () => {
  const invited: Partial<Story> = { hero: "novato", read: ["opening", "teacher"], taught: true };
  // jsdom has no animations: a transition ends at once.
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (media: string) => ({ media, matches: media.includes("reduce") }));
  });
  afterEach(() => vi.unstubAllGlobals());
  const inDialog = (name: string) =>
    within(screen.getByTestId("story-invitation")).getByRole("button", { name });
  /** To the end of what Roca says: a tap writes the line and another goes on. */
  async function hear(until: string) {
    for (let i = 0; i < 20 && !screen.queryByRole("button", { name: until }); i++)
      await fireEvent.click(screen.getByTestId("story-invitation"));
  }

  it("never shows the map before a comic, or between one and Roca's table", async () => {
    vi.mocked(createTable).mockReturnValue(new Promise(() => {}));
    render(StoryPage, { id: "barrial" });
    expect(screen.queryByTestId("story-map")).toBeNull();
    await fireEvent.click(button("Saltar"));
    expect(screen.getByTestId("story-cover")).toBeTruthy();
  });

  it("shows the page if Roca's table couldn't be dealt", async () => {
    vi.mocked(createTable).mockResolvedValue({ error: "Sin motor" });
    render(StoryPage, { id: "barrial" });
    await fireEvent.click(button("Saltar"));
    expect((await screen.findByRole("alert")).textContent).toBe("Sin motor");
    expect(screen.queryByTestId("story-cover")).toBeNull();
  });

  it("is Roca's invitation: yes, and he explains the league and it starts", async () => {
    setStory(invited);
    render(StoryPage, { id: "barrial" });
    expect(screen.queryByTestId("story-map")).toBeNull();
    await hear("¡Quiero!");
    await fireEvent.click(inDialog("¡Quiero!"));
    expect(screen.getByText(/Son 3 rivales/, { selector: ".sr-only" })).toBeTruthy();
    await hear("A jugar");
    expect(story().leagues.barrial).toBeUndefined();
    await fireEvent.click(inDialog("Saltar"));
    expect(story().leagues.barrial?.matches).toEqual([]);
    expect(screen.getByRole("heading", { name: "Fecha 1 de 6" })).toBeTruthy();
  });

  it("takes a no: a partido that counts for nothing, or the lessons, and he asks again", async () => {
    vi.mocked(createTable).mockResolvedValue({ id: "local.f" });
    setStory(invited);
    const { unmount } = render(StoryPage, { id: "barrial" });
    await hear("No quiero");
    await fireEvent.click(inDialog("No quiero"));
    await fireEvent.click(inDialog("Clases de Roca"));
    expect(screen.getByTestId("class-scene")).toBeTruthy();
    await fireEvent.click(
      within(screen.getByTestId("class-scene")).getByRole("button", { name: "Saltar" }),
    );
    expect(screen.queryByTestId("class-scene")).toBeNull();
    await fireEvent.click(inDialog("Jugar con Novata"));
    await waitFor(() => expect(goto).toHaveBeenCalledWith("/play/local.f"));
    expect(story()).toMatchObject({ table: null, declined: true, leagues: {} });
    unmount();
    render(StoryPage, { id: "barrial" });
    expect(screen.getByText(/sigue abierta/, { selector: ".sr-only" })).toBeTruthy();
    expect(inDialog("¡Quiero!")).toBeTruthy();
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
    addFosforos(20 - purse.fosforos);
    render(StoryPage, { id: "barrial" });
    expect(screen.queryByRole("button", { name: "Jugar" })).toBeNull();
    expect(screen.getByTestId("story-wait").textContent).toMatch(/En viaje a\s*La canchita/);
    expect(screen.getByTestId("story-trip")).toBeTruthy();
    expect(screen.getByRole("timer").textContent?.trim()).toMatch(/^(1:00|0:59)$/);
    await fireEvent.click(screen.getByRole("button", { name: /Llegar ya/ }));
    expect(purse.fosforos).toBe(0);
    expect(button("Jugar")).toBeTruthy();
    expect(screen.queryByTestId("story-trip")).toBeNull();
  });

  it("can't be paid without enough fósforos", () => {
    addFosforos(-purse.fosforos);
    render(StoryPage, { id: "barrial" });
    expect(screen.getByRole("button", { name: /Llegar ya/ })).toHaveProperty("disabled", true);
    expect(screen.queryByRole("link", { name: /sin esperas/ })).toBeNull();
  });

  it("offers Ignitro completo to whoever can't pay it, where it is sold", async () => {
    const switches = flags as Flags;
    const was = switches.payments;
    switches.payments = true;
    try {
      addFosforos(-purse.fosforos);
      render(StoryPage, { id: "barrial" });
      await fireEvent.click(screen.getByRole("button", { name: /Llegar ya/ }));
      expect(pushState).toHaveBeenCalledWith("", expect.objectContaining({ sheet: OFFER }));
      expect(screen.getByTestId("story-wait")).toBeTruthy();
    } finally {
      switches.payments = was;
    }
  });
});

describe("a league's page", () => {
  it("starts it, deals the partido and goes to its table", async () => {
    vi.mocked(createTable).mockResolvedValue({ id: "local.n" });
    setStory({ hero: "novato", won: ["barrial"], read: ["road"] });
    render(StoryPage, { id: "provincial" });
    await fireEvent.click(button("Empezar la liga"));
    expect(screen.getByRole("heading", { name: "Fecha 1 de 8" })).toBeTruthy();
    expect(within(screen.getByTestId("positions")).getAllByRole("row")).toHaveLength(6);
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
    setStory({ hero: "novato", won: ["barrial", "provincial"], read: ["country", "mendoza"] });
    startLeague("nacional", 1);
    render(StoryPage, { id: "nacional" });
    expect(screen.getByRole("heading", { name: "Truco Mendocino" })).toBeTruthy();
    expect(screen.getByText("la Jarilla de Mendoza")).toBeTruthy();
    expect(screen.getAllByRole("definition")).toHaveLength(1);
    expect(screen.getByText("Al mejor de 5, a 30")).toBeTruthy();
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

  it("opens the champion's series once the Mundial is won", () => {
    setStory({ hero: "novato", won: [...TIER_IDS], series: { mundial: [4, 6] } });
    render(StoryPage, { id: "mundial" });
    expect(screen.getByRole("heading", { name: "Serie contra Tiburón" })).toBeTruthy();
    expect(screen.getByText(/Tiburón ganó la serie 6 a 4/)).toBeTruthy();
    expect(button("Jugar otra serie")).toBeTruthy();
  });

  it("has no champion before the Mundial", () => {
    setStory({ hero: "novato", won: ["barrial"] });
    startLeague("barrial", 1);
    render(StoryPage, { id: "barrial" });
    expect(screen.queryByRole("heading", { name: /Serie/ })).toBeNull();
    expect(screen.queryByText("Campeón de la liga")).toBeNull();
  });

  it("says the version drawn for a partido of the Mundial", () => {
    setStory({ hero: "novato", won: ["barrial", "provincial", "nacional"] });
    let seed = 0;
    while (versionFor(TIERS.mundial, 1, 0, seed) !== "bonaerense") seed++;
    startLeague("mundial", seed);
    render(StoryPage, { id: "mundial" });
    expect(screen.getByRole("heading", { name: "Truco Bonaerense" })).toBeTruthy();
    expect(screen.getByText("A 40")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Fecha 1 de 16" })).toBeTruthy();
  });

  it("gives what was won, to put on there and then", async () => {
    startLeague("barrial", 1);
    for (const [i, rival] of [1, 2, 3, 1, 2, 3].entries()) {
      sit({ id: `w${i}`, tier: "barrial", kind: "match", rival });
      await finish(`w${i}`, [15, 3]);
    }
    render(StoryPage, { id: "barrial" });
    expect(screen.getByRole("button", { name: "Cantera" })).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Chispita" }));
    expect(profile.character).toBe("chispita");
  });

  it("says which bot the last rival beaten opens in Partida local", async () => {
    startLeague("barrial", 1);
    sit({ id: "a", tier: "barrial", kind: "match", rival: 2 });
    await finish("a", [15, 9]);
    const { unmount } = render(StoryPage, { id: "barrial" });
    const news = screen.getByRole("link", { name: /Maníaco/ });
    expect(news.getAttribute("href")).toBe("/truco/local");
    unmount();
    // Said once: the next partido has its own news, or none.
    sit({ id: "b", tier: "barrial", kind: "match", rival: 2 });
    await finish("b", [15, 9]);
    render(StoryPage, { id: "barrial" });
    expect(screen.queryByRole("link", { name: /Maníaco/ })).toBeNull();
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

  it("ends with a partido against Roca, once the world champion is beaten", async () => {
    vi.mocked(createTable).mockResolvedValue({ id: "local.last" });
    const won = [...TIER_IDS];
    setStory({ hero: "novato", won, series: { mundial: [5, 3] } });
    const { unmount } = render(StoryPage, { id: "mundial" });
    expect(screen.queryByRole("heading", { name: "El último partido" })).toBeNull();
    unmount();

    // Chapter 5 comes first, once.
    setStory({ hero: "novato", won, beaten: ["mundial"], read: ["truth"] });
    render(StoryPage, { id: "mundial" });
    const last = within(screen.getByRole("region", { name: "El último partido" }));
    expect(last.queryByRole("link", { name: /doctorado/ })).toBeNull();
    await fireEvent.click(last.getByRole("button", { name: "Jugar" }));
    await waitFor(() => expect(goto).toHaveBeenCalledWith("/play/local.last"));
    const { body, bots } = vi.mocked(createTable).mock.calls[0][0];
    expect(bots).toEqual({ 1: "deep-32-long" });
    expect(body).toMatchObject({
      seats: [{}, { name: "Roca", character: "roca_campeon" }],
    });
    expect(scoringFor("mundial", "final", ROCA).target).toBe(30);
    // Lost, it can be played again; won, it stays won.
    await finish("local.last", [29, 30]);
    expect(story()).toMatchObject({ final: false, table: null });
    sit({ id: "b", tier: "mundial", kind: "final", rival: 8 });
    await finish("b", [30, 29]);
    sit({ id: "c", tier: "mundial", kind: "final", rival: 8 });
    await finish("c", [3, 30]);
    expect(story().final).toBe(true);
    cleanup();

    // Chapter 6 ends the story, and then the page says what was won.
    render(StoryPage, { id: "mundial" });
    expect(screen.queryByTestId("story-map")).toBeNull();
    await fireEvent.click(button("Saltar"));
    expect(screen.getByText("Le ganaste al verdadero campeón.")).toBeTruthy();
    expect(screen.getByRole("link", { name: /doctorado/ }).getAttribute("href")).toBe(
      "/truco/learn",
    );
  });
});
