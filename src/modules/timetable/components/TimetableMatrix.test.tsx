import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TimetableMatrix } from "./TimetableMatrix";

describe("timetable public rendering contract", () => {
  it("renders a timetable from standalone grid props", () => {
    const markup = renderToStaticMarkup(
      <TimetableMatrix
        days={["Monday"]}
        slots={[
          {
            id: "p1",
            label: "1",
            start: "08:00",
            end: "08:40",
            kind: "lesson",
          },
        ]}
        items={[
          {
            id: "allocation-1",
            day: 0,
            slotId: "p1",
            subject: "Mathematics",
            teacher: "Teacher One",
            className: "Grade 10A",
          },
        ]}
        showMode="class"
      />,
    );

    expect(markup).toContain("Monday");
    expect(markup).toContain("Mathematics");
    expect(markup).toContain("Grade 10A");
  });
});
