import { describe, expect, it } from "vitest";
import { downloadText, exportCsv, exportJson, importJson } from "../src/core/exchange";
import { theme } from "../src/theme";
import type { LifeRecord } from "../src/types";

const record = (overrides: Partial<LifeRecord> = {}): LifeRecord => ({
  id: "one",
  title: "Example",
  category: theme.categories[0],
  dueDate: "2026-08-20",
  effort: 30,
  impact: 3,
  status: "planned",
  notes: "",
  createdAt: "2026-08-01T00:00:00Z",
  updatedAt: "2026-08-01T00:00:00Z",
  ...overrides,
});

describe("JSON exchange", () => {
  it("round-trips records through JSON", () => {
    const records = [record()];
    expect(importJson(exportJson(records), theme)).toEqual(records);
  });

  it("escapes commas and quotes in CSV output", () => {
    const csv = exportCsv([record({ notes: 'a,b "c"' })]);
    expect(csv).toContain('a,b ""c""');
  });

  it("does not throw when browser download APIs are unavailable", () => {
    expect(() => downloadText("note.txt", "hello")).not.toThrow();
  });
});
