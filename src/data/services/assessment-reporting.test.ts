import { describe, expect, it } from "vitest";
import { buildInitialAssessmentStore } from "../../modules/assessment/mock-data";
import {
  buildExaminerReportCsv,
  selectExaminerAnalyticsData,
} from "./assessment-reporting";

const evaluations = [
  {
    subject: "Science, Technology",
    cohort: "Grade 10 East",
    admissionNo: "GSS/001",
    learnerName: '=HYPERLINK("https://example.invalid","Learner")',
    weightedScore: 82,
    reportingCode: "EE2",
    isComplete: true,
    specialCode: null,
    needsIntervention: false,
  },
];

describe("assessment report exports", () => {
  it("projects only the learner and evidence fields required by analytics", () => {
    const data = selectExaminerAnalyticsData(buildInitialAssessmentStore());

    expect(data.learners[0]).not.toHaveProperty("guardianContact");
    expect(data.learners[0]).not.toHaveProperty("portfolioId");
    expect(data.evidenceRecords[0]).not.toHaveProperty("teacherObservation");
    expect(data).not.toHaveProperty("assignments");
  });

  it("keeps identifiable rows in the examiner report and neutralizes spreadsheet formulas", () => {
    const csv = buildExaminerReportCsv("examiner_board", evaluations, []);

    expect(csv).toContain('"Admission No"');
    expect(csv).toContain('"GSS/001"');
    expect(csv).toContain(`"'=HYPERLINK(""https://example.invalid"",""Learner"")"`);
    expect(csv).toContain('"Science, Technology"');
  });

  it("exports only sufficiently sized aggregates for non-examiner audiences", () => {
    const csv = buildExaminerReportCsv(
      "parents_community",
      evaluations,
      [
        {
          subject: "Small cohort",
          meanScore: 80,
          completionRate: 100,
          interventions: 1,
          learnerCount: 4,
          records: 4,
        },
        {
          subject: "Whole school",
          meanScore: 75,
          completionRate: 92,
          interventions: 3,
          learnerCount: 6,
          records: 12,
        },
        {
          subject: "Repeated records from one learner",
          meanScore: 90,
          completionRate: 100,
          interventions: 0,
          learnerCount: 1,
          records: 12,
        },
      ],
    );

    expect(csv).toContain('"Whole school"');
    expect(csv).not.toContain("GSS/001");
    expect(csv).not.toContain(evaluations[0].learnerName);
    expect(csv).not.toContain("Small cohort");
    expect(csv).not.toContain("Repeated records from one learner");
  });

  it("does not export learner-identifiable rows for subject-lead reports", () => {
    const csv = buildExaminerReportCsv("subject_leads", evaluations, []);

    expect(csv).toContain('"Subject"');
    expect(csv).not.toContain("GSS/001");
    expect(csv).not.toContain("HYPERLINK");
  });
});
