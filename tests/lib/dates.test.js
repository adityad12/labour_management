import { describe, it, expect } from "vitest";
import { istDateString, istDayRange, istNoon, isISODay } from "@/lib/dates";

describe("istDateString", () => {
  it("returns the IST calendar day, not the UTC one", () => {
    // 02:00 IST on 3 Dec = 20:30 UTC on 2 Dec. The old code used
    // toISOString() and would have said "2026-12-02".
    expect(istDateString(new Date("2026-12-02T20:30:00Z"))).toBe("2026-12-03");
  });

  it("rolls over exactly at IST midnight", () => {
    expect(istDateString(new Date("2026-12-02T18:29:59Z"))).toBe("2026-12-02");
    expect(istDateString(new Date("2026-12-02T18:30:00Z"))).toBe("2026-12-03");
  });
});

describe("istDayRange / istNoon", () => {
  it("covers exactly one IST day", () => {
    const { start, end } = istDayRange("2026-12-03");
    expect(start.toISOString()).toBe("2026-12-02T18:30:00.000Z");
    expect(end.toISOString()).toBe("2026-12-03T18:29:59.999Z");
  });

  it("puts noon inside that same IST day", () => {
    expect(istDateString(istNoon("2026-12-03"))).toBe("2026-12-03");
  });
});

describe("isISODay", () => {
  it("accepts YYYY-MM-DD only", () => {
    expect(isISODay("2026-12-03")).toBe(true);
    expect(isISODay("03-12-2026")).toBe(false);
    expect(isISODay(undefined)).toBe(false);
  });
});
