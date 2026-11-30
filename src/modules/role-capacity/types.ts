export interface RoleCapacityOverride {
  targetLessons: number;
  maxLessons: number;
}

export type TscAdministrativeRole =
  | "PRINCIPAL"
  | "DEPUTY_PRINCIPAL"
  | "SENIOR_MASTER_HOD"
  | "CLASS_TEACHER"
  | "REGULAR_TEACHER";

export type LoadStatus = "under" | "optimal" | "over";

export interface TeacherWorkloadMetric {
  key: string;
  teacher: string;
  tscNo?: string;
  department: string;
  plannedLessons: number;
  scheduledLessons: number;
  unplacedLessons: number;
  targetLessons: number;
  maxLessons: number;
  peakDailyLessons: number;
  maxConsecutiveStreak: number;
  distinctSubjects: number;
  distinctClasses: number;
  status: LoadStatus;
}

export interface TeacherRosterEntry {
  id: string;
  teacher: string;
  tscNo?: string;
  department?: string;
  subject: string;
  className: string;
  weeklyLessons: number;
}

export interface WorkloadPlacement {
  allocationId: string;
  day: number;
  slotId: string;
}

export interface WorkloadUnplacedLesson {
  allocationId: string;
  missing: number;
}

export interface WorkloadPeriod {
  id: string;
}

export interface WorkloadInput {
  roster: TeacherRosterEntry[];
  placements: WorkloadPlacement[];
  unplaced: WorkloadUnplacedLesson[];
  periods: WorkloadPeriod[];
}

export interface ProposedRosterTransfer {
  allocationId: string;
  fromTeacher: string;
  fromTscNo?: string;
  toTeacher: string;
  toTscNo?: string;
  toDepartment?: string;
  subject: string;
  className: string;
  weeklyLessons: number;
}

export interface NewTeacherRebalancePlan {
  transfers: ProposedRosterTransfer[];
}

export interface TeacherLoadSnapshot {
  teacherId: string;
  teacherName: string;
  role: TscAdministrativeRole;
  rawLessons: number;
  effectiveLoad: number;
  targetLessons: number;
  maxCap: number;
  assignedSubjects: string[];
}

export interface TeacherRebalanceDiff {
  teacherId: string;
  teacherName: string;
  role: TscAdministrativeRole;
  before: TeacherLoadSnapshot;
  after: TeacherLoadSnapshot;
  rawLessonDelta: number;
  effectiveLoadDelta: number;
  wasOverCap: boolean;
  isOverCapAfter: boolean;
  reassignedSubjects: {
    subjectCode: string;
    subjectName: string;
    lessons: number;
    direction: "ADDED" | "REMOVED";
  }[];
}

export interface RebalancingSimulationResult {
  triggerLabel: string;
  diffs: TeacherRebalanceDiff[];
  totalViolationsBefore: number;
  totalViolationsAfter: number;
  totalLessonsShifted: number;
  hasUnresolvedOverages: boolean;
}
