import { describe, expect, it } from "vitest";
import { cloneRecord, hasCycle, isCalendarDay, isPlainObject, isTimestamp } from "../src/core/records";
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
});
