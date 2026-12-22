import { beforeEach, describe, expect, it } from "vitest";
import { goneNotice, leaveNotice, takeNotice } from "./notice";

describe("table notices", () => {
  beforeEach(() => sessionStorage.clear());

  it("show once", () => {
    expect(takeNotice()).toBeNull();
    leaveNotice("lobby_expired");
    expect(takeNotice()).toBe("lobby_expired");
    expect(takeNotice()).toBeNull();
  });

  it("say why a game isn't there", () => {
    expect(goneNotice("abc", "lobby_expired")).toBe("lobby_expired");
    expect(goneNotice("abc", "Game not found")).toBe("game_gone");
    expect(goneNotice("local.abc", "Game not found")).toBe("local_gone");
  });

  it("ignore what isn't one", () => {
    sessionStorage.setItem("table.notice", "nope");
    expect(takeNotice()).toBeNull();
  });
});
