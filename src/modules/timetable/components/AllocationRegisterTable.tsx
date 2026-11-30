import { useMemo, useState } from "react";
import { AlertCircle, Search, Trash2 } from "lucide-react";
import type { Allocation, TimetableResult } from "../types/workload";

interface AllocationRegisterTableProps {
  allocations: Allocation[];
  timetable: TimetableResult | null;
  onUpdateAllocation: (id: string, patch: Partial<Allocation>) => void;
  onRemoveAllocation: (id: string) => void;
}

export function AllocationRegisterTable({
  allocations,
  timetable,
  onUpdateAllocation,
  onRemoveAllocation,
}: AllocationRegisterTableProps) {
  const [query, setQuery] = useState("");
  const [onlyUnplaced, setOnlyUnplaced] = useState(false);

  const unplacedByAllocId = useMemo(() => {
    const map = new Map<string, number>();
    for (const u of timetable?.unplaced ?? []) {
      map.set(u.allocId, (map.get(u.allocId) ?? 0) + u.missing);
    }
    return map;
  }, [timetable]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allocations.filter((a) => {
      if (onlyUnplaced && !unplacedByAllocId.has(a.id)) return false;
      if (!q) return true;
      return (
        a.teacher.toLowerCase().includes(q) ||
        a.subject.toLowerCase().includes(q) ||
        a.className.toLowerCase().includes(q) ||
        (a.tscNo ?? "").toLowerCase().includes(q) ||
        (a.department ?? "").toLowerCase().includes(q) ||
        (a.room ?? "").toLowerCase().includes(q)
      );
    });
  }, [allocations, query, onlyUnplaced, unplacedByAllocId]);

  const unplacedRowCount = unplacedByAllocId.size;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold">Allocation Register ({allocations.length})</h3>
          <p className="text-xs text-muted-foreground">
            Edit weekly lesson counts, double periods, or room assignments directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unplacedRowCount > 0 && (
            <button
              type="button"
              onClick={() => setOnlyUnplaced((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                onlyUnplaced
                  ? "border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              <AlertCircle className="size-3.5 text-amber-600" />
              Unplaced Only ({unplacedRowCount})
            </button>
          )}

          <div className="relative w-full sm:w-64">
            <Search className="size-4 text-muted-foreground absolute left-3 top-2.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter teacher, class, subject..."
              className="h-9 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border/80">
        <table className="w-full text-xs border-collapse min-w-[740px]">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-muted-foreground">
              <th className="py-2.5 px-3">Teacher</th>
              <th className="py-2.5 px-3">TSC / Dept</th>
              <th className="py-2.5 px-3">Subject</th>
              <th className="py-2.5 px-3">Class</th>
              <th className="py-2.5 px-3 text-right">Lessons/Wk</th>
              <th className="py-2.5 px-3 text-right">Doubles</th>
              <th className="py-2.5 px-3">Room / Lab</th>
              <th className="py-2.5 px-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {filtered.map((a) => {
              const missing = unplacedByAllocId.get(a.id) ?? 0;
              return (
                <tr
                  key={a.id}
                  className={missing > 0 ? "bg-amber-500/5 hover:bg-amber-500/10" : "hover:bg-muted/30"}
                >
                  <td className="py-2 px-3 font-semibold">
                    <div>{a.teacher}</div>
                    {missing > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        <AlertCircle className="size-3" /> {missing} unplaced
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-3 text-muted-foreground">
                    <div className="font-mono">{a.tscNo || "—"}</div>
                    <div className="text-[11px]">{a.department || "General"}</div>
                  </td>
                  <td className="py-2 px-3">{a.subject}</td>
                  <td className="py-2 px-3">{a.className}</td>
                  <td className="py-2 px-3 text-right">
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={a.perWeek}
                      aria-label={`Lessons per week for ${a.teacher} ${a.subject} ${a.className}`}
                      onChange={(e) =>
                        onUpdateAllocation(a.id, {
                          perWeek: Math.max(1, Number.parseInt(e.target.value, 10) || 1),
                        })
                      }
                      className="h-8 w-16 rounded-lg border border-input bg-background px-2 text-right font-mono tabular-nums text-xs"
                    />
                  </td>
                  <td className="py-2 px-3 text-right">
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={a.doubles}
                      aria-label={`Double periods for ${a.teacher} ${a.subject} ${a.className}`}
                      onChange={(e) =>
                        onUpdateAllocation(a.id, {
                          doubles: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                        })
                      }
                      className="h-8 w-14 rounded-lg border border-input bg-background px-2 text-right font-mono tabular-nums text-xs"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      value={a.room ?? ""}
                      placeholder="—"
                      aria-label={`Room for ${a.teacher} ${a.subject} ${a.className}`}
                      onChange={(e) =>
                        onUpdateAllocation(a.id, {
                          room: e.target.value.trim() || undefined,
                        })
                      }
                      className="h-8 w-28 rounded-lg border border-input bg-background px-2 text-xs"
                    />
                  </td>
                  <td className="py-2 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => onRemoveAllocation(a.id)}
                      aria-label={`Delete ${a.subject} for ${a.className}`}
                      className="rounded-lg p-1.5 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {!filtered.length && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-muted-foreground">
                  {allocations.length === 0
                    ? "No allocations yet. Upload a spreadsheet or add rows above."
                    : "No allocations match your current filter."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}