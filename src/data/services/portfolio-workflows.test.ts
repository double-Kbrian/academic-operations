import { describe, expect, it } from "vitest";
import { DEMO_LEARNER_PORTFOLIO } from "../../modules/portfolio/mock-data";
import {
  appendPortfolioEvidence,
  updatePortfolioProjectVerificationState,
} from "./portfolio-workflows";

describe("portfolio workflows", () => {
  it("updates a project state without mutating the original portfolio", () => {
    const projectId = DEMO_LEARNER_PORTFOLIO.projects[0].id;
    const originalState =
      DEMO_LEARNER_PORTFOLIO.projects[0].verificationState;
    const updated = updatePortfolioProjectVerificationState(
      DEMO_LEARNER_PORTFOLIO,
      projectId,
      "returned",
    );

    expect(updated.projects[0].verificationState).toBe("returned");
    expect(DEMO_LEARNER_PORTFOLIO.projects[0].verificationState).toBe(
      originalState,
    );
    expect(updated.projects.slice(1)).toEqual(
      DEMO_LEARNER_PORTFOLIO.projects.slice(1),
    );
  });

  it("appends evidence and marks the project submitted", () => {
    const projectId = DEMO_LEARNER_PORTFOLIO.projects[0].id;
    const item = {
      id: "evidence-test",
      type: "Document" as const,
      label: "Evidence",
      detail: "Test file",
    };
    const updated = appendPortfolioEvidence(
      DEMO_LEARNER_PORTFOLIO,
      projectId,
      [item],
    );

    expect(updated.projects[0].evidenceItems).toEqual([
      ...DEMO_LEARNER_PORTFOLIO.projects[0].evidenceItems,
      item,
    ]);
    expect(updated.projects[0].verificationState).toBe("submitted");
    expect(DEMO_LEARNER_PORTFOLIO.projects[0].evidenceItems).not.toContain(item);
  });
});
