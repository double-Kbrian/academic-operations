import type { LearnerPortfolioData } from "../../modules/portfolio/types";

export interface PortfolioRepository {
  load(schoolName: string): LearnerPortfolioData;
}
