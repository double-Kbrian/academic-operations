import { TSC_MAX, TSC_TARGET } from "./constants";
import { canonicalTeacherKey } from "../shared/teacherIdentity";
import type {
  RoleCapacityOverride,
  LoadStatus,
  NewTeacherRebalancePlan,
  TeacherWorkloadMetric,
  WorkloadInput,
} from "./types";

export { canonicalTeacherKey } from "../shared/teacherIdentity";
export type { RoleCapacityOverride } from "./types";

export function computeWorkloadMetrics(
  input: WorkloadInput,
  roleOverrides: Record<string, RoleCapacityOverride> = {},
): TeacherWorkloadMetric[] {
  const rosterById = new Map(input.roster.map((entry) => [entry.id, entry]));
  const periodOrder = new Map(input.periods.map((period, index) => [period.id, index]));
  const stats = new Map<
    string,
    {
      key: string;
      teacher: string;
      tscNo?: string;
      department: string;
      plannedLessons: number;
      scheduledLessons: number;
      unplacedLessons: number;
      subjects: Set<string>;
      classes: Set<string>;
      daySlots: Map<number, number[]>;
    }
  >();

  const ensureEntry = (assignment: WorkloadInput["roster"][number]) => {
    const key = canonicalTeacherKey(assignment.teacher, assignment.tscNo);
    let entry = stats.get(key);
    if (!entry) {
      entry = {
        key,
        teacher: assignment.teacher.trim(),
        tscNo: assignment.tscNo?.trim() || undefined,
        department: assignment.department?.trim() || "General",
        plannedLessons: 0,
        scheduledLessons: 0,
        unplacedLessons: 0,
        subjects: new Set(),
        classes: new Set(),
        daySlots: new Map(),
      };
      stats.set(key, entry);
    }
    return entry;
  };

  for (const assignment of input.roster) {
    const entry = ensureEntry(assignment);
    entry.plannedLessons += assignment.weeklyLessons;
    entry.subjects.add(assignment.subject.trim());
    entry.classes.add(assignment.className.trim());
  }

  for (const unplaced of input.unplaced) {
    const assignment = rosterById.get(unplaced.allocationId);
    if (assignment) ensureEntry(assignment).unplacedLessons += unplaced.missing;
  }

  for (const placement of input.placements) {
    const assignment = rosterById.get(placement.allocationId);
    if (!assignment) continue;
    const entry = ensureEntry(assignment);
    entry.scheduledLessons += 1;
    const order = periodOrder.get(placement.slotId);
    if (order !== undefined) {
      const slots = entry.daySlots.get(placement.day) ?? [];
      slots.push(order);
      entry.daySlots.set(placement.day, slots);
    }
  }

  return Array.from(stats.values())
    .map((teacher) => {
      let peakDailyLessons = 0;
      let maxConsecutiveStreak = 0;

      for (const indices of teacher.daySlots.values()) {
        peakDailyLessons = Math.max(peakDailyLessons, indices.length);
        const sorted = [...indices].sort((a, b) => a - b);
        let streak = 0;
        let previous: number | null = null;
        for (const index of sorted) {
          streak = previous !== null && index === previous + 1 ? streak + 1 : 1;
          maxConsecutiveStreak = Math.max(maxConsecutiveStreak, streak);
          previous = index;
        }
      }

      const override = roleOverrides[teacher.key];
      const targetLessons = override?.targetLessons ?? TSC_TARGET;
      const maxLessons = override?.maxLessons ?? TSC_MAX;
      const status: LoadStatus =
        teacher.plannedLessons > maxLessons
          ? "over"
          : teacher.plannedLessons < targetLessons
            ? "under"
            : "optimal";

      return {
        key: teacher.key,
        teacher: teacher.teacher,
        tscNo: teacher.tscNo,
        department: teacher.department,
        plannedLessons: teacher.plannedLessons,
        scheduledLessons: teacher.scheduledLessons,
        unplacedLessons: teacher.unplacedLessons,
        targetLessons,
        maxLessons,
        peakDailyLessons,
        maxConsecutiveStreak,
        distinctSubjects: teacher.subjects.size,
        distinctClasses: teacher.classes.size,
        status,
      };
    })
    .sort(
      (a, b) =>
        b.plannedLessons - a.plannedLessons || a.teacher.localeCompare(b.teacher),
    );
}

export function simulateNewTeacherRebalance(
  roster: WorkloadInput["roster"],
  incoming: { name: string; tscNo?: string; department?: string; subjects: string[] },
  targetCap = TSC_TARGET,
  maxCap = TSC_MAX,
): NewTeacherRebalancePlan {
  const targetSubjects = new Set(
    incoming.subjects.map((subject) => subject.trim().toLowerCase()).filter(Boolean),
  );
  const incomingKey = canonicalTeacherKey(incoming.name, incoming.tscNo);
  const loadByKey = new Map<string, number>();
  for (const assignment of roster) {
    const key = canonicalTeacherKey(assignment.teacher, assignment.tscNo);
    loadByKey.set(key, (loadByKey.get(key) ?? 0) + assignment.weeklyLessons);
  }

  let incomingLoad = loadByKey.get(incomingKey) ?? 0;
  const candidates = roster
    .filter(
      (assignment) =>
        targetSubjects.has(assignment.subject.trim().toLowerCase()) &&
        canonicalTeacherKey(assignment.teacher, assignment.tscNo) !== incomingKey,
    )
    .sort(
      (a, b) =>
        (loadByKey.get(canonicalTeacherKey(b.teacher, b.tscNo)) ?? 0) -
        (loadByKey.get(canonicalTeacherKey(a.teacher, a.tscNo)) ?? 0),
    );
  const transfers: WorkloadInput["roster"][number][] = [];

  for (const candidate of candidates) {
    const donorKey = canonicalTeacherKey(candidate.teacher, candidate.tscNo);
    const donorLoad = loadByKey.get(donorKey) ?? 0;
    const donorCanGive =
      donorLoad > maxCap || donorLoad - candidate.weeklyLessons >= targetCap;
    const incomingCanTake = incomingLoad + candidate.weeklyLessons <= targetCap;
    if (!donorCanGive || !incomingCanTake) continue;
    transfers.push(candidate);
    loadByKey.set(donorKey, donorLoad - candidate.weeklyLessons);
    incomingLoad += candidate.weeklyLessons;
  }

  return {
    transfers: transfers.map((assignment) => ({
      allocationId: assignment.id,
      fromTeacher: assignment.teacher,
      fromTscNo: assignment.tscNo,
      toTeacher: incoming.name.trim(),
      toTscNo: incoming.tscNo?.trim() || assignment.tscNo,
      toDepartment: incoming.department?.trim() || assignment.department,
      subject: assignment.subject,
      className: assignment.className,
      weeklyLessons: assignment.weeklyLessons,
    })),
  };
}
