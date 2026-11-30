import type { Allocation, BellSlot, LegacyLesson, PlannerState, Rules } from "./types/workload";

export const STORAGE_KEY = "twms-state-v2";
export const LEGACY_LESSONS_KEY = "timetable-lessons";

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;
export const DEFAULT_MAX_PER_DAY = 7;

export const DEFAULT_RULES: Rules = {
  noBackToBackSciences: true,
  peAfternoonOnly: true,
  maxPerDay: DEFAULT_MAX_PER_DAY,
};

export const KENYAN_DAY: BellSlot[] = [
  { id: "p1", label: "1", start: "08:00", end: "08:40", kind: "lesson" },
  { id: "p2", label: "2", start: "08:40", end: "09:20", kind: "lesson" },
  { id: "p3", label: "3", start: "09:20", end: "10:00", kind: "lesson" },
  { id: "b1", label: "Tea break", start: "10:00", end: "10:20", kind: "break" },
  { id: "p4", label: "4", start: "10:20", end: "11:00", kind: "lesson" },
  { id: "p5", label: "5", start: "11:00", end: "11:40", kind: "lesson" },
  { id: "p6", label: "6", start: "11:40", end: "12:20", kind: "lesson" },
  { id: "p7", label: "7", start: "12:20", end: "13:00", kind: "lesson" },
  { id: "b2", label: "Lunch", start: "13:00", end: "14:00", kind: "break" },
  { id: "p8", label: "8", start: "14:00", end: "14:40", kind: "lesson" },
  { id: "p9", label: "9", start: "14:40", end: "15:20", kind: "lesson" },
  { id: "b3", label: "Games / Clubs", start: "15:20", end: "16:30", kind: "break" },
];

export function createInitialState(): PlannerState {
  return {
    version: 2,
    schoolName: "Senior School",
    allocs: migrateLegacyLessons(),
    bell: KENYAN_DAY,
    rules: { ...DEFAULT_RULES },
    exceptions: [],
    timetable: null,
    needsRegeneration: false,
    updatedAt: new Date().toISOString(),
  };
}

export function migrateLegacyLessons(): Allocation[] {
  try {
    const raw = localStorage.getItem(LEGACY_LESSONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    const grouped = new Map<string, Allocation>();
    for (const item of parsed as LegacyLesson[]) {
      if (!item?.teacher || !item?.subject || !item?.className) continue;
      const key = [
        item.teacher.trim().toLowerCase(),
        item.subject.trim().toLowerCase(),
        item.className.trim().toLowerCase(),
      ].join("|");
      const existing = grouped.get(key);
      if (existing) {
        existing.perWeek += 1;
      } else {
        grouped.set(key, {
          id: `migrated-${crypto.randomUUID()}`,
          teacher: item.teacher.trim(),
          subject: item.subject.trim(),
          className: item.className.trim(),
          perWeek: 1,
          doubles: 0,
        });
      }
    }
    return Array.from(grouped.values());
  } catch {
    return [];
  }
}

export function loadPlannerState(): PlannerState {
  const fallback = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    return {
      version: 2,
      schoolName: parsed.schoolName || fallback.schoolName,
      allocs: Array.isArray(parsed.allocs) ? parsed.allocs : fallback.allocs,
      bell: Array.isArray(parsed.bell) && parsed.bell.length ? parsed.bell : KENYAN_DAY,
      rules: { ...DEFAULT_RULES, ...(parsed.rules ?? {}) },
      exceptions: Array.isArray(parsed.exceptions) ? parsed.exceptions : [],
      timetable: parsed.timetable ?? null,
      needsRegeneration: Boolean(parsed.needsRegeneration),
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return fallback;
  }
}

export function savePlannerState(state: PlannerState): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ ...state, updatedAt: new Date().toISOString() }),
  );
}