import type {
  Allocation,
  BellSlot,
  PlacedLesson,
  Rules,
  TeacherException,
  TimetableResult,
} from "./types/workload";
import { DAYS, DEFAULT_MAX_PER_DAY } from "./storage";
import { findConflicts } from "./scheduler";

export interface ConflictResolutionSuggestion {
  id: string;
  kind: "teacher" | "class" | "room";
  moveAllocId: string;
  moveLabel: string;
  fromDay: number;
  fromSlot: string;
  toDay: number;
  toSlot: string;
  toDayName: string;
  toSlotLabel: string;
  reason: string;
}

interface SlotClashGroup {
  kind: "teacher" | "class" | "room";
  day: number;
  slot: string;
  placements: PlacedLesson[];
}

function isTeacherBlocked(
  teacher: string,
  day: number,
  slotId: string,
  exceptions: TeacherException[],
): boolean {
  const tNorm = teacher.trim().toLowerCase();
  for (const ex of exceptions) {
    if (!ex.active) continue;
    if (ex.teacher.trim().toLowerCase() !== tNorm) continue;
    const dayMatch = ex.days.length === 0 || ex.days.includes(day);
    const slotMatch = ex.slots.length === 0 || ex.slots.includes(slotId);
    if (dayMatch && slotMatch) return true;
  }
  return false;
}

function collectSlotClashGroups(
  timetable: TimetableResult,
  allocMap: Map<string, Allocation>,
): SlotClashGroup[] {
  const bySlot = new Map<string, PlacedLesson[]>();
  for (const p of timetable.placed) {
    if (!allocMap.has(p.allocId)) continue;
    const key = `${p.day}|${p.slot}`;
    const list = bySlot.get(key) ?? [];
    list.push(p);
    bySlot.set(key, list);
  }

  const groups: SlotClashGroup[] = [];

  for (const [, slotPlacements] of bySlot.entries()) {
    if (slotPlacements.length < 2) continue;

    const checks: Array<{
      kind: "teacher" | "class" | "room";
      getKey: (a: Allocation) => string | null;
    }> = [
      { kind: "teacher", getKey: (a) => a.teacher.trim().toLowerCase() || null },
      { kind: "class", getKey: (a) => a.className.trim().toLowerCase() || null },
      { kind: "room", getKey: (a) => a.room?.trim().toLowerCase() || null },
    ];

    for (const check of checks) {
      const bucket = new Map<string, PlacedLesson[]>();
      for (const p of slotPlacements) {
        const alloc = allocMap.get(p.allocId);
        if (!alloc) continue;
        const k = check.getKey(alloc);
        if (!k) continue;
        const list = bucket.get(k) ?? [];
        list.push(p);
        bucket.set(k, list);
      }

      for (const [, colliding] of bucket.entries()) {
        if (colliding.length > 1) {
          groups.push({
            kind: check.kind,
            day: colliding[0].day,
            slot: colliding[0].slot,
            placements: colliding,
          });
        }
      }
    }
  }

  return groups;
}

export function buildConflictSuggestions(
  timetable: TimetableResult | null,
  allocations: Allocation[],
  bell: BellSlot[],
  rules: Rules,
  exceptions: TeacherException[],
): ConflictResolutionSuggestion[] {
  if (!timetable || timetable.placed.length === 0) return [];
  if (findConflicts(timetable, allocations).length === 0) return [];

  const allocMap = new Map(allocations.map((a) => [a.id, a]));
  const lessonSlots = bell.filter((s) => s.kind === "lesson");
  const maxPerDay = rules.maxPerDay || DEFAULT_MAX_PER_DAY;
  const clashGroups = collectSlotClashGroups(timetable, allocMap);

  const suggestions: ConflictResolutionSuggestion[] = [];
  const seenKeys = new Set<string>();

  for (const group of clashGroups) {
    for (const candidate of group.placements) {
      const alloc = allocMap.get(candidate.allocId);
      if (!alloc) continue;

      const tNorm = alloc.teacher.trim().toLowerCase();
      const cNorm = alloc.className.trim().toLowerCase();
      const rNorm = alloc.room?.trim().toLowerCase() || "";

      const orderedDays = [
        group.day,
        ...DAYS.map((_, idx) => idx).filter((d) => d !== group.day),
      ];

      let foundForCandidate: ConflictResolutionSuggestion | null = null;

      for (const targetDay of orderedDays) {
        const teacherDayCount = timetable.placed.filter((p) => {
          if (p.day !== targetDay) return false;
          if (
            p.allocId === candidate.allocId &&
            p.day === candidate.day &&
            p.slot === candidate.slot
          ) {
            return false;
          }
          const a = allocMap.get(p.allocId);
          return a?.teacher.trim().toLowerCase() === tNorm;
        }).length;

        if (targetDay !== candidate.day && teacherDayCount >= maxPerDay) {
          continue;
        }

        for (const targetSlot of lessonSlots) {
          if (targetDay === candidate.day && targetSlot.id === candidate.slot) {
            continue;
          }
          if (isTeacherBlocked(alloc.teacher, targetDay, targetSlot.id, exceptions)) {
            continue;
          }

          const occupied = timetable.placed.some((p) => {
            if (p.day !== targetDay || p.slot !== targetSlot.id) return false;
            if (
              p.allocId === candidate.allocId &&
              p.day === candidate.day &&
              p.slot === candidate.slot
            ) {
              return false;
            }
            const other = allocMap.get(p.allocId);
            if (!other) return false;
            const sameTeacher = other.teacher.trim().toLowerCase() === tNorm;
            const sameClass = other.className.trim().toLowerCase() === cNorm;
            const sameRoom = Boolean(rNorm) && other.room?.trim().toLowerCase() === rNorm;
            return sameTeacher || sameClass || sameRoom;
          });

          if (!occupied) {
            const suggestionId = `${group.kind}-${candidate.allocId}-${candidate.day}-${candidate.slot}->${targetDay}-${targetSlot.id}`;
            if (!seenKeys.has(suggestionId)) {
              seenKeys.add(suggestionId);
              foundForCandidate = {
                id: suggestionId,
                kind: group.kind,
                moveAllocId: candidate.allocId,
                moveLabel: `${alloc.subject} · ${alloc.className} (${alloc.teacher})`,
                fromDay: candidate.day,
                fromSlot: candidate.slot,
                toDay: targetDay,
                toSlot: targetSlot.id,
                toDayName: DAYS[targetDay] ?? `Day ${targetDay + 1}`,
                toSlotLabel: `P${targetSlot.label} (${targetSlot.start}–${targetSlot.end})`,
                reason:
                  targetDay === candidate.day
                    ? `Free slot on ${DAYS[targetDay]} with no teacher, class, or room overlap.`
                    : `Open slot on ${DAYS[targetDay]} within daily cap (${teacherDayCount + 1}/${maxPerDay}).`,
              };
            }
            break;
          }
        }

        if (foundForCandidate) break;
      }

      if (foundForCandidate) {
        suggestions.push(foundForCandidate);
      }
    }
  }

  return suggestions;
}

export function applyConflictSuggestion(
  timetable: TimetableResult,
  suggestion: ConflictResolutionSuggestion,
): TimetableResult {
  let moved = false;
  const nextPlaced: PlacedLesson[] = timetable.placed.map((p) => {
    if (
      !moved &&
      p.allocId === suggestion.moveAllocId &&
      p.day === suggestion.fromDay &&
      p.slot === suggestion.fromSlot
    ) {
      moved = true;
      return {
        ...p,
        day: suggestion.toDay,
        slot: suggestion.toSlot,
      };
    }
    return p;
  });

  return {
    ...timetable,
    placed: nextPlaced,
  };
}