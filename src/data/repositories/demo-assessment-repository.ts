import { buildInitialAssessmentStore } from "../../modules/assessment/mock-data";
import type { AssessmentRepository } from "../contracts/assessment-repository";

export const demoAssessmentRepository: AssessmentRepository = {
  load: ({ timetableAllocations, schoolName }) =>
    buildInitialAssessmentStore(timetableAllocations, schoolName),
};
