import { describe, expect, it } from "vitest";
import { cloneRecord, hasCycle, isCalendarDay, isPlainObject, isTimestamp, isImpactDimensions } from "../src/core/records";
import type { LifeRecord } from "../src/types";

const record = (overrides: Partial<LifeRecord> = {}): LifeRecord => ({
  id: "one",
  title: "Example",
  category: "General",
  dueDate: "2026-08-20",
  effort: 30,
  impact: 3,
  status: "planned",
  notes: "",
  createdAt: "2026-08-01T00:00:00Z",
  updatedAt: "2026-08-01T00:00:00Z",
  impactDimensions: { reach: 2 },
  ...overrides,
});

describe("record helpers", () => {
  it("clones records without sharing nested references", () => {
    const original = record();
    const cloned = cloneRecord(original);
    expect(cloned).not.toBe(original);
    expect(cloned.impactDimensions).not.toBe(original.impactDimensions);
    original.impactDimensions!.reach = 99;
    expect(cloned.impactDimensions?.reach).toBe(2);
  });

  it("rejects non-plain inputs when cloning", () => {
    expect(() => cloneRecord(null as never)).toThrow();
    expect(() => cloneRecord([] as never)).toThrow();
    expect(() => cloneRecord("record" as never)).toThrow();
  });

  it("rejects invalid required fields when cloning", () => {
    expect(() => cloneRecord({ ...record(), title: "" } as LifeRecord)).toThrow();
    expect(() => cloneRecord({ ...record(), effort: 0 } as LifeRecord)).toThrow();
    expect(() => cloneRecord({ ...record(), createdAt: "yesterday" } as LifeRecord)).toThrow();
  });

  it("drops invalid optional fields when cloning", () => {
    const cloned = cloneRecord(
      record({
        dependsOn: "   ",
        parentId: "x".repeat(200),
        preferredEnergy: "loud" as LifeRecord["preferredEnergy"],
        postponedCount: -1,
      }),
    );
    expect(cloned.dependsOn).toBeUndefined();
    expect(cloned.parentId).toBeUndefined();
    expect(cloned.preferredEnergy).toBeUndefined();
    expect(cloned.postponedCount).toBeUndefined();
  });

  it("detects dependency cycles", () => {
    const targets = new Map([
      ["a", "b"],
      ["b", "a"],
    ]);
    expect(hasCycle(targets)).toBe(true);
  });

  it("ignores non-string cursor values", () => {
    const targets = new Map<any, any>([["a", 42]]);
    expect(hasCycle(targets)).toBe(false);
  });

  it("validates calendar days", () => {
    expect(isCalendarDay("2024-02-29")).toBe(true);
    expect(isCalendarDay("2023-02-29")).toBe(false);
    expect(isCalendarDay("not-a-date")).toBe(false);
  });

  it("validates canonical timestamps", () => {
    expect(isTimestamp("2026-08-20T00:00:00Z")).toBe(true);
    expect(isTimestamp("2026-08-20T00:00:00.123Z")).toBe(true);
    expect(isTimestamp("2026-02-30T00:00:00Z")).toBe(false);
  });

  it("recognizes plain objects", () => {
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject(Object.create(null))).toBe(true);
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject(null)).toBe(false);
    expect(isPlainObject("object")).toBe(false);
  });

  it("validates impact dimensions as a plain bounded object", () => {
    expect(isImpactDimensions({ reach: 2 })).toBe(true);
    expect(isImpactDimensions(Object.create(null))).toBe(true);
    expect(isImpactDimensions({ reach: Number.NaN })).toBe(false);
    expect(isImpactDimensions({ reach: 2000 })).toBe(false);
    expect(isImpactDimensions({ "": 1 })).toBe(false);
    expect(isImpactDimensions({ __proto__: 1 })).toBe(false);
    expect(isImpactDimensions([])).toBe(false);
    expect(isImpactDimensions(null)).toBe(false);
  });

  it("filters unsafe or out-of-bounds impact dimensions when cloning", () => {
    const original = record({
      impactDimensions: { reach: 2, __proto__: 1, bad: Number.POSITIVE_INFINITY, huge: 5000 } as unknown as Record<string, number>,
    });
    const cloned = cloneRecord(original);
    expect(cloned.impactDimensions).toEqual({ reach: 2 });
  });
});
