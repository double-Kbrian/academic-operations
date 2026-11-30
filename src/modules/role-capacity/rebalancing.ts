import { TSC_MAX, TSC_TARGET } from "./constants";
import { canonicalTeacherKey } from "../shared/teacherIdentity";
import type {
  RebalancingSimulationResult,
  RoleCapacityOverride,
  TeacherLoadSnapshot,
  TeacherRebalanceDiff,
  WorkloadInput,
} from "./types";

interface TeacherLoadState {
  snapshot: TeacherLoadSnapshot;
  subjectLessons: Map<string, number>;
}

function collectTeacherLoads(
  roster: WorkloadInput["roster"],
  roleCaps: Record<string, RoleCapacityOverride>,
): Map<string, TeacherLoadState> {
  const loads = new Map<string, TeacherLoadState>();
  for (const assignment of roster) {
    const key = canonicalTeacherKey(assignment.teacher, assignment.tscNo);
    let load = loads.get(key);
    if (!load) {
      load = {
        snapshot: {
          teacherId: key,
          teacherName: assignment.teacher.trim(),
          role: "REGULAR_TEACHER",
          rawLessons: 0,
          effectiveLoad: 0,
          targetLessons: roleCaps[key]?.targetLessons ?? TSC_TARGET,
          maxCap: roleCaps[key]?.maxLessons ?? TSC_MAX,
          assignedSubjects: [],
        },
        subjectLessons: new Map(),
      };
      loads.set(key, load);
    }
    load.snapshot.rawLessons += assignment.weeklyLessons;
    load.subjectLessons.set(
      assignment.subject,
      (load.subjectLessons.get(assignment.subject) ?? 0) + assignment.weeklyLessons,
    );
  }

  for (const [key, load] of loads) {
    load.snapshot.effectiveLoad = load.snapshot.rawLessons;
    load.snapshot.targetLessons = roleCaps[key]?.targetLessons ?? TSC_TARGET;
    load.snapshot.maxCap = roleCaps[key]?.maxLessons ?? TSC_MAX;
    load.snapshot.assignedSubjects = Array.from(load.subjectLessons.keys()).sort();
  }
  return loads;
}

export function buildRebalancingSimulation(
  triggerLabel: string,
  before: WorkloadInput,
  after: WorkloadInput,
  beforeRoleCaps: Record<string, RoleCapacityOverride>,
  afterRoleCaps: Record<string, RoleCapacityOverride>,
): RebalancingSimulationResult {
  const beforeLoads = collectTeacherLoads(before.roster, beforeRoleCaps);
  const afterLoads = collectTeacherLoads(after.roster, afterRoleCaps);
  const teacherIds = new Set([...beforeLoads.keys(), ...afterLoads.keys()]);
  const diffs: TeacherRebalanceDiff[] = [];

  for (const teacherId of teacherIds) {
    const beforeLoad = beforeLoads.get(teacherId);
    const afterLoad = afterLoads.get(teacherId);
    const teacherName =
      afterLoad?.snapshot.teacherName ?? beforeLoad?.snapshot.teacherName ?? teacherId;
    const beforeSnapshot = beforeLoad?.snapshot ?? {
      teacherId,
      teacherName,
      role: "REGULAR_TEACHER" as const,
      rawLessons: 0,
      effectiveLoad: 0,
      targetLessons: beforeRoleCaps[teacherId]?.targetLessons ?? TSC_TARGET,
      maxCap: beforeRoleCaps[teacherId]?.maxLessons ?? TSC_MAX,
      assignedSubjects: [],
    };
    const afterSnapshot = afterLoad?.snapshot ?? {
      teacherId,
      teacherName,
      role: "REGULAR_TEACHER" as const,
      rawLessons: 0,
      effectiveLoad: 0,
      targetLessons: afterRoleCaps[teacherId]?.targetLessons ?? TSC_TARGET,
      maxCap: afterRoleCaps[teacherId]?.maxLessons ?? TSC_MAX,
      assignedSubjects: [],
    };
    const subjectNames = new Set([
      ...(beforeLoad?.subjectLessons.keys() ?? []),
      ...(afterLoad?.subjectLessons.keys() ?? []),
    ]);
    const reassignedSubjects: TeacherRebalanceDiff["reassignedSubjects"] = [];

    for (const subjectName of subjectNames) {
      const lessonDelta =
        (afterLoad?.subjectLessons.get(subjectName) ?? 0) -
        (beforeLoad?.subjectLessons.get(subjectName) ?? 0);
      if (lessonDelta !== 0) {
        reassignedSubjects.push({
          subjectCode: subjectName,
          subjectName,
          lessons: Math.abs(lessonDelta),
          direction: lessonDelta > 0 ? "ADDED" : "REMOVED",
        });
      }
    }

    const rawLessonDelta = afterSnapshot.rawLessons - beforeSnapshot.rawLessons;
    const wasOverCap = beforeSnapshot.rawLessons > beforeSnapshot.maxCap;
    const isOverCapAfter = afterSnapshot.rawLessons > afterSnapshot.maxCap;
    if (
      rawLessonDelta === 0 &&
      beforeSnapshot.targetLessons === afterSnapshot.targetLessons &&
      beforeSnapshot.maxCap === afterSnapshot.maxCap &&
      reassignedSubjects.length === 0
    ) {
      continue;
    }

    diffs.push({
      teacherId,
      teacherName,
      role: "REGULAR_TEACHER",
      before: beforeSnapshot,
      after: afterSnapshot,
      rawLessonDelta,
      effectiveLoadDelta: afterSnapshot.effectiveLoad - beforeSnapshot.effectiveLoad,
      wasOverCap,
      isOverCapAfter,
      reassignedSubjects,
    });
  }

  const totalViolationsBefore = Array.from(beforeLoads.values()).filter(
    ({ snapshot }) => snapshot.rawLessons > snapshot.maxCap,
  ).length;
  const totalViolationsAfter = Array.from(afterLoads.values()).filter(
    ({ snapshot }) => snapshot.rawLessons > snapshot.maxCap,
  ).length;
  const totalLessonsShifted = diffs.reduce(
    (total, diff) =>
      total +
      diff.reassignedSubjects
        .filter((subject) => subject.direction === "REMOVED")
        .reduce((lessons, subject) => lessons + subject.lessons, 0),
    0,
  );

  return {
    triggerLabel,
    diffs,
    totalViolationsBefore,
    totalViolationsAfter,
    totalLessonsShifted,
    hasUnresolvedOverages: totalViolationsAfter > 0,
  };
}
