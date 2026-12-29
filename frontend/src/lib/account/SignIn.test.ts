import { render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "$lib/i18n.svelte";
import SignIn from "./SignIn.svelte";
import { account, signIn } from "./account.svelte";
import { drawButton } from "./google";

vi.mock("./account.svelte", async () => ({
  account: { token: null, busy: false, ended: null },
  signIn: vi.fn(async () => true),
}));
vi.mock("./google", () => ({ drawButton: vi.fn(async () => {}), askInApp: vi.fn() }));

beforeEach(() => void vi.clearAllMocks());
afterEach(() => {
  account.ended = null;
  setLocale("es");
});

describe("the page that asks to sign in", () => {
  it("says why and what is kept, and signs in with Google's answer", () => {
    render(SignIn);
    expect(screen.getByRole("heading", { name: "Entrá para jugar" })).toBeTruthy();
    expect(screen.getByText(/podés jugar sin conexión/)).toBeTruthy();
    expect(screen.getByText(/Ni tu nombre ni tu correo/)).toBeTruthy();
    const policy = screen.getByRole("link", { name: "Política de privacidad" });
    expect(policy.getAttribute("href")).toBe("https://fddemarco.github.io/ignitro-web/privacidad/");
    vi.mocked(drawButton).mock.calls[0][1]("google's");
    expect(signIn).toHaveBeenCalledWith("google's");
  });

  it("links to the policy in the app's language", () => {
    setLocale("en");
    render(SignIn);
    const policy = screen.getByRole("link", { name: "Privacy policy" });
    expect(policy.getAttribute("href")).toBe("https://fddemarco.github.io/ignitro-web/en/privacy/");
  });

  it("says so when Google's button can't be had, or the server says no", async () => {
    vi.mocked(drawButton).mockRejectedValueOnce(new Error("offline"));
    const { unmount } = render(SignIn);
    expect(await screen.findByText(/No se pudo entrar/)).toBeTruthy();
    unmount();
    vi.mocked(signIn).mockResolvedValueOnce(false);
    render(SignIn);
    vi.mocked(drawButton).mock.calls[1][1]("google's");
    expect(await screen.findByText(/No se pudo entrar/)).toBeTruthy();
  });

  it.each([
    ["over", /Se cerró la sesión/],
    ["erased", /Tu cuenta se borró/],
  ] as const)("says why they are out: %s", (ended, words) => {
    account.ended = ended;
    render(SignIn);
    expect(screen.getByText(words)).toBeTruthy();
  });
});
