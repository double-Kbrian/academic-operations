import type { Allocation, BellSlot, TimetableResult } from "../modules/timetable";
import {
  computeWorkloadMetrics as computeMetrics,
  simulateNewTeacherRebalance,
} from "../modules/role-capacity";
import type {
  RoleCapacityOverride,
  TeacherRosterEntry,
} from "../modules/role-capacity";

export { canonicalTeacherKey } from "../modules/shared/teacherIdentity";
export type { RoleCapacityOverride } from "../modules/role-capacity";

function toRosterEntry(allocation: Allocation): TeacherRosterEntry {
  return {
    id: allocation.id,
    teacher: allocation.teacher,
    tscNo: allocation.tscNo,
    department: allocation.department,
    subject: allocation.subject,
    className: allocation.className,
    weeklyLessons: allocation.perWeek,
  };
}

export function computeWorkloadMetrics(
  allocations: Allocation[],
  timetable: TimetableResult | null,
  bell: BellSlot[],
  roleOverrides: Record<string, RoleCapacityOverride> = {},
) {
  return computeMetrics(
    {
      roster: allocations.map(toRosterEntry),
      placements:
        timetable?.placed.map((placement) => ({
          allocationId: placement.allocId,
          day: placement.day,
          slotId: placement.slot,
        })) ?? [],
      unplaced:
        timetable?.unplaced.map((item) => ({
          allocationId: item.allocId,
          missing: item.missing,
        })) ?? [],
      periods: bell.map((slot) => ({ id: slot.id })),
    },
    roleOverrides,
  );
}

export function rebalanceForNewTeacher(
  allocations: Allocation[],
  incoming: { name: string; tscNo?: string; department?: string; subjects: string[] },
  targetCap?: number,
  maxCap?: number,
) {
  const { transfers } = simulateNewTeacherRebalance(
    allocations.map(toRosterEntry),
    incoming,
    targetCap,
    maxCap,
  );
  const transferById = new Map(transfers.map((transfer) => [transfer.allocationId, transfer]));
  return {
    allocations: allocations.map((allocation) => {
      const transfer = transferById.get(allocation.id);
      return transfer
        ? {
            ...allocation,
            teacher: transfer.toTeacher,
            tscNo: transfer.toTscNo,
            department: transfer.toDepartment,
          }
        : allocation;
    }),
    transferredCount: transfers.length,
  };
}
