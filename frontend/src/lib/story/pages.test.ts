import { fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { goto } from "$app/navigation";
import { createTable } from "$lib/table/create";
import { profile } from "$lib/profile.svelte";
import LeaguePage from "./LeaguePage.svelte";
import StoryPath from "./StoryPath.svelte";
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
  setStory({ hero: "novato" });
});

const button = (name: string) => screen.getByRole("button", { name });

describe("the story's start", () => {
  it("takes the player as Novato, with a name", async () => {
    setStory({});
    render(StoryStart);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: /Novata/ }).disabled).toBe(true);
    const name = screen.getByLabelText("Tu nombre");
    await fireEvent.input(name, { target: { value: " " } });
    expect(button("Empezar")).toHaveProperty("disabled", true);
    await fireEvent.input(name, { target: { value: "Beto" } });
    await fireEvent.click(button("Empezar"));
    expect(story().hero).toBe("novato");
    expect(profile.name).toBe("Beto");
  });
});

describe("the four leagues", () => {
  it("open one at a time", () => {
    setStory({ hero: "novato", won: ["barrial"], beaten: ["barrial"] });
    render(StoryPath);
    expect(screen.getByTestId("tier-barrial").textContent).toContain("Cantera también perdió");
    expect(screen.getByTestId("tier-provincial").getAttribute("aria-current")).toBe("step");
    expect(screen.getByTestId("tier-provincial").getAttribute("href")).toBe(
      "/truco/story/provincial",
    );
    expect(screen.getByTestId("tier-nacional").getAttribute("href")).toBeNull();
    expect(screen.getByTestId("tier-nacional").textContent).toContain("Liga provincial");
  });
});

describe("a league's page", () => {
  it("starts it, deals the partido and goes to its table", async () => {
    vi.mocked(createTable).mockResolvedValue({ id: "local.n" });
    render(LeaguePage, { id: "barrial" });
    await fireEvent.click(button("Empezar la liga"));
    expect(screen.getByRole("heading", { name: "Fecha 1 de 3" })).toBeTruthy();
    expect(within(screen.getByTestId("positions")).getAllByRole("row")).toHaveLength(5);
    await fireEvent.click(button("Jugar"));
    await waitFor(() => expect(goto).toHaveBeenCalledWith("/play/local.n"));
  });

  it("says why a partido couldn't be dealt", async () => {
    vi.mocked(createTable).mockResolvedValue({ error: "Sin motor" });
    startLeague("barrial", 1);
    render(LeaguePage, { id: "barrial" });
    await fireEvent.click(button("Jugar"));
    expect((await screen.findByRole("alert")).textContent).toBe("Sin motor");
    expect(button("Jugar")).toHaveProperty("disabled", false);
  });

  it("explains the rival's version, and only what it changes", () => {
    setStory({ hero: "novato", won: ["barrial", "provincial"] });
    startLeague("nacional", 1);
    render(LeaguePage, { id: "nacional" });
    expect(screen.getByRole("heading", { name: "Truco Mendocino" })).toBeTruthy();
    expect(screen.getAllByRole("definition")).toHaveLength(1);
    expect(screen.getByText("Al mejor de 3, a 30")).toBeTruthy();
  });

  it("asks before starting over, and then does", async () => {
    startLeague("barrial", 1);
    sit({ id: "a", tier: "barrial", kind: "match", rival: 1 });
    await finish("a", [9, 15]);
    render(LeaguePage, { id: "barrial" });
    await fireEvent.click(button("Empezar la liga de nuevo"));
    await fireEvent.click(button("Cancelar"));
    expect(story().leagues.barrial?.matches).toHaveLength(2);
    await fireEvent.click(button("Empezar la liga de nuevo"));
    await fireEvent.click(button("Empezar de nuevo"));
    expect(story().leagues.barrial?.matches).toHaveLength(0);
  });

  it("opens the champion's series once the league is won", () => {
    setStory({ hero: "novato", won: ["barrial"], series: { barrial: [1, 2] } });
    render(LeaguePage, { id: "barrial" });
    expect(screen.getByRole("heading", { name: "Serie contra Cantera" })).toBeTruthy();
    expect(screen.getByText(/Cantera ganó la serie 2 a 1/)).toBeTruthy();
    expect(button("Jugar otra serie")).toBeTruthy();
  });

  it("sends the player to the partido left in another league first", () => {
    setStory({ hero: "novato", won: ["barrial"] });
    startLeague("barrial", 1);
    startLeague("provincial", 1);
    sit({ id: "local.b", tier: "barrial", kind: "match", rival: 1 });
    render(LeaguePage, { id: "provincial" });
    expect(screen.getByRole("link", { name: "Seguir el partido" }).getAttribute("href")).toBe(
      "/play/local.b",
    );
  });
});
