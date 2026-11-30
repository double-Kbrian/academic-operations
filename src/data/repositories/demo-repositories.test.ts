import { describe, expect, it } from "vitest";
import { demoAssessmentRepository } from "./demo-assessment-repository";
import { demoPortfolioRepository } from "./demo-portfolio-repository";

describe("demo data repositories", () => {
  it("loads an assessment snapshot using the current timetable and school name", () => {
    const store = demoAssessmentRepository.load({
      timetableAllocations: [],
      schoolName: "Example School",
    });

    expect(store.schoolName).toBe("Example School");
    expect(store.learners.length).toBeGreaterThan(0);
    expect(store.assessments.length).toBeGreaterThan(0);
  });

  it("uses the requested school name while retaining demo portfolio content", () => {
    const portfolio = demoPortfolioRepository.load("Example School");

    expect(portfolio.schoolName).toBe("Example School");
    expect(portfolio.learner.admissionNo).toBeTruthy();
    expect(demoPortfolioRepository.load("Greenfield Secondary School").schoolName).toBe(
      "Greenfield Secondary School",
    );
  });
});
