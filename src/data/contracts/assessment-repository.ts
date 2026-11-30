import type { Allocation } from "../../modules/timetable";
import type { AssessmentStoreState } from "../../modules/assessment/types";

export interface AssessmentRepository {
  load(input: {
    timetableAllocations: Allocation[];
    schoolName: string;
  }): AssessmentStoreState;
}
