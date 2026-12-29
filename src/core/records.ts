import type { EnergyLevel, ItemStatus, LifeRecord, TimeOfDay } from "../types";

const DANGEROUS_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);
export const ENERGY_LEVELS: readonly EnergyLevel[] = ["high", "medium", "low"];
export const TIMES_OF_DAY: readonly TimeOfDay[] = ["morning", "afternoon", "evening"];
export const MAX_ID_LENGTH = 120;
export const VALID_STATUSES: readonly ItemStatus[] = ["planned", "active", "stale", "done", "archived"];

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

export function isLifeRecord(value: unknown): value is LifeRecord {
  if (!isPlainObject(value)) return false;
  const raw = value;
  if (typeof raw.id !== "string" || raw.id.trim().length < 1 || raw.id.length > MAX_ID_LENGTH) return false;
  if (typeof raw.title !== "string" || raw.title.trim().length < 1 || raw.title.length > 100) return false;
  if (typeof raw.category !== "string" || raw.category.trim().length < 1) return false;
  if (!isCalendarDay(raw.dueDate)) return false;
  if (typeof raw.effort !== "number" || !Number.isFinite(raw.effort) || raw.effort < 1 || raw.effort > 480) return false;
  if (typeof raw.impact !== "number" || !Number.isInteger(raw.impact) || raw.impact < 1 || raw.impact > 5) return false;
  if (typeof raw.status !== "string" || !VALID_STATUSES.includes(raw.status as ItemStatus)) return false;
  if (typeof raw.notes !== "string" || raw.notes.length > 600) return false;
  if (!isTimestamp(raw.createdAt) || !isTimestamp(raw.updatedAt)) return false;

  if (raw.dependsOn !== undefined && raw.dependsOn !== null) {
    if (typeof raw.dependsOn !== "string" || raw.dependsOn.trim().length < 1 || raw.dependsOn.length > MAX_ID_LENGTH) return false;
  }
  if (raw.parentId !== undefined && raw.parentId !== null) {
    if (typeof raw.parentId !== "string" || raw.parentId.trim().length < 1 || raw.parentId.length > MAX_ID_LENGTH) return false;
  }
  if (raw.impactDimensions !== undefined && raw.impactDimensions !== null) {
    if (!isImpactDimensions(raw.impactDimensions)) return false;
  }
  if (raw.preferredEnergy !== undefined && raw.preferredEnergy !== null) {
    if (typeof raw.preferredEnergy !== "string" || !ENERGY_LEVELS.includes(raw.preferredEnergy as EnergyLevel)) return false;
  }
  if (raw.preferredTime !== undefined && raw.preferredTime !== null) {
    if (typeof raw.preferredTime !== "string" || !TIMES_OF_DAY.includes(raw.preferredTime as TimeOfDay)) return false;
  }
  if (raw.postponedCount !== undefined && raw.postponedCount !== null) {
    if (typeof raw.postponedCount !== "number" || !Number.isInteger(raw.postponedCount) || raw.postponedCount < 0) return false;
  }
  return true;
}

export function cloneRecord(record: LifeRecord): LifeRecord {
  if (!isPlainObject(record)) {
    throw new Error("record must be a plain object");
  }
  const raw = record as Record<string, unknown>;

  if (typeof raw.id !== "string" || raw.id.trim().length < 1 || raw.id.length > MAX_ID_LENGTH) {
    throw new Error("record must have a valid id");
  }
  if (typeof raw.title !== "string" || raw.title.trim().length < 1 || raw.title.length > 100) {
    throw new Error("record must have a valid title");
  }
  if (typeof raw.category !== "string" || raw.category.trim().length < 1) {
    throw new Error("record must have a valid category");
  }
  if (!isCalendarDay(raw.dueDate)) {
    throw new Error("record must have a valid due date");
  }
  if (typeof raw.effort !== "number" || !Number.isFinite(raw.effort) || raw.effort < 1 || raw.effort > 480) {
    throw new Error("record must have a valid effort");
  }
  if (typeof raw.impact !== "number" || !Number.isInteger(raw.impact) || raw.impact < 1 || raw.impact > 5) {
    throw new Error("record must have a valid impact");
  }
  if (typeof raw.status !== "string" || !VALID_STATUSES.includes(raw.status as ItemStatus)) {
    throw new Error("record must have a valid status");
  }
  if (typeof raw.notes !== "string" || raw.notes.length > 600) {
    throw new Error("record must have valid notes");
  }
  if (!isTimestamp(raw.createdAt) || !isTimestamp(raw.updatedAt)) {
    throw new Error("record must have valid timestamps");
  }

  const dependsOn =
    typeof raw.dependsOn === "string" &&
    raw.dependsOn.trim().length > 0 &&
    raw.dependsOn.length <= MAX_ID_LENGTH
      ? raw.dependsOn
      : undefined;
  const parentId =
    typeof raw.parentId === "string" &&
    raw.parentId.trim().length > 0 &&
    raw.parentId.length <= MAX_ID_LENGTH
      ? raw.parentId
      : undefined;

  const preferredEnergy =
    typeof raw.preferredEnergy === "string" &&
    ENERGY_LEVELS.includes(raw.preferredEnergy as EnergyLevel)
      ? (raw.preferredEnergy as EnergyLevel)
      : undefined;
  const preferredTime =
    typeof raw.preferredTime === "string" &&
    TIMES_OF_DAY.includes(raw.preferredTime as TimeOfDay)
      ? (raw.preferredTime as TimeOfDay)
      : undefined;
  const postponedCount =
    typeof raw.postponedCount === "number" &&
    Number.isInteger(raw.postponedCount) &&
    raw.postponedCount >= 0
      ? raw.postponedCount
      : undefined;

  return {
    id: raw.id,
    title: raw.title,
    category: raw.category,
    dueDate: raw.dueDate,
    effort: raw.effort,
    impact: raw.impact,
    status: raw.status as ItemStatus,
    notes: raw.notes,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    dependsOn,
    parentId,
    impactDimensions:
      raw.impactDimensions == null || !isPlainObject(raw.impactDimensions)
        ? undefined
        : Object.fromEntries(
            Object.entries(raw.impactDimensions)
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
    preferredEnergy,
    preferredTime,
    postponedCount,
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
