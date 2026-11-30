import type {
  Allocation,
  BellSlot,
  PlacedLesson,
  Rules,
  SubjectSchedulingConstraints,
  TeacherException,
  TimetableResult,
} from "./types/workload";
import { DAYS, DEFAULT_MAX_PER_DAY, DEFAULT_RULES, KENYAN_DAY } from "./storage";
import { canonicalTeacherKey } from "../shared/teacherIdentity";

const PE_PATTERN = /\b(pe|p\.e\.?|physical education|games|sports?)\b/i;
const SCIENCE_PATTERN = /chem|bio|phys|science|agric/i;

export const isPE = (subject: string) => PE_PATTERN.test(subject);
export const isScience = (subject: string) => SCIENCE_PATTERN.test(subject);

export function doublePairs(bell: BellSlot[]): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i = 0; i < bell.length - 1; i++) {
    if (bell[i].kind === "lesson" && bell[i + 1].kind === "lesson") {
      pairs.push([bell[i].id, bell[i + 1].id]);
    }
  }
  return pairs;
}

export function applyPreferences(
  allocs: Allocation[],
  bell: BellSlot[],
  rules: Rules,
  exceptions: TeacherException[],
  subjectConstraints: SubjectSchedulingConstraints = {},
): Allocation[] {
  const lunchIdx = bell.findIndex((s) => /lunch/i.test(s.label));
  const afternoonSlots = bell
    .filter((s, idx) => s.kind === "lesson" && lunchIdx >= 0 && idx > lunchIdx)
    .map((s) => s.id);

  const blockedByTeacher = new Map<string, Set<string>>();
  for (const ex of exceptions) {
    if (!ex.active) continue;
    const key = canonicalTeacherKey(ex.teacher);
    const set = blockedByTeacher.get(key) ?? new Set<string>();
    const targetSlots = ex.slots.length ? ex.slots : ["*"];
    for (const d of ex.days) {
      for (const slot of targetSlots) {
        set.add(`${d}|${slot}`);
      }
    }
    blockedByTeacher.set(key, set);
  }

  return allocs.map((a) => {
    const extra = blockedByTeacher.get(canonicalTeacherKey(a.teacher, a.tscNo));
    const subjectConstraint = subjectConstraints[a.subject.trim().toLowerCase()];
    const periods =
      rules.peAfternoonOnly && isPE(a.subject)
        ? afternoonSlots.filter((slot) => a.periods === undefined || a.periods.includes(slot))
        : a.periods;

    return {
      ...a,
      periods,
      prefer:
        a.prefer ??
        (subjectConstraint?.preferAfternoon ? "afternoon" : undefined),
      doubles:
        subjectConstraint?.allowDoubles === false
          ? 0
          : Math.max(a.doubles, subjectConstraint?.requiredDoubleLessons ?? 0),
      unavailable: extra
        ? Array.from(new Set([...(a.unavailable ?? []), ...extra]))
        : a.unavailable,
    };
  });
}

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function runAttempt(
  preparedAllocs: Allocation[],
  bell: BellSlot[],
  seed: number,
  rules: Rules,
  subjectConstraints: SubjectSchedulingConstraints,
): TimetableResult {
  const rand = seededRandom(seed);
  const slotIndex = new Map(bell.map((s, i) => [s.id, i]));
  const lessonIds = bell.filter((s) => s.kind === "lesson").map((s) => s.id);
  const pairs = doublePairs(bell);
  const lunchIdx = bell.findIndex((s) => /lunch/i.test(s.label));

  const neighbours = (slotId: string) => {
    const idx = slotIndex.get(slotId);
    if (idx === undefined) return [];
    return [bell[idx - 1], bell[idx + 1]].flatMap((s) => (s?.kind === "lesson" ? [s.id] : []));
  };

  const isMorning = (slotId: string) => {
    const idx = slotIndex.get(slotId) ?? 0;
    return lunchIdx < 0 ? idx < bell.length / 2 : idx < lunchIdx;
  };

  const busy = new Set<string>();
  const classSubject = new Map<string, string>();
  const teacherDayCount = new Map<string, number>();
  const allocDayCount = new Map<string, number>();
  const subjectDayCount = new Map<string, number>();
  const placed: PlacedLesson[] = [];
  const unplaced: TimetableResult["unplaced"] = [];

  const resourceKeys = (a: Allocation, day: number, slot: string) => {
    const tKey = canonicalTeacherKey(a.teacher, a.tscNo);
    const cKey = a.className.trim().toLowerCase();
    const list = [`t|${tKey}|${day}|${slot}`, `c|${cKey}|${day}|${slot}`];
    if (a.room?.trim()) {
      list.push(`r|${a.room.trim().toLowerCase()}|${day}|${slot}`);
    }
    const subjectConstraint = subjectConstraints[a.subject.trim().toLowerCase()];
    if (subjectConstraint?.exclusiveFacilityLock && subjectConstraint.facility) {
      list.push(
        `f|${subjectConstraint.facility.trim().toLowerCase()}|${day}|${slot}`,
      );
    }
    return list;
  };

  const canPlace = (a: Allocation, day: number, slots: string[]) => {
    const tKey = canonicalTeacherKey(a.teacher, a.tscNo);
    const maxPerDay = rules.maxPerDay || DEFAULT_MAX_PER_DAY;
    const subjectConstraint = subjectConstraints[a.subject.trim().toLowerCase()];
    if (
      subjectConstraint?.requiresLabOrRoom &&
      !a.room?.trim()
    ) {
      return false;
    }
    if ((teacherDayCount.get(`${tKey}|${day}`) ?? 0) + slots.length > maxPerDay) return false;
    if (
      subjectConstraint &&
      (subjectDayCount.get(`${a.id}|${day}`) ?? 0) + slots.length >
        subjectConstraint.maxPerDay
    ) {
      return false;
    }
    if (a.periods !== undefined && !slots.every((s) => a.periods?.includes(s))) return false;

    const blocked = a.unavailable ?? [];
    if (blocked.includes(`${day}|*`) || slots.some((s) => blocked.includes(`${day}|${s}`))) {
      return false;
    }

    if (rules.noBackToBackSciences && isScience(a.subject)) {
      const cKey = a.className.trim().toLowerCase();
      for (const s of slots) {
        for (const n of neighbours(s)) {
          if (slots.includes(n)) continue;
          const adjacentSubj = classSubject.get(`${cKey}|${day}|${n}`);
          if (
            adjacentSubj &&
            isScience(adjacentSubj) &&
            adjacentSubj.trim().toLowerCase() !== a.subject.trim().toLowerCase()
          ) {
            return false;
          }
        }
      }
    }

    return slots.every((s) => resourceKeys(a, day, s).every((k) => !busy.has(k)));
  };

  const place = (a: Allocation, day: number, slots: string[], isDouble: boolean) => {
    const tKey = canonicalTeacherKey(a.teacher, a.tscNo);
    const cKey = a.className.trim().toLowerCase();
    for (const s of slots) {
      resourceKeys(a, day, s).forEach((k) => busy.add(k));
      classSubject.set(`${cKey}|${day}|${s}`, a.subject);
      placed.push({ allocId: a.id, day, slot: s, double: isDouble });
    }
    teacherDayCount.set(`${tKey}|${day}`, (teacherDayCount.get(`${tKey}|${day}`) ?? 0) + slots.length);
    allocDayCount.set(`${a.id}|${day}`, (allocDayCount.get(`${a.id}|${day}`) ?? 0) + 1);
    subjectDayCount.set(
      `${a.id}|${day}`,
      (subjectDayCount.get(`${a.id}|${day}`) ?? 0) + slots.length,
    );
  };

  const scoreOption = (a: Allocation, slots: string[]) => {
    let score = rand();
    if (a.prefer) {
      const matchesTime = slots.every((s) => isMorning(s) === (a.prefer === "morning"));
      if (matchesTime) score += 20;
    }
    return score;
  };

  const pickBest = <T extends string | [string, string]>(a: Allocation, day: number, options: T[]) => {
    let bestChoice: T | undefined;
    let bestScore = -Infinity;
    for (const opt of options) {
      const slots = typeof opt === "string" ? [opt] : [...opt];
      if (!canPlace(a, day, slots)) continue;
      const sc = scoreOption(a, slots);
      if (sc > bestScore) {
        bestScore = sc;
        bestChoice = opt;
      }
    }
    return bestChoice;
  };

  const orderedDays = (a: Allocation) =>
    [0, 1, 2, 3, 4]
      .map((d) => ({ d, count: allocDayCount.get(`${a.id}|${d}`) ?? 0, tie: rand() }))
      .sort((x, y) => x.count - y.count || x.tie - y.tie)
      .map((x) => x.d);

  const orderedAllocs = [...preparedAllocs].sort(
    (a, b) =>
      (b.room?.trim() ? 1 : 0) - (a.room?.trim() ? 1 : 0) ||
      b.doubles - a.doubles ||
      b.perWeek - a.perWeek ||
      rand() - 0.5,
  );

  for (const a of orderedAllocs) {
    const doubleCount = Math.min(a.doubles, Math.floor(a.perWeek / 2));
    let missing = 0;

    for (let i = 0; i < doubleCount; i++) {
      let placedDouble = false;
      for (const d of orderedDays(a)) {
        if ((allocDayCount.get(`${a.id}|${d}`) ?? 0) > 0) continue;
        const pair = pickBest(a, d, pairs);
        if (pair) {
          place(a, d, pair, true);
          placedDouble = true;
          break;
        }
      }
      if (!placedDouble) missing += 2;
    }

    const singleCount = a.perWeek - doubleCount * 2;
    for (let i = 0; i < singleCount; i++) {
      let placedSingle = false;
      for (const requireFreshDay of [true, false]) {
        for (const d of orderedDays(a)) {
          if (requireFreshDay && (allocDayCount.get(`${a.id}|${d}`) ?? 0) > 0) continue;
          const slot = pickBest(a, d, lessonIds);
          if (slot) {
            place(a, d, [slot], false);
            placedSingle = true;
            break;
          }
        }
        if (placedSingle) break;
      }
      if (!placedSingle) missing += 1;
    }

    if (missing > 0) {
      unplaced.push({ allocId: a.id, missing });
    }
  }

  return { placed, unplaced };
}

export function generateTimetable(
  rawAllocs: Allocation[],
  bell: BellSlot[] = KENYAN_DAY,
  rules: Rules = DEFAULT_RULES,
  exceptions: TeacherException[] = [],
  tries = 30,
  subjectConstraints: SubjectSchedulingConstraints = {},
): TimetableResult {
  const prepared = applyPreferences(
    rawAllocs,
    bell,
    rules,
    exceptions,
    subjectConstraints,
  );
  let best: TimetableResult | null = null;
  let bestPenalty = Infinity;

  for (let t = 1; t <= tries; t++) {
    const candidate = runAttempt(
      prepared,
      bell,
      t * 7919,
      rules,
      subjectConstraints,
    );
    const missingTotal = candidate.unplaced.reduce((sum, u) => sum + u.missing, 0);
    const penalty = missingTotal * 1000 + findConflicts(candidate, rawAllocs).length * 500;
    if (penalty < bestPenalty) {
      best = candidate;
      bestPenalty = penalty;
    }
    if (penalty === 0) break;
  }

  return {
    ...(best ?? { placed: [], unplaced: [] }),
    generatedAt: new Date().toISOString(),
  };
}

export function findConflicts(timetable: TimetableResult, allocs: Allocation[]): string[] {
  const allocMap = new Map(allocs.map((a) => [a.id, a]));
  const seen = new Set<string>();
  const conflicts: string[] = [];

  for (const p of timetable.placed) {
    const a = allocMap.get(p.allocId);
    if (!a) continue;

    const checks = [
      { label: `Teacher ${a.teacher}`, key: `t|${canonicalTeacherKey(a.teacher, a.tscNo)}` },
      { label: `Class ${a.className}`, key: `c|${a.className.trim().toLowerCase()}` },
      ...(a.room?.trim()
        ? [{ label: `Room ${a.room}`, key: `r|${a.room.trim().toLowerCase()}` }]
        : []),
    ];

    for (const item of checks) {
      const slotKey = `${item.key}|${p.day}|${p.slot}`;
      if (seen.has(slotKey)) {
        conflicts.push(`${item.label} double-booked on ${DAYS[p.day] ?? p.day} (${p.slot.toUpperCase()})`);
      } else {
        seen.add(slotKey);
      }
    }
  }

  return conflicts;
}