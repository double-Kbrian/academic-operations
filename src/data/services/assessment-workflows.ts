import type {
  AssessmentStoreState,
  LearnerEvidenceRecord,
  MarkEntry,
  SubmissionStatus,
} from "../../modules/assessment/types";

export function replaceAssessmentMarks(
  store: AssessmentStoreState,
  assessmentId: string,
  nextMarks: MarkEntry[],
): AssessmentStoreState {
  return {
    ...store,
    marks: [
      ...store.marks.filter((mark) => mark.assessmentId !== assessmentId),
      ...nextMarks,
    ],
  };
}

export function setAssessmentSubmissionStatus(
  store: AssessmentStoreState,
  assessmentId: string,
  status: SubmissionStatus,
  submittedAt = new Date().toISOString(),
): AssessmentStoreState {
  return {
    ...store,
    assessments: store.assessments.map((assessment) =>
      assessment.id === assessmentId
        ? {
            ...assessment,
            submissionStatus: status,
            ...(status === "submitted" ? { submittedAt } : {}),
          }
        : assessment,
    ),
  };
}

export function reviewAssessmentSubmission(
  store: AssessmentStoreState,
  assessmentId: string,
  review:
    | { status: "approved"; reviewedBy: string; reviewedAt: string }
    | {
        status: "returned";
        reviewedBy: string;
        reviewedAt: string;
        returnReason: string;
      },
): AssessmentStoreState {
  return {
    ...store,
    assessments: store.assessments.map((assessment) =>
      assessment.id === assessmentId
        ? {
            ...assessment,
            submissionStatus: review.status,
            reviewedBy: review.reviewedBy,
            reviewedAt: review.reviewedAt,
            ...(review.status === "approved"
              ? { returnReason: undefined }
              : { returnReason: review.returnReason }),
          }
        : assessment,
    ),
  };
}

export function appendAssessmentEvidence(
  store: AssessmentStoreState,
  record: LearnerEvidenceRecord,
): AssessmentStoreState {
  return {
    ...store,
    evidenceRecords: [...store.evidenceRecords, record],
  };
}
