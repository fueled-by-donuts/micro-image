import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Meter, type Report, type Totals } from "./meter";
import type { Site } from "./sites";

const site: Site = { id: "one", hosts: [], sources: [], monthlyLoads: 10, monthlyNewImages: 2 };

/** Stands in for the Durable Object: adds up what it is told, and can be made to fail. */
function ledger() {
  const months: Record<string, Totals> = {};
  const report = vi.fn<Report>(async (_site, month, counts) => {
    const total = (months[month] ??= { loads: 0, newImages: 0 });
    total.loads += counts.loads;
    total.newImages += counts.newImages;
    return { ...total };
  });
  return { months, report };
}

const ignore = () => {};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2027-01-31T23:59:00Z") });
  vi.spyOn(console, "error").mockImplementation(ignore);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Meter", () => {
  it("reports within a second at first, then every ten", async () => {
    const { months, report } = ledger();
    const meter = new Meter(report, 10_000);

    meter.add("one", "loads", ignore);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(months["2027-01"]).toEqual({ loads: 1, newImages: 0 });

    for (let i = 0; i < 500; i++) {
      meter.add("one", "loads", ignore);
    }
    await vi.advanceTimersByTimeAsync(9_999);
    expect(report).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(report).toHaveBeenCalledTimes(2);
    expect(months["2027-01"]!.loads).toBe(501);
  });

  it("learns from its first report that other isolates used up the limit", async () => {
    const { months, report } = ledger();
    months["2027-01"] = { loads: 9, newImages: 0 };
    const meter = new Meter(report);

    expect(meter.isOver(site, "loads")).toBe(false);
    meter.add("one", "loads", ignore);
    await vi.advanceTimersByTimeAsync(1_000);

    expect(meter.isOver(site, "loads")).toBe(true);
    expect(meter.isOver(site, "newImages")).toBe(false);
  });

  it("counts what it has not reported, or is reporting, against the limit", async () => {
    const meter = new Meter(() => new Promise(ignore));
    meter.add("one", "newImages", ignore);
    expect(meter.isOver(site, "newImages")).toBe(false);
    meter.add("one", "newImages", ignore);
    expect(meter.isOver(site, "newImages")).toBe(true);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(meter.isOver(site, "newImages")).toBe(true);
  });

  it("starts from zero when the month turns, and credits late reports to their own month", async () => {
    const { months, report } = ledger();
    const meter = new Meter(report, 120_000);
    meter.add("one", "loads", ignore);
    await vi.advanceTimersByTimeAsync(1_000);
    for (let i = 0; i < 9; i++) {
      meter.add("one", "loads", ignore);
    }
    expect(meter.isOver(site, "loads")).toBe(true);

    await vi.advanceTimersByTimeAsync(59_000);
    expect(meter.isOver(site, "loads")).toBe(false);

    await vi.advanceTimersByTimeAsync(61_000);
    expect(months).toEqual({ "2027-01": { loads: 10, newImages: 0 } });
  });

  it("keeps the counts of a report that failed for the next one", async () => {
    const { months, report } = ledger();
    report.mockRejectedValueOnce(new Error("overloaded"));
    const meter = new Meter(report, 10_000);

    meter.add("one", "loads", ignore);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(months).toEqual({});

    meter.add("one", "loads", ignore);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(months["2027-01"]!.loads).toBe(2);
  });

  it("schedules a new report when the one it waited for never went out", async () => {
    const { months, report } = ledger();
    const meter = new Meter(report, 10_000);
    meter.add("one", "loads", ignore);
    await vi.advanceTimersByTimeAsync(1_000);

    // the runtime ended the request that held this timer
    vi.spyOn(globalThis, "setTimeout").mockImplementationOnce(() => 0 as never);
    meter.add("one", "loads", ignore);
    await vi.advanceTimersByTimeAsync(20_000);

    meter.add("one", "loads", ignore);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(months["2027-01"]!.loads).toBe(3);
  });
});
