import { describe, expect, it } from "vitest";
import { generateTimetable } from "./scheduler";
import type { Allocation, BellSlot, Rules } from "./types/workload";

const bell: BellSlot[] = [
  { id: "p1", label: "1", start: "08:00", end: "08:40", kind: "lesson" },
];
const rules: Rules = {
  noBackToBackSciences: false,
  peAfternoonOnly: false,
  maxPerDay: 7,
};
const allocation: Allocation = {
  id: "science-1",
  teacher: "Teacher One",
  subject: "Chemistry",
  className: "Grade 10A",
  perWeek: 1,
  doubles: 0,
};

describe("subject scheduling constraints", () => {
  it("does not place a room-required subject without a room", () => {
    const result = generateTimetable(
      [allocation],
      bell,
      rules,
      [],
      1,
      {
        chemistry: {
          requiresLabOrRoom: true,
          preferAfternoon: false,
          maxPerDay: 2,
          allowDoubles: true,
        },
      },
    );

    expect(result.placed).toHaveLength(0);
    expect(result.unplaced).toEqual([{ allocId: "science-1", missing: 1 }]);
  });

  it("places the same subject when its required room is supplied", () => {
    const result = generateTimetable(
      [{ ...allocation, room: "Chemistry Lab" }],
      bell,
      rules,
      [],
      1,
      {
        chemistry: {
          requiresLabOrRoom: true,
          preferAfternoon: false,
          maxPerDay: 2,
          allowDoubles: true,
        },
      },
    );

    expect(result.placed).toHaveLength(1);
    expect(result.unplaced).toHaveLength(0);
  });
});
