import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AccountSettings from "./AccountSettings.svelte";
import { erase, signOut } from "./account.svelte";

vi.mock("./account.svelte", async () => ({
  account: { token: "key", busy: false },
  signOut: vi.fn(async () => {}),
  erase: vi.fn(async () => true),
}));

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
beforeEach(() => {
  vi.clearAllMocks();
  render(AccountSettings);
});

describe("the account, in the settings", () => {
  it("signs out", async () => {
    await press("Cerrar sesión");
    expect(signOut).toHaveBeenCalled();
  });

  it("deletes the account only after asking", async () => {
    await press("Borrar la cuenta");
    await press("No borrar");
    expect(erase).not.toHaveBeenCalled();
    await press("Borrar la cuenta");
    expect(screen.getByText(/para siempre/)).toBeTruthy();
    await press("Borrar todo");
    expect(erase).toHaveBeenCalledOnce();
  });

  it("says so when it couldn't be deleted", async () => {
    vi.mocked(erase).mockResolvedValueOnce(false);
    await press("Borrar la cuenta");
    await press("Borrar todo");
    expect(await screen.findByText(/No se pudo borrar/)).toBeTruthy();
  });
});
