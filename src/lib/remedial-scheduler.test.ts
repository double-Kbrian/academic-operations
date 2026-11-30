import { describe, expect, it } from "vitest";
import type { Allocation, TeacherException } from "../modules/timetable";
import {
  createDefaultSchoolNonFormalConfig,
  generateNonFormalTimetable,
  type SchoolNonFormalConfig,
} from "./remedial-scheduler";

const sampleAllocations: Allocation[] = [
  {
    id: "nf-1",
    teacher: "Kamau Mwangi",
    tscNo: "TSC-201",
    department: "Mathematics & ICT",
    subject: "Mathematics",
    className: "Form 4 North",
    perWeek: 7,
    doubles: 1,
    room: "Hall A",
  },
  {
    id: "nf-2",
    teacher: "Otieno Auma",
    tscNo: "TSC-202",
    department: "Sciences",
    subject: "Chemistry",
    className: "Form 4 East",
    perWeek: 6,
    doubles: 1,
    room: "Lab 2",
  },
  {
    id: "nf-3",
    teacher: "Wanjiku Njoroge",
    tscNo: "TSC-203",
    department: "Languages",
    subject: "English",
    className: "Form 3 North",
    perWeek: 6,
    doubles: 1,
    room: "Room 6",
  },
];

describe("createDefaultSchoolNonFormalConfig", () => {
  it("initializes school-specific defaults with morning, evening, and weekend windows", () => {
    const cfg = createDefaultSchoolNonFormalConfig("Alliance High School");
    expect(cfg.schoolName).toBe("Alliance High School");
    expect(cfg.includeMorningPrep).toBe(true);
    expect(cfg.includeEveningPrep).toBe(true);
    expect(cfg.includeWeekendRemedial).toBe(true);
    expect(cfg.weekendDays).toEqual(["Sat", "Sun"]);
  });
});

describe("generateNonFormalTimetable", () => {
  it("generates morning prep, evening prep, and weekend remedial blocks per school", () => {
    const schoolA: SchoolNonFormalConfig = {
      ...createDefaultSchoolNonFormalConfig("Kabarak High"),
      morningPrepStart: "05:15",
      morningPrepEnd: "06:30",
      morningPrepDays: ["Mon", "Wed", "Fri"],
      eveningPrepStart: "16:30",
      eveningPrepEnd: "18:15",
      eveningPrepDays: ["Tue", "Thu"],
      includeWeekendRemedial: true,
      weekendDays: ["Sat"],
      weekendSlotsPerDay: 2,
      weekendStartTime: "08:00",
      weekendSlotMinutes: 90,
      maxSessionsPerTeacherPerWeek: 10,
    };

    const schoolB: SchoolNonFormalConfig = {
      ...createDefaultSchoolNonFormalConfig("Mang'u High"),
      includeMorningPrep: false,
      includeEveningPrep: true,
      eveningPrepDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      includeWeekendRemedial: true,
      weekendDays: ["Sat", "Sun"],
      weekendSlotsPerDay: 1,
      weekendStartTime: "09:00",
      weekendSlotMinutes: 120,
      maxSessionsPerTeacherPerWeek: 10,
    };

    const resA = generateNonFormalTimetable(schoolA, sampleAllocations, []);
    const resB = generateNonFormalTimetable(schoolB, sampleAllocations, []);

    expect(resA.schoolName).toBe("Kabarak High");
    expect(resA.entries.filter((e) => e.kind === "morning-prep")).toHaveLength(3);
    expect(resA.entries.filter((e) => e.kind === "evening-prep")).toHaveLength(2);
    const satRemedial = resA.entries.filter(
      (e) => e.kind === "weekend-remedial" && e.day === "Sat",
    );
    expect(satRemedial).toHaveLength(2);
    expect(satRemedial[0].timeRange).toBe("08:00–09:30");
    expect(satRemedial[1].timeRange).toBe("09:30–11:00");

    expect(resB.schoolName).toBe("Mang'u High");
    expect(resB.entries.filter((e) => e.kind === "morning-prep")).toHaveLength(0);
    expect(resB.entries.filter((e) => e.kind === "weekend-remedial")).toHaveLength(2);
  });

  it("enforces maxSessionsPerTeacherPerWeek and falls back to duty self-study when capped", () => {
    const tightCapConfig: SchoolNonFormalConfig = {
      ...createDefaultSchoolNonFormalConfig("Strict Cap School"),
      includeMorningPrep: true,
      morningPrepDays: ["Mon", "Tue", "Wed"],
      includeEveningPrep: false,
      includeWeekendRemedial: false,
      maxSessionsPerTeacherPerWeek: 1,
    };

    const result = generateNonFormalTimetable(tightCapConfig, sampleAllocations, []);
    const countsByTeacher = new Map<string, number>();

    for (const entry of result.entries) {
      if (entry.allocId) {
        const next = (countsByTeacher.get(entry.teacher) ?? 0) + 1;
        countsByTeacher.set(entry.teacher, next);
        expect(next).toBeLessThanOrEqual(1);
      }
    }

    expect(result.unassignedCount).toBe(0);
    expect(result.entries).toHaveLength(3);
  });

  it("skips teachers with full-day weekday exceptions on matching weekdays", () => {
    const config: SchoolNonFormalConfig = {
      ...createDefaultSchoolNonFormalConfig("Exception Test School"),
      includeMorningPrep: true,
      morningPrepDays: ["Mon"],
      includeEveningPrep: false,
      includeWeekendRemedial: false,
      maxSessionsPerTeacherPerWeek: 5,
    };

    const mondayBlocked: TeacherException[] = [
      {
        id: "ex-mon-kamau",
        teacher: "Kamau Mwangi",
        days: [0],
        slots: [],
        reason: "Official duty off-campus Monday",
        active: true,
      },
      {
        id: "ex-mon-otieno",
        teacher: "Otieno Auma",
        days: [0],
        slots: [],
        reason: "Seminar Monday",
        active: true,
      },
    ];

    const result = generateNonFormalTimetable(config, sampleAllocations, mondayBlocked);
    expect(result.entries).toHaveLength(1);
    expect(result.entries[0].teacher).toBe("Wanjiku Njoroge");
  });
});