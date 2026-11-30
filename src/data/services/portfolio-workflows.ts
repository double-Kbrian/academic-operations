import type {
  EvidenceVerificationState,
  LearnerPortfolioData,
  PortfolioEvidenceItem,
} from "../../modules/portfolio/types";

export function updatePortfolioProjectVerificationState(
  portfolio: LearnerPortfolioData,
  projectId: string,
  verificationState: EvidenceVerificationState,
): LearnerPortfolioData {
  return {
    ...portfolio,
    projects: portfolio.projects.map((project) =>
      project.id === projectId
        ? { ...project, verificationState }
        : project,
    ),
  };
}

export function appendPortfolioEvidence(
  portfolio: LearnerPortfolioData,
  projectId: string,
  evidenceItems: PortfolioEvidenceItem[],
): LearnerPortfolioData {
  return {
    ...portfolio,
    projects: portfolio.projects.map((project) =>
      project.id === projectId
        ? {
            ...project,
            evidenceItems: [...project.evidenceItems, ...evidenceItems],
            verificationState: "submitted",
          }
        : project,
    ),
  };
}
