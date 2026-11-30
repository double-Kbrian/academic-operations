export type AssessmentUserRole =
  | "subject_teacher"
  | "exam_officer"
  | "school_admin";

export type AchievementLevelCode =
  | "EE1"
  | "EE2"
  | "ME1"
  | "ME2"
  | "AE1"
  | "AE2"
  | "BE1"
  | "BE2";

export type SpecialStatusCode = "X" | "Y";

export type ReportingCode = AchievementLevelCode | SpecialStatusCode | "INC";

export type MarkEntryStatus =
  | "valid"
  | "not_assessed"
  | "pending"
  | "absent"
  | "exempted"
  | "special_status";

export type AssessmentApproach =
  | "written"
  | "practical"
  | "project"
  | "portfolio"
  | "oral"
  | "continuous_activity";

export type SubmissionStatus =
  | "draft"
  | "submitted"
  | "approved"
  | "returned";

export type CompetencyAttainmentLevel =
  | "exceeding"
  | "meeting"
  | "approaching"
  | "below"
  | "not_evidenced";

export interface LearnerRecord {
  id: string;
  admissionNo: string;
  fullName: string;
  gender: "F" | "M";
  grade: string;
  className: string;
  stream: string;
  portfolioId: string;
  guardianContact?: string;
}

export interface TeacherAssessmentAssignment {
  id: string;
  teacherId: string;
  teacherName: string;
  tscNo?: string;
  department: string;
  grade: string;
  className: string;
  stream: string;
  subject: string;
  sourceAllocationId?: string;
}

export interface AssessmentPeriod {
  id: string;
  academicYear: string;
  term: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface AssessmentActivity {
  id: string;
  name: string;
  approach: AssessmentApproach;
  maxScore: number;
  weight: number;
  criteria: string;
  sloIds: string[];
}

export interface AssessmentDefinition {
  id: string;
  title: string;
  academicYear: string;
  term: string;
  periodId: string;
  grade: string;
  className: string;
  stream: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  activities: AssessmentActivity[];
  dueDate: string;
  submissionStatus: SubmissionStatus;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  returnReason?: string;
}

export interface MarkEntry {
  id: string;
  assessmentId: string;
  activityId: string;
  learnerId: string;
  rawScore: number | null;
  status: MarkEntryStatus;
  specialCode?: SpecialStatusCode;
  teacherRemark?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface AchievementBand {
  code: AchievementLevelCode;
  minScore: number;
  maxScore: number;
  description: string;
  reportingOrder: number;
}

export interface SpecialCodeDefinition {
  code: SpecialStatusCode;
  label: string;
  meaning: string;
  excludeFromMean: boolean;
}

export interface GradingScaleVersion {
  id: string;
  name: string;
  academicYear: string;
  term: string;
  isIllustrativeDefault: boolean;
  publishedAt: string;
  publishedBy: string;
  bands: AchievementBand[];
  specialCodes: SpecialCodeDefinition[];
}

export interface CompetencyHierarchyNode {
  subject: string;
  strandId: string;
  strandName: string;
  subStrandId: string;
  subStrandName: string;
  sloId: string;
  sloCode: string;
  sloDescription: string;
}

export interface LearnerEvidenceRecord {
  id: string;
  learnerId: string;
  subject: string;
  sloId: string;
  activityId: string;
  assessmentId: string;
  attainment: CompetencyAttainmentLevel;
  rubricDescriptor: string;
  teacherObservation: string;
  portfolioArtifactRef?: string;
  recordedAt: string;
  recordedBy: string;
}

export interface AssessmentStoreState {
  schoolName: string;
  activeAcademicYear: string;
  activeTerm: string;
  periods: AssessmentPeriod[];
  learners: LearnerRecord[];
  assignments: TeacherAssessmentAssignment[];
  assessments: AssessmentDefinition[];
  marks: MarkEntry[];
  gradingVersions: GradingScaleVersion[];
  activeGradingVersionId: string;
  competencyNodes: CompetencyHierarchyNode[];
  evidenceRecords: LearnerEvidenceRecord[];
}

export interface ExaminerAnalyticsData {
  schoolName: string;
  activeAcademicYear: string;
  activeTerm: string;
  activeGradingVersionId: string;
  gradingVersions: GradingScaleVersion[];
  learners: Array<
    Pick<LearnerRecord, "id" | "admissionNo" | "fullName" | "className" | "stream">
  >;
  assessments: AssessmentDefinition[];
  marks: MarkEntry[];
  evidenceRecords: Array<
    Pick<LearnerEvidenceRecord, "learnerId" | "subject" | "attainment">
  >;
}