import { describe, expect, it } from "vitest";
import { buildInitialAssessmentStore } from "../../modules/assessment/mock-data";
import {
  appendAssessmentEvidence,
  replaceAssessmentMarks,
  reviewAssessmentSubmission,
  setAssessmentSubmissionStatus,
} from "./assessment-workflows";

describe("assessment workflows", () => {
  it("replaces only the selected assessment's marks", () => {
    const store = buildInitialAssessmentStore();
    const otherMarks = store.marks.filter(
      (mark) => mark.assessmentId !== store.assessments[0].id,
    );
    const nextMarks = store.marks.filter(
      (mark) => mark.assessmentId === store.assessments[0].id,
    );

    const updated = replaceAssessmentMarks(
      store,
      store.assessments[0].id,
      nextMarks.slice(0, 1),
    );

    expect(updated.marks).toHaveLength(otherMarks.length + 1);
    expect(
      updated.marks.filter((mark) => mark.assessmentId === store.assessments[0].id),
    ).toEqual(nextMarks.slice(0, 1));
  });

  it("updates submission and review metadata without changing other assessments", () => {
    const store = buildInitialAssessmentStore();
    const assessmentId = store.assessments[0].id;

    const submitted = setAssessmentSubmissionStatus(
      store,
      assessmentId,
      "submitted",
      "2026-03-01T10:00:00.000Z",
    );
    const approved = reviewAssessmentSubmission(submitted, assessmentId, {
      status: "approved",
      reviewedBy: "Demo Examiner",
      reviewedAt: "2026-03-02T10:00:00.000Z",
    });

    expect(approved.assessments[0]).toMatchObject({
      submissionStatus: "approved",
      submittedAt: "2026-03-01T10:00:00.000Z",
      reviewedBy: "Demo Examiner",
      reviewedAt: "2026-03-02T10:00:00.000Z",
    });
    expect(approved.assessments.slice(1)).toEqual(store.assessments.slice(1));
    expect(store.assessments[0].submissionStatus).not.toBe("approved");
  });

  it("preserves return reasons for returned work and appends evidence immutably", () => {
    const store = buildInitialAssessmentStore();
    const assessmentId = store.assessments[0].id;
    const returned = reviewAssessmentSubmission(store, assessmentId, {
      status: "returned",
      reviewedBy: "Demo Examiner",
      reviewedAt: "2026-03-02T10:00:00.000Z",
      returnReason: "Please review the entered scores.",
    });
    const record = {
      id: "ev-test",
      learnerId: "lrn-001",
      subject: "Mathematics",
      sloId: "slo-test",
      activityId: "act-test",
      assessmentId,
      attainment: "meeting" as const,
      rubricDescriptor: "Meets the expected outcome.",
      teacherObservation: "Test observation.",
      recordedAt: "2026-03-02T10:00:00.000Z",
      recordedBy: "Demo Teacher",
    };
    const updated = appendAssessmentEvidence(returned, record);

    expect(updated.assessments[0].returnReason).toBe(
      "Please review the entered scores.",
    );
    expect(updated.evidenceRecords).toEqual([...returned.evidenceRecords, record]);
    expect(store.evidenceRecords).not.toContain(record);
  });
});
