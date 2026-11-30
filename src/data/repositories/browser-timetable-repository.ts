import { loadPlannerState, savePlannerState } from "../../modules/timetable";
import type { TimetableRepository } from "../contracts/timetable-repository";

export const browserTimetableRepository: TimetableRepository = {
  load: loadPlannerState,
  save: savePlannerState,
};
