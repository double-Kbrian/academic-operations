import { describe, expect, it } from "vitest";
import { rosterEntriesFromRows } from "./spreadsheet";

describe("roster import", () => {
  it("parses roster rows into module-owned records and reports invalid rows", () => {
    const result = rosterEntriesFromRows(
      [
        ["Teacher", "TSC No", "Department", "Subject", "Class", "Lessons/Week", "Doubles"],
        ["A. Teacher", "123", "Science", "Biology", "Grade 10A", "5", "1"],
        ["", "", "", "", "", "0", ""],
      ],
      () => "roster-1",
    );

    expect(result.entries).toEqual([
      expect.objectContaining({
        id: "roster-1",
        teacher: "A. Teacher",
        subject: "Biology",
        perWeek: 5,
        doubles: 1,
      }),
    ]);
    expect(result.errors).toHaveLength(1);
  });
});
