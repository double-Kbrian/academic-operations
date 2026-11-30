export type SlotKind = "lesson" | "break";

export interface BellSlot {
  id: string;
  label: string;
  start: string;
  end: string;
  kind: SlotKind;
}

export interface Allocation {
  id: string;
  teacher: string;
  tscNo?: string;
  department?: string;
  subject: string;
  className: string;
  perWeek: number;
  doubles: number;
  room?: string;
  periods?: string[];
  unavailable?: string[]; // "day|slot" or "day|*"
  prefer?: "morning" | "afternoon";
}

export interface Rules {
  noBackToBackSciences: boolean;
  peAfternoonOnly: boolean;
  maxPerDay: number;
}

export interface SubjectSchedulingConstraint {
  requiresLabOrRoom: boolean;
  preferAfternoon: boolean;
  maxPerDay: number;
  allowDoubles: boolean;
  requiredDoubleLessons?: number;
  facility?: string;
  exclusiveFacilityLock?: boolean;
}

export type SubjectSchedulingConstraints = Record<string, SubjectSchedulingConstraint>;

export interface TeacherException {
  id: string;
  teacher: string;
  days: number[]; // 0..4 (Mon..Fri)
  slots: string[]; // empty => whole day
  reason: string;
  active: boolean;
}

export interface PlacedLesson {
  allocId: string;
  day: number;
  slot: string;
  double?: boolean;
}

export interface UnplacedLesson {
  allocId: string;
  missing: number;
}

export interface TimetableResult {
  placed: PlacedLesson[];
  unplaced: UnplacedLesson[];
  generatedAt?: string;
}

export interface LegacyLesson {
  id: string;
  day: number;
  period: number;
  className: string;
  subject: string;
  teacher: string;
}

export interface PlannerState {
  version: 2;
  schoolName: string;
  allocs: Allocation[];
  bell: BellSlot[];
  rules: Rules;
  exceptions: TeacherException[];
  timetable: TimetableResult | null;
  needsRegeneration: boolean;
  updatedAt: string;
}