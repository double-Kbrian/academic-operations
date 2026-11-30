// src/modules/portfolio/types.ts
export type PortfolioRoleView =
  | "learner"
  | "teacher"
  | "parent"
  | "exam_officer";

export type AchievementCode =
  | "EE1"
  | "EE2"
  | "ME1"
  | "ME2"
  | "AE1"
  | "AE2"
  | "BE1"
  | "BE2"
  | "X"
  | "Y"
  | "INC";

export type EvidenceVerificationState =
  | "draft"
  | "submitted"
  | "under_review"
  | "verified"
  | "returned";

export type CompetencyLevel =
  | "Exceeding"
  | "Meeting"
  | "Approaching"
  | "Emerging";

export interface ProgressionStage {
  stage: "Pre-Primary" | "Primary" | "Junior School" | "Senior School";
  years: string;
  institutionLabel: string;
  status: "completed" | "current" | "upcoming";
}

export interface SubjectTermRecord {
  subject: string;
  pathwayTag: string;
  term1Score: number | null;
  term1Code: AchievementCode;
  term2Score: number | null;
  term2Code: AchievementCode;
  term3Score: number | null;
  term3Code: AchievementCode;
  participationNote: string;
  teacherRemark: string;
}

export interface CoreCompetencyItem {
  id: string;
  name: string;
  description: string;
  attainment: CompetencyLevel;
  evidenceCount: number;
  latestEvidenceTitle: string;
  teacherFeedback: string;
  termTrend: Array<{ term: string; levelScore: number }>;
}

export interface CenturySkillItem {
  skill: string;
  demonstrationSummary: string;
  linkedProjectTitle: string;
  verificationState: EvidenceVerificationState;
  progressPercent: number;
}

export type PortfolioEvidenceType =
  | "Image"
  | "Audio"
  | "Video"
  | "Document"
  | "Report"
  | "Practical Record"
  | "Observation";

export interface PortfolioEvidenceItem {
  id?: string;
  type: PortfolioEvidenceType;
  label: string;
  detail: string;
  fileName?: string;
  mimeType?: string;
  fileUrl?: string;
  sizeBytes?: number;
  /** Original browser File, retained in memory to recreate previews after navigation. */
  file?: File;
}

export interface PortfolioProjectItem {
  id: string;
  title: string;
  subject: string;
  dateCompleted: string;
  summary: string;
  skillsDemonstrated: string[];
  competenciesLinked: string[];
  verifierName: string;
  verificationState: EvidenceVerificationState;
  evidenceItems: PortfolioEvidenceItem[];
}

export interface FeedbackEntry {
  id: string;
  teacherName: string;
  scopeType: "Subject" | "General Development";
  subjectOrArea: string;
  date: string;
  relatedReference: string;
  comment: string;
  nextSteps: string;
}

export interface GrowthMilestone {
  id: string;
  date: string;
  category: "Academic" | "Competency" | "Project" | "Feedback";
  title: string;
  detail: string;
}

export interface CareerClusterSuggestion {
  cluster: string;
  rationale: string;
  connectedSubjects: string[];
  connectedCompetencies: string[];
  connectedProjects: string[];
}

export interface RecognizedAchievement {
  id: string;
  title: string;
  category: "Academic Award" | "Verified Project" | "Competency Milestone" | "School Recognition";
  dateAwarded: string;
  issuedBy: string;
  verified: boolean;
  summary: string;
}

export interface LearnerPortfolioData {
  isDemoData: boolean;
  schoolName: string;
  schoolMotto: string;
  learner: {
    id: string;
    fullName: string;
    admissionNo: string;
    grade: string;
    className: string;
    stream: string;
    academicYear: string;
    pathway: string;
    portfolioCompletionPct: number;
    portfolioStatus: "Active & Verified" | "In Progress";
  };
  progressionTimeline: ProgressionStage[];
  subjects: SubjectTermRecord[];
  competencies: CoreCompetencyItem[];
  centurySkills: CenturySkillItem[];
  projects: PortfolioProjectItem[];
  feedback: FeedbackEntry[];
  growthTimeline: GrowthMilestone[];
  careerClusters: CareerClusterSuggestion[];
  achievements: RecognizedAchievement[];
}