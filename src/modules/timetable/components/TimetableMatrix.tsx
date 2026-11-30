export interface GridSlot {
  id: string;
  label: string;
  start: string;
  end: string;
  kind: "lesson" | "break";
}

export interface ScheduledLessonItem {
  id: string;
  day: number;
  slotId: string;
  subject: string;
  teacher: string;
  className: string;
  room?: string;
  hasConflict?: boolean;
}

interface TimetableMatrixProps {
  days: string[];
  slots: GridSlot[];
  items: ScheduledLessonItem[];
  showMode: "teacher" | "class";
}

export function TimetableMatrix({
  days,
  slots,
  items,
  showMode,
}: TimetableMatrixProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-2xs">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            <th className="p-3 text-left font-semibold sticky left-0 bg-muted z-10 border-r border-border">
              Day
            </th>
            {slots.map((slot) => (
              <th
                key={slot.id}
                aria-label={
                  slot.kind === "break"
                    ? `${slot.label}, ${slot.start}–${slot.end}`
                    : undefined
                }
                className={`p-2.5 text-center font-semibold border-l border-border/60 ${
                  slot.kind === "break" ? "min-w-[48px]" : "min-w-[130px]"
                }`}
              >
                {slot.kind === "lesson" && <div>P{slot.label}</div>}
                <div className="text-[10px] font-normal text-muted-foreground whitespace-nowrap">
                  {slot.start}–{slot.end}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((dayName, dayIdx) => (
            <tr key={dayName} className="border-t border-border/70">
              <th className="p-3 text-left font-semibold sticky left-0 bg-card z-10 border-r border-border whitespace-nowrap">
                {dayName}
              </th>
              {slots.map((slot) => {
                if (slot.kind === "break") {
                  if (dayIdx > 0) return null;
                  return (
                    <td
                      key={slot.id}
                      rowSpan={days.length}
                      aria-label={slot.label}
                      className="min-w-[48px] border-l border-border/50 bg-muted/30 p-2 text-center align-middle text-[11px] font-semibold text-muted-foreground"
                    >
                      <span
                        className="inline-block"
                        style={{
                          writingMode: "vertical-rl",
                          transform: "rotate(180deg)",
                        }}
                      >
                        {slot.label.toUpperCase()}
                      </span>
                    </td>
                  );
                }
                const cellItems = items.filter(
                  (it) => it.day === dayIdx && it.slotId === slot.id,
                );
                return (
                  <td
                    key={slot.id}
                    className="p-2 align-top border-l border-border/50 space-y-1.5"
                  >
                    {cellItems.map((it) => (
                      <div
                        key={it.id}
                        className={`rounded-xl border p-2 text-[11px] leading-snug ${
                          it.hasConflict
                            ? "border-destructive bg-destructive/10 text-destructive font-medium"
                            : "border-border bg-background"
                        }`}
                      >
                        <div className="font-semibold">{it.subject}</div>
                        <div className="text-muted-foreground">
                          {showMode === "teacher" ? it.teacher : it.className}
                          {it.room ? ` · ${it.room}` : ""}
                        </div>
                      </div>
                    ))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}