import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  calculateComparisonDeltas,
  calculateSubjectChange,
  getSubjectStreamBreakdown,
  StreamExamAnalysisDashboard,
} from "./StreamExamAnalysisDashboard";
import {
  CHANGE_EXAM_OPTIONS,
  COMPARISON_EXAM_OPTIONS,
  GRADE_10_GRADE_BREAKDOWN,
  STREAM_EXAM_PROFILES,
} from "../data/grade10ExamData";

describe("StreamExamAnalysisDashboard exam context", () => {
  it("renders matching grade and stream data with the selected exam context", () => {
    const markup = renderToStaticMarkup(
      <StreamExamAnalysisDashboard
        examName="END YEAR SBA"
        className="Grade 10"
        term="Term 3"
        academicYear="2026"
      />,
    );

    expect(markup).toContain("END YEAR SBA");
    expect(markup).toContain("Grade 10");
    expect(markup).toContain("Term 3");
    expect(markup).toContain("2026");
    expect(markup).toContain("Grade 10 Victors");
  });

  it("does not display Grade 10 data for a class without a matching breakdown", () => {
    const markup = renderToStaticMarkup(
      <StreamExamAnalysisDashboard
        examName="PRE-KCSE"
        className="Form 3"
        term="Term 3"
        academicYear="2026"
      />,
    );

    expect(markup).toContain("PRE-KCSE — Form 3");
    expect(markup).toContain("No stream analysis data is available for Form 3");
    expect(markup).not.toContain("Grade 10 Winners");
  });

  it("calculates stream deltas for selected exams and reports missing history", () => {
    const profile = STREAM_EXAM_PROFILES["Grade 10 Winners"];

    expect(calculateComparisonDeltas(profile, COMPARISON_EXAM_OPTIONS[0])).toEqual({
      mmDev: 2.4,
      mpDev: 0.35,
    });
    expect(calculateComparisonDeltas(profile, COMPARISON_EXAM_OPTIONS[1])).toEqual({
      mmDev: 0.9,
      mpDev: 0.12,
    });
    expect(calculateComparisonDeltas(profile, COMPARISON_EXAM_OPTIONS[2])).toBeNull();
  });

  it("returns subject changes only when the selected exam has subject history", () => {
    expect(calculateSubjectChange(5.4, CHANGE_EXAM_OPTIONS[0])).toBe(0);
    expect(calculateSubjectChange(5.4, CHANGE_EXAM_OPTIONS[1])).toBeNull();
    expect(calculateSubjectChange(5.4, CHANGE_EXAM_OPTIONS[2])).toBeNull();
  });

  it("filters the grade breakdown to the selected subject across streams", () => {
    const rows = getSubjectStreamBreakdown(
      GRADE_10_GRADE_BREAKDOWN,
      "Chemistry"
    );

    expect(rows).toHaveLength(GRADE_10_GRADE_BREAKDOWN.length);
    expect(rows.every((row) => row.subject.name === "Chemistry")).toBe(true);
    expect(rows.some((row) => row.streamName === "Grade 10 Winners")).toBe(true);
  });
});
