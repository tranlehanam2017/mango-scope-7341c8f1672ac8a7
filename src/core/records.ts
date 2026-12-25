import type { EnergyLevel, LifeRecord, TimeOfDay } from "../types";

const DANGEROUS_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const ENERGY_LEVELS: readonly EnergyLevel[] = ["high", "medium", "low"];
const TIMES_OF_DAY: readonly TimeOfDay[] = ["morning", "afternoon", "evening"];

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function isSafeObjectKey(key: string): boolean {
  return typeof key === "string" && key.trim().length > 0 && !DANGEROUS_OBJECT_KEYS.has(key);
}

export function isImpactDimensions(value: unknown): value is Record<string, number> {
  if (!isPlainObject(value)) return false;
  if (Object.keys(value).length > 50) return false;
  for (const [key, val] of Object.entries(value)) {
    if (!isSafeObjectKey(key)) return false;
    if (key.trim().length < 1 || key.length > 80) return false;
    if (typeof val !== "number" || !Number.isFinite(val) || val < -1000 || val > 1000) return false;
  }
  return true;
}

export function cloneRecord(record: LifeRecord): LifeRecord {
  return {
    id: record.id,
    title: record.title,
    category: record.category,
    dueDate: record.dueDate,
    effort: record.effort,
    impact: record.impact,
    status: record.status,
    notes: record.notes,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    dependsOn:
      typeof record.dependsOn === "string" && record.dependsOn.trim().length > 0
        ? record.dependsOn
        : undefined,
    parentId:
      typeof record.parentId === "string" && record.parentId.trim().length > 0
        ? record.parentId
        : undefined,
    impactDimensions:
      record.impactDimensions == null || !isPlainObject(record.impactDimensions)
        ? undefined
        : Object.fromEntries(
            Object.entries(record.impactDimensions)
              .filter(
                ([key, value]) =>
                  isSafeObjectKey(key) &&
                  key.trim().length > 0 &&
                  key.length <= 80 &&
                  typeof value === "number" &&
                  Number.isFinite(value) &&
                  value >= -1000 &&
                  value <= 1000,
              )
              .slice(0, 50),
          ),
    preferredEnergy:
      record.preferredEnergy == null ||
      typeof record.preferredEnergy !== "string" ||
      !ENERGY_LEVELS.includes(record.preferredEnergy as EnergyLevel)
        ? undefined
        : record.preferredEnergy,
    preferredTime:
      record.preferredTime == null ||
      typeof record.preferredTime !== "string" ||
      !TIMES_OF_DAY.includes(record.preferredTime as TimeOfDay)
        ? undefined
        : record.preferredTime,
    postponedCount:
      record.postponedCount == null ||
      typeof record.postponedCount !== "number" ||
      !Number.isInteger(record.postponedCount) ||
      record.postponedCount < 0
        ? undefined
        : record.postponedCount,
  };
}

export function isCalendarDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 40 ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return false;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return false;
  const canonical = value.includes(".") ? value : value.replace(/Z$/, ".000Z");
  return parsed.toISOString() === canonical;
}

export function hasCycle(targets: ReadonlyMap<unknown, unknown>): boolean {
  if (!(targets instanceof Map)) return false;
  for (const start of targets.keys()) {
    if (typeof start !== "string" || start.length === 0) continue;
    const seen = new Set<string>([start]);
    let cursor: unknown = targets.get(start);
    while (typeof cursor === "string" && cursor.length > 0) {
      if (seen.has(cursor)) return true;
      seen.add(cursor);
      cursor = targets.get(cursor);
    }
  }
  return false;
}
