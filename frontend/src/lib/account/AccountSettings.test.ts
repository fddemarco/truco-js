import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AccountSettings from "./AccountSettings.svelte";
import { account, erase, signIn, signOut } from "./account.svelte";
import { drawButton } from "./google";

vi.mock("./account.svelte", async () => ({
  account: { token: null, busy: false, trouble: null },
  signIn: vi.fn(async () => "imported"),
  signOut: vi.fn(async () => {}),
  erase: vi.fn(async () => true),
}));
vi.mock("./google", () => ({ drawButton: vi.fn(async () => {}), askInApp: vi.fn() }));

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
beforeEach(() => void vi.clearAllMocks());
afterEach(() => void (account.token = null));

describe("the account, in the settings", () => {
  it("says that playing needs none and what is kept, and signs in with Google's answer", async () => {
    render(AccountSettings);
    expect(screen.getByText(/Para jugar no hace falta/)).toBeTruthy();
    expect(screen.getByText(/Ni tu nombre ni tu correo/)).toBeTruthy();
    vi.mocked(drawButton).mock.calls[0][1]("google's");
    expect(signIn).toHaveBeenCalledWith("google's");
    expect(await screen.findByText(/ya está en tu cuenta/)).toBeTruthy();
  });

  it("says so when Google's button can't be had", async () => {
    vi.mocked(drawButton).mockRejectedValueOnce(new Error("offline"));
    render(AccountSettings);
    expect(await screen.findByText(/No se pudo entrar/)).toBeTruthy();
  });

  it("signs out", async () => {
    account.token = "key";
    render(AccountSettings);
    await press("Cerrar sesión");
    expect(signOut).toHaveBeenCalled();
  });

  it("deletes the account only after asking", async () => {
    account.token = "key";
    render(AccountSettings);
    await press("Borrar la cuenta");
    await press("No borrar");
    expect(erase).not.toHaveBeenCalled();
    await press("Borrar la cuenta");
    expect(screen.getByText(/para siempre/)).toBeTruthy();
    await press("Borrar todo");
    expect(erase).toHaveBeenCalledOnce();
    expect(await screen.findByText("Tu cuenta se borró.")).toBeTruthy();
  });
});
