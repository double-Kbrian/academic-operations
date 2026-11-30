export type CbePathway =
  | 'CORE'
  | 'STEM'
  | 'SOCIAL_SCIENCES'
  | 'ARTS_SPORTS_SCIENCE';

export type CbeTrack =
  | 'COMPULSORY'
  | 'PURE_SCIENCES'
  | 'APPLIED_SCIENCES'
  | 'TECHNICAL_STUDIES'
  | 'HUMANITIES_BUSINESS'
  | 'LANGUAGES_LITERATURE'
  | 'PERFORMING_ARTS'
  | 'VISUAL_ARTS'
  | 'SPORTS_SCIENCE';

export type FacilityRequirement =
  | 'STANDARD_CLASSROOM'
  | 'SCIENCE_LAB'
  | 'COMPUTER_LAB'
  | 'WORKSHOP'
  | 'HOME_SCIENCE_LAB'
  | 'SPORTS_FIELD_GYM'
  | 'ARTS_STUDIO'
  | 'SCHOOL_FARM';

export type TscAdministrativeRole =
  | 'PRINCIPAL'
  | 'DEPUTY_PRINCIPAL'
  | 'SENIOR_MASTER_HOD'
  | 'CLASS_TEACHER'
  | 'REGULAR_TEACHER';

export interface SubjectConstraintMetadata {
  /** Number of 40-minute double lessons required per week (e.g., 1 double = 2 periods) */
  requiredDoubleLessons: number;
  /** Specialized facility needed; triggers room-clash prevention in the constraint studio */
  facility: FacilityRequirement;
  /** Blocks scheduling two practical streams in the same facility simultaneously */
  exclusiveFacilityLock: boolean;
  /** Extra non-contact prep weight factored into practical/lab subjects (0.0 to 0.5) */
  prepLoadMultiplier: number;
  /** Preferred time-of-day window for cognitive or outdoor demands */
  preferredWindow?: 'MORNING_ONLY' | 'AFTERNOON_PREFERRED' | 'ANY';
}

export interface CbeSubjectDefinition {
  code: string;
  name: string;
  pathway: CbePathway;
  track: CbeTrack;
  /** Standard weekly 40-minute lessons per stream */
  weeklyLessons: number;
  isCompulsory: boolean;
  constraints: SubjectConstraintMetadata;
}

export interface RoleCapOverride {
  role: TscAdministrativeRole;
  /** Maximum weekly 40-minute lessons allowed under TSC/school policy */
  maxWeeklyLessons: number;
  /** Minimum lessons expected before flagging under-utilization */
  minWeeklyLessons: number;
}

export interface CbeSubjectPreset {
  id: string;
  label: string;
  schoolProfile: string;
  description: string;
  supportedPathways: CbePathway[];
  roleCaps: RoleCapOverride[];
  subjects: CbeSubjectDefinition[];
}
