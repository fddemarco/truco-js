// @vitest-environment node
import { describe, expect, it } from "vitest";
import { GOOD_MS, PING_SAMPLES, PingMeter, SLOW_MS, pingLevel, serverMs } from "./ping";

describe("the table's ping", () => {
  it("reads the server's time from Server-Timing", () => {
    expect(serverMs("app;dur=12.5")).toBe(12.5);
    expect(serverMs("cdn;dur=3, app;desc=x;dur=40")).toBe(40);
    expect(serverMs("cdn;dur=3")).toBeNull();
    expect(serverMs("app;dur=oops")).toBeNull();
    expect(serverMs(null)).toBeNull();
  });

  it("splits the round trip into the network's share and the server's", () => {
    const ping = new PingMeter().add(250, 180);
    expect(ping).toEqual({ total: 250, server: 180, network: 70, level: "good" });
    expect(new PingMeter().add(250, null)).toMatchObject({ server: null, network: null });
  });

  it("is the median of the last polls, so one slow answer doesn't make it jump", () => {
    const meter = new PingMeter();
    for (const ms of [100, 110, 3000, 120]) meter.add(ms, 10);
    expect(meter.current().total).toBe(115);
    for (let i = 0; i < PING_SAMPLES; i++) meter.add(2000, 1500);
    expect(meter.current()).toMatchObject({ total: 2000, server: 1500, level: "bad" });
  });

  it("rates the ping by how the table feels", () => {
    expect(pingLevel(GOOD_MS)).toBe("good");
    expect(pingLevel(GOOD_MS + 1)).toBe("fair");
    expect(pingLevel(SLOW_MS)).toBe("fair");
    expect(pingLevel(SLOW_MS + 1)).toBe("bad");
  });
});
