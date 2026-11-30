import type {
  AssessmentStoreState,
  ExaminerAnalyticsData,
} from "../../modules/assessment/types";

export const MINIMUM_AGGREGATE_GROUP_SIZE = 5;

export type AssessmentReportAudience =
  | "examiner_board"
  | "subject_leads"
  | "parents_community";

export interface ExaminerEvaluationRow {
  subject: string;
  cohort: string;
  admissionNo: string;
  learnerName: string;
  weightedScore: number | null;
  reportingCode: string;
  isComplete: boolean;
  specialCode: string | null;
  needsIntervention: boolean;
}

export interface ExaminerSubjectAggregate {
  subject: string;
  meanScore: number | null;
  completionRate: number;
  interventions: number;
  learnerCount: number;
  records: number;
}

type CsvCell = string | number | boolean | null;

export function selectExaminerAnalyticsData(
  store: AssessmentStoreState,
): ExaminerAnalyticsData {
  return {
    schoolName: store.schoolName,
    activeAcademicYear: store.activeAcademicYear,
    activeTerm: store.activeTerm,
    activeGradingVersionId: store.activeGradingVersionId,
    gradingVersions: store.gradingVersions,
    learners: store.learners.map(
      ({ id, admissionNo, fullName, className, stream }) => ({
        id,
        admissionNo,
        fullName,
        className,
        stream,
      }),
    ),
    assessments: store.assessments,
    marks: store.marks,
    evidenceRecords: store.evidenceRecords.map(
      ({ learnerId, subject, attainment }) => ({
        learnerId,
        subject,
        attainment,
      }),
    ),
  };
}

function escapeCsvCell(value: CsvCell): string {
  const text = String(value ?? "");
  const safeText =
    typeof value === "string" && /^[\u0000-\u0020]*[=+\-@]/.test(text)
      ? `'${text}`
      : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function buildExaminerReportCsv(
  audience: AssessmentReportAudience,
  evaluations: ExaminerEvaluationRow[],
  subjectAggregates: ExaminerSubjectAggregate[],
): string {
  if (audience !== "examiner_board") {
    const rows: CsvCell[][] = [
      [
        "Subject",
        "Learners",
        "Assessment Records",
        "Mean Score",
        "Completion Rate",
        "Support Flags",
      ],
      ...subjectAggregates
        .filter(
          (aggregate) =>
            aggregate.learnerCount >= MINIMUM_AGGREGATE_GROUP_SIZE,
        )
        .map((aggregate) => [
          aggregate.subject,
          aggregate.learnerCount,
          aggregate.records,
          aggregate.meanScore,
          `${aggregate.completionRate}%`,
          aggregate.interventions,
        ]),
    ];
    return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  }

  const rows: CsvCell[][] = [
    [
      "Subject",
      "Cohort",
      "Admission No",
      "Learner",
      "Weighted Score",
      "Reporting Code",
      "Status",
      "Support Flag",
    ],
    ...evaluations.map((evaluation) => [
      evaluation.subject,
      evaluation.cohort,
      evaluation.admissionNo,
      evaluation.learnerName,
      evaluation.weightedScore ?? "N/A",
      evaluation.reportingCode,
      evaluation.specialCode
        ? `Status:${evaluation.specialCode}`
        : evaluation.isComplete
          ? "Complete"
          : "Incomplete",
      evaluation.needsIntervention ? "Yes" : "No",
    ]),
  ];
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}
