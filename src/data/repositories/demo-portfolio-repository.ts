import { DEMO_LEARNER_PORTFOLIO } from "../../modules/portfolio/mock-data";
import type { PortfolioRepository } from "../contracts/portfolio-repository";

export const demoPortfolioRepository: PortfolioRepository = {
  load: (schoolName) => ({
    ...DEMO_LEARNER_PORTFOLIO,
    schoolName,
  }),
};
