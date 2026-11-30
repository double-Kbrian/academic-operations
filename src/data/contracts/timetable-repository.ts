import type { PlannerState } from "../../modules/timetable";

export interface TimetableRepository {
  load(): PlannerState;
  save(state: PlannerState): void;
}
