import { beforeEach, describe, expect, it } from "vitest";
import { leaveNotice, takeNotice } from "./notice";

describe("table notices", () => {
  beforeEach(() => sessionStorage.clear());

  it("show once", () => {
    expect(takeNotice()).toBeNull();
    leaveNotice("lobby_expired");
    expect(takeNotice()).toBe("lobby_expired");
    expect(takeNotice()).toBeNull();
  });

  it("ignore what isn't one", () => {
    sessionStorage.setItem("table.notice", "nope");
    expect(takeNotice()).toBeNull();
  });
});
