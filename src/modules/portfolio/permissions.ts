import type { PortfolioRoleView } from "./types";

export interface PortfolioActionPermissions {
  canAddEvidence: boolean;
  canVerifyEvidence: boolean;
}

export function resolvePortfolioActionPermissions(
  roleView: PortfolioRoleView,
  permissions: PortfolioActionPermissions,
  allowRolePreview: boolean,
): PortfolioActionPermissions {
  return {
    canAddEvidence:
      permissions.canAddEvidence &&
      (!allowRolePreview || roleView === "learner" || roleView === "teacher"),
    canVerifyEvidence:
      permissions.canVerifyEvidence &&
      (!allowRolePreview || roleView === "teacher"),
  };
}
