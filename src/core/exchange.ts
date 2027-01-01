import type { LifeRecord } from "../types";
import type { ThemeConfig } from "../types";
import { cloneRecord, hasCycle, isPlainObject, isLifeRecord } from "./records";

export { revisionLedger, type RevisionLedger } from "../generated/revision-ledger";

function isImportedRecord(value: unknown, theme: ThemeConfig): value is LifeRecord {
  if (!isLifeRecord(value)) return false;
  return theme.categories.includes((value as LifeRecord).category);
}

export function importJson(raw: string, theme: ThemeConfig): LifeRecord[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("invalid JSON");
  }
  if (!isPlainObject(parsed)) {
    throw new Error("invalid backup envelope");
  }
  const envelope = parsed as { schema?: unknown; records?: unknown };
  if (envelope.schema !== 1) {
    throw new Error("unsupported schema version");
  }
  if (!Array.isArray(envelope.records)) {
    throw new Error("records must be an array");
  }

  const ids = new Set<string>();
  const records: LifeRecord[] = [];
  for (const item of envelope.records) {
    if (!isImportedRecord(item, theme)) {
      throw new Error("invalid record");
    }
    const record = cloneRecord(item as LifeRecord);
    if (ids.has(record.id)) {
      throw new Error(`duplicate id: ${record.id}`);
    }
    ids.add(record.id);
    records.push(record);
  }

  for (const record of records) {
    if (record.dependsOn !== undefined) {
      if (record.dependsOn === record.id) {
        throw new Error("invalid record: self dependency");
      }
      if (!ids.has(record.dependsOn)) {
        throw new Error("invalid record: dangling dependency");
      }
    }
    if (record.parentId !== undefined) {
      if (record.parentId === record.id) {
        throw new Error("invalid record: self parent");
      }
      if (!ids.has(record.parentId)) {
        throw new Error("invalid record: dangling parent");
      }
    }
  }

  const dependencyTargets = new Map(records.map((record) => [record.id, record.dependsOn]));
  const parentTargets = new Map(records.map((record) => [record.id, record.parentId]));
  if (hasCycle(dependencyTargets)) {
    throw new Error("invalid record: cyclic dependency");
  }
  if (hasCycle(parentTargets)) {
    throw new Error("invalid record: cyclic parent");
  }

  return records;
}

export function exportJson(records: readonly LifeRecord[]): string {
  return JSON.stringify(
    { schema: 1, records: records.map((record) => cloneRecord(record)) },
    null,
    2,
  );
}

function csvEscape(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportCsv(records: readonly LifeRecord[]): string {
  const headers = [
    "id", "title", "category", "dueDate", "effort", "impact", "status", "notes",
    "impactDimensions", "createdAt", "updatedAt", "dependsOn", "parentId", "preferredEnergy",
    "preferredTime", "postponedCount",
  ];
  const rows = records.map((record) => {
    const normalized = cloneRecord(record);
    return headers
      .map((header) => {
        if (header === "impactDimensions") {
          return csvEscape(normalized.impactDimensions ? JSON.stringify(normalized.impactDimensions) : "");
        }
        return csvEscape(String((normalized as Record<string, unknown>)[header] ?? ""));
      })
      .join(",");
  });
  return [headers.join(","), ...rows].join("\n");
}

export const parseJson = importJson;
export const toJson = exportJson;
export const toCsv = exportCsv;

export function downloadText(filename: string, content: string, mimeType = "text/plain"): void {
  if (typeof document === "undefined" || typeof URL === "undefined" || typeof Blob === "undefined") return;
  if (typeof URL.createObjectURL !== "function" || typeof document.createElement !== "function") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  let attached = false;
  try {
    if (document.body) {
      document.body.appendChild(anchor);
      attached = true;
    }
    anchor.click();
  } finally {
    if (attached && anchor.parentNode) {
      try {
        anchor.parentNode.removeChild(anchor);
      } catch {
        /* ignore cleanup failures */
      }
    }
    try {
      URL.revokeObjectURL(url);
    } catch {
      /* ignore cleanup failures */
    }
  }
}

export const download = downloadText;

export { cloneRecord } from "./records";
