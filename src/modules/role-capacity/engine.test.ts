import { describe, expect, it } from "vitest";
import { computeWorkloadMetrics, simulateNewTeacherRebalance } from "./engine";
import type { WorkloadInput } from "./types";

const workload: WorkloadInput = {
  roster: [
    {
      id: "math-1",
      teacher: "Teacher One",
      subject: "Mathematics",
      className: "Grade 10A",
      weeklyLessons: 5,
    },
    {
      id: "english-1",
      teacher: "Teacher One",
      subject: "English",
      className: "Grade 10B",
      weeklyLessons: 27,
    },
    {
      id: "science-1",
      teacher: "Teacher Two",
      subject: "Biology",
      className: "Grade 10A",
      weeklyLessons: 6,
    },
  ],
  placements: [
    { allocationId: "math-1", day: 0, slotId: "p1" },
    { allocationId: "math-1", day: 0, slotId: "p2" },
  ],
  unplaced: [{ allocationId: "math-1", missing: 2 }],
  periods: [{ id: "p1" }, { id: "p2" }],
};

describe("role capacity contracts", () => {
  it("calculates teacher load and cap status from workload DTOs", () => {
    const [teacher] = computeWorkloadMetrics(workload);

    expect(teacher).toMatchObject({
      teacher: "Teacher One",
      plannedLessons: 32,
      scheduledLessons: 2,
      unplacedLessons: 2,
      maxLessons: 30,
      peakDailyLessons: 2,
      status: "over",
    });
  });

  it("returns transfer proposals without mutating the input roster", () => {
    const roster = workload.roster;
    const plan = simulateNewTeacherRebalance(
      roster,
      { name: "New Teacher", subjects: ["Mathematics"] },
      27,
      30,
    );

    expect(plan.transfers).toEqual([
      expect.objectContaining({
        allocationId: "math-1",
        fromTeacher: "Teacher One",
        toTeacher: "New Teacher",
      }),
    ]);
    expect(roster[0].teacher).toBe("Teacher One");
  });
});
