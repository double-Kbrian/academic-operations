import { useMemo } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import type {
  Allocation,
  BellSlot,
  Rules,
  TeacherException,
  TimetableResult,
} from "../types/workload";
import { DAYS } from "../storage";
import { findConflicts } from "../scheduler";
import {
  buildConflictSuggestions,
  type ConflictResolutionSuggestion,
} from "../conflict-resolver";

interface ConflictResolutionPanelProps {
  timetable: TimetableResult | null;
  allocations: Allocation[];
  bell: BellSlot[];
  rules: Rules;
  exceptions: TeacherException[];
  onApplySuggestion: (suggestion: ConflictResolutionSuggestion) => void;
}

export function ConflictResolutionPanel({
  timetable,
  allocations,
  bell,
  rules,
  exceptions,
  onApplySuggestion,
}: ConflictResolutionPanelProps) {
  const conflicts = useMemo(
    () => (timetable ? findConflicts(timetable, allocations) : []),
    [timetable, allocations],
  );

  const suggestions = useMemo(
    () =>
      buildConflictSuggestions(
        timetable,
        allocations,
        bell,
        rules,
        exceptions,
      ),
    [timetable, allocations, bell, rules, exceptions],
  );

  const slotLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of bell) {
      map.set(s.id, s.kind === "lesson" ? `P${s.label}` : s.label);
    }
    return map;
  }, [bell]);

  if (!timetable) return null;

  if (conflicts.length === 0) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
        <span>
          No teacher, class, or room double-bookings detected in the current timetable.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-destructive/40 bg-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
            <AlertTriangle className="size-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold">
              Double-Booking Conflicts ({conflicts.length}) &amp; Auto-Suggestions
            </h3>
            <p className="text-xs text-muted-foreground">
              Apply a suggested open slot to resolve teacher, class, or room overlaps immediately.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-3 py-1 text-[11px] font-semibold self-start sm:self-auto">
          <Sparkles className="size-3.5" /> {suggestions.length} fix option(s)
        </span>
      </div>

      {/* Active Conflict Summary List */}
      <div className="space-y-2">
        {conflicts.map((message, idx) => (
          <div
            key={`${idx}-${message}`}
            className="rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2 text-xs font-medium text-destructive"
          >
            {message}
          </div>
        ))}
      </div>

      {/* Actionable Resolution Suggestions */}
      {suggestions.length > 0 ? (
        <div className="space-y-2.5 pt-1">
          <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Recommended Moves
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {suggestions.map((sug) => (
              <div
                key={sug.id}
                className="rounded-xl border border-border bg-background p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-xs font-bold">{sug.moveLabel}</div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono text-primary">
                    <span>
                      {DAYS[sug.fromDay]} {slotLabelMap.get(sug.fromSlot) ?? sug.fromSlot}
                    </span>
                    <ArrowRight className="size-3.5" />
                    <span className="font-semibold">
                      {sug.toDayName} {sug.toSlotLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{sug.reason}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onApplySuggestion(sug)}
                  className="h-8 w-full rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Apply Move
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          No open conflict-free slots found for the colliding lessons. Try relaxing a teacher exception, adjusting daily caps, or regenerating the timetable.
        </p>
      )}
    </div>
  );
}