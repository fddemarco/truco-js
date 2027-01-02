import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const phone = vi.hoisted(() => ({ share: vi.fn() }));
vi.mock("@capacitor/share", () => ({ Share: phone }));
const where = vi.hoisted(() => ({ inApp: true }));
vi.mock("$lib/flags", async (original) => ({
  ...(await original<typeof import("$lib/flags")>()),
  get IN_APP() {
    return where.inApp;
  },
}));

import { emptyPurse, openPurse, parsePurse, purse, WELCOME } from "./purse.svelte";
import { FIRST, LINK, offerAt, payShare, shareGame, WEEKLY, weekOf } from "./share";
import ShareGame from "./ShareGame.svelte";

const sunday = new Date(2026, 11, 27, 23, 59);
const monday = new Date(2026, 11, 28, 0, 0);
const earned = () => purse.matchsticks - WELCOME;
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  emptyPurse();
  where.inApp = true;
  phone.share.mockReset().mockResolvedValue({ activityType: "com.whatsapp" });
});
afterEach(() => {
  emptyPurse();
  vi.unstubAllGlobals();
});

const week = (monday: number) => [0, 1, 2, 3].map(() => payShare(new Date(2026, 11, monday)));

describe("what sharing pays", () => {
  it("is a lot the first times, and then a little every week, less each time", () => {
    expect([1, 2, 3, 4].map(() => payShare(sunday))).toEqual([500, 250, 100, 0]);
    expect(offerAt(sunday)).toEqual({ prizes: WEEKLY, earned: 0, over: true });
    expect(week(28)).toEqual([100, 50, 25, 0]);
    expect(week(35)).toEqual([100, 50, 25, 0]); // January 4th
    expect(earned()).toBe(850 + 175 * 2);
  });

  it("keeps the first times for whoever shares slowly", () => {
    expect(payShare(sunday)).toBe(FIRST[0]);
    expect(offerAt(monday)).toEqual({ prizes: FIRST, earned: 1, over: false });
    expect(payShare(monday)).toBe(FIRST[1]);
    expect(payShare(new Date(2027, 5, 1))).toBe(FIRST[2]);
    expect(offerAt(new Date(2027, 5, 1)).over).toBe(true);
  });

  it("goes by the player's weeks, from Monday, across a change of year too", () => {
    expect([weekOf(sunday), weekOf(monday)]).toEqual(["2026-12-21", "2026-12-28"]);
    expect(weekOf(new Date(2027, 0, 3))).toBe("2026-12-28");
    expect(weekOf(new Date(2027, 0, 4))).toBe("2027-01-04");
  });

  it("is kept with the purse", () => {
    payShare(sunday);
    const kept = openPurse(localStorage.getItem("purse"));
    expect(kept).toEqual({ ...purse });
    expect(kept.shared.first).toBe(1);
    const broken = parsePurse('{"shared":{"first":"x","week":3,"times":-1}}');
    expect(broken.shared).toEqual({ first: 0, week: "", times: 0 });
  });
});

describe("the button", () => {
  it("opens the phone's menu with the link to Google Play, and pays", async () => {
    render(ShareGame);
    await press("Compartir");
    expect(await screen.findByText("+500 fósforos")).toBeTruthy();
    expect(phone.share.mock.calls[0][0].url).toBe(LINK);
    expect(new URL(LINK).searchParams.get("id")).toBe("app.ignitro");
    await press("Compartir");
    expect(await screen.findByText("+250 fósforos")).toBeTruthy();
  });

  it("pays nothing when the menu is closed or fails", async () => {
    render(ShareGame);
    phone.share.mockRejectedValueOnce(new Error("Share canceled"));
    await press("Compartir");
    const button = screen.getByRole("button", { name: "Compartir" });
    await vi.waitFor(() => expect(button).toHaveProperty("disabled", false));
    phone.share.mockRejectedValueOnce(new Error("no menu"));
    await press("Compartir");
    expect(await screen.findByText(/No se pudo compartir/)).toBeTruthy();
    expect(earned()).toBe(0);
  });

  it("pays for copying the link too", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(ShareGame);
    await press("Copiar enlace");
    expect(await screen.findByText(/Enlace copiado/)).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(LINK);
    expect(earned()).toBe(FIRST[0]);
  });

  it("still shares once nothing more is paid, and says when it pays again", async () => {
    for (const _ of FIRST) payShare();
    render(ShareGame);
    expect(screen.getByText(/Desde el lunes ganás de nuevo/)).toBeTruthy();
    const before = earned();
    await press("Compartir");
    await vi.waitFor(() => expect(phone.share).toHaveBeenCalled());
    expect(earned()).toBe(before);
  });

  it("uses the browser's menu on the website, or copies where there is none", async () => {
    where.inApp = false;
    const share = vi.fn().mockRejectedValue(new DOMException("closed", "AbortError"));
    vi.stubGlobal("navigator", { ...navigator, share });
    expect(await shareGame()).toBe("closed");
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await shareGame()).toBe("copied");
  });
});
