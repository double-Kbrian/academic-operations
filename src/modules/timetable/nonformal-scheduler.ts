import type { Allocation, TeacherException } from "./types/workload";

export type NonFormalSessionKind =
  | "morning-prep"
  | "evening-prep"
  | "weekend-remedial";

export type NonFormalDayKey =
  | "Mon"
  | "Tue"
  | "Wed"
  | "Thu"
  | "Fri"
  | "Sat"
  | "Sun";

export const WEEKDAY_KEYS: NonFormalDayKey[] = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export const WEEKEND_KEYS: NonFormalDayKey[] = ["Sat", "Sun"];
export const ALL_NON_FORMAL_DAYS: NonFormalDayKey[] = [
  ...WEEKDAY_KEYS,
  ...WEEKEND_KEYS,
];

export function normalizeSchoolName(schoolName: string): string {
  return schoolName.trim().replace(/\s+/g, " ").toLowerCase();
}

export interface SchoolNonFormalConfig {
  schoolName: string;
  includeMorningPrep: boolean;
  morningPrepStart: string;
  morningPrepEnd: string;
  morningPrepDays: NonFormalDayKey[];
  includeEveningPrep: boolean;
  eveningPrepStart: string;
  eveningPrepEnd: string;
  eveningPrepDays: NonFormalDayKey[];
  includeWeekendRemedial: boolean;
  weekendDays: NonFormalDayKey[];
  weekendSlotsPerDay: number;
  weekendStartTime: string;
  weekendSlotMinutes: number;
  maxSessionsPerTeacherPerWeek: number;
}

export interface NonFormalSlotEntry {
  id: string;
  day: NonFormalDayKey;
  kind: NonFormalSessionKind;
  label: string;
  timeRange: string;
  allocId?: string;
  subject: string;
  teacher: string;
  className: string;
  room?: string;
  hasConflict?: boolean;
}

export interface NonFormalScheduleResult {
  schoolName: string;
  generatedAt: string;
  entries: NonFormalSlotEntry[];
  unassignedCount: number;
}

export function createDefaultSchoolNonFormalConfig(
  schoolName: string,
): SchoolNonFormalConfig {
  return {
    schoolName,
    includeMorningPrep: true,
    morningPrepStart: "05:30",
    morningPrepEnd: "06:45",
    morningPrepDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    includeEveningPrep: true,
    eveningPrepStart: "16:15",
    eveningPrepEnd: "18:00",
    eveningPrepDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    includeWeekendRemedial: true,
    weekendDays: ["Sat", "Sun"],
    weekendSlotsPerDay: 2,
    weekendStartTime: "08:30",
    weekendSlotMinutes: 90,
    maxSessionsPerTeacherPerWeek: 6,
  };
}

function addMinutes(hhmm: string, minsToAdd: number): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const total = (((h * 60 + m + minsToAdd) % (24 * 60)) + 24 * 60) % (24 * 60);
  const outH = String(Math.floor(total / 60)).padStart(2, "0");
  const outM = String(total % 60).padStart(2, "0");
  return `${outH}:${outM}`;
}

function isDayBlockedForTeacher(
  teacher: string,
  day: NonFormalDayKey,
  exceptions: TeacherException[],
): boolean {
  const weekdayIndex = WEEKDAY_KEYS.indexOf(day);
  if (weekdayIndex < 0) return false;
  const tNorm = teacher.trim().toLowerCase();
  return exceptions.some(
    (ex) =>
      ex.active &&
      ex.teacher.trim().toLowerCase() === tNorm &&
      ex.slots.length === 0 &&
      (ex.days.length === 0 || ex.days.includes(weekdayIndex)),
  );
}

export function generateNonFormalTimetable(
  config: SchoolNonFormalConfig,
  allocations: Allocation[],
  exceptions: TeacherException[] = [],
): NonFormalScheduleResult {
  const sessionWindows: Array<{
    day: NonFormalDayKey;
    kind: NonFormalSessionKind;
    label: string;
    timeRange: string;
  }> = [];

  if (config.includeMorningPrep) {
    for (const day of config.morningPrepDays) {
      sessionWindows.push({
        day,
        kind: "morning-prep",
        label: "Morning Prep",
        timeRange: `${config.morningPrepStart}–${config.morningPrepEnd}`,
      });
    }
  }

  if (config.includeEveningPrep) {
    for (const day of config.eveningPrepDays) {
      sessionWindows.push({
        day,
        kind: "evening-prep",
        label: "Evening Prep",
        timeRange: `${config.eveningPrepStart}–${config.eveningPrepEnd}`,
      });
    }
  }

  if (config.includeWeekendRemedial) {
    for (const day of config.weekendDays) {
      for (let i = 0; i < Math.max(1, config.weekendSlotsPerDay); i += 1) {
        const start = addMinutes(
          config.weekendStartTime,
          i * config.weekendSlotMinutes,
        );
        const end = addMinutes(start, config.weekendSlotMinutes);
        sessionWindows.push({
          day,
          kind: "weekend-remedial",
          label: `Weekend Remedial ${i + 1}`,
          timeRange: `${start}–${end}`,
        });
      }
    }
  }

  const teacherWeeklyCount = new Map<string, number>();
  const busyTeacherWindow = new Set<string>();
  const busyClassWindow = new Set<string>();
  const busyRoomWindow = new Set<string>();

  const entries: NonFormalSlotEntry[] = [];
  let unassignedCount = 0;

  // Prioritize core/exam & practical subjects for remedial & prep slots
  const rankedAllocs = [...allocations].sort((a, b) => b.perWeek - a.perWeek);

  for (const win of sessionWindows) {
    const windowKey = `${win.day}|${win.kind}|${win.timeRange}`;
    const candidate = rankedAllocs.find((alloc) => {
      const tNorm = alloc.teacher.trim().toLowerCase();
      const cNorm = alloc.className.trim().toLowerCase();
      const rNorm = alloc.room?.trim().toLowerCase() || "";
      if (!tNorm || !cNorm) return false;

      const currentCount = teacherWeeklyCount.get(tNorm) ?? 0;
      if (currentCount >= config.maxSessionsPerTeacherPerWeek) return false;
      if (isDayBlockedForTeacher(alloc.teacher, win.day, exceptions)) return false;

      const tBusy = busyTeacherWindow.has(`${windowKey}|t:${tNorm}`);
      const cBusy = busyClassWindow.has(`${windowKey}|c:${cNorm}`);
      const rBusy = rNorm ? busyRoomWindow.has(`${windowKey}|r:${rNorm}`) : false;

      return !tBusy && !cBusy && !rBusy;
    });

    if (candidate) {
      const tNorm = candidate.teacher.trim().toLowerCase();
      const cNorm = candidate.className.trim().toLowerCase();
      const rNorm = candidate.room?.trim().toLowerCase() || "";

      teacherWeeklyCount.set(tNorm, (teacherWeeklyCount.get(tNorm) ?? 0) + 1);
      busyTeacherWindow.add(`${windowKey}|t:${tNorm}`);
      busyClassWindow.add(`${windowKey}|c:${cNorm}`);
      if (rNorm) busyRoomWindow.add(`${windowKey}|r:${rNorm}`);

      entries.push({
        id: `nf-${win.day}-${win.kind}-${win.timeRange}-${candidate.id}`,
        day: win.day,
        kind: win.kind,
        label: win.label,
        timeRange: win.timeRange,
        allocId: candidate.id,
        subject: candidate.subject,
        teacher: candidate.teacher,
        className: candidate.className,
        room: candidate.room,
      });
    } else {
      unassignedCount += 1;
      entries.push({
        id: `nf-open-${win.day}-${win.kind}-${win.timeRange}`,
        day: win.day,
        kind: win.kind,
        label: win.label,
        timeRange: win.timeRange,
        subject: "Supervised Self-Study",
        teacher: "Duty Master",
        className: "All Streams",
        room: "Main Hall",
      });
    }
  }

  return {
    schoolName: config.schoolName,
    generatedAt: new Date().toISOString(),
    entries,
    unassignedCount,
  };
}