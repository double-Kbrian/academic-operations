import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Search, ShieldCheck, Users } from "lucide-react";

export type WorkloadLoadStatus = "under" | "optimal" | "over";

export interface TeacherLoadRow {
  id: string;
  name: string;
  tscNo?: string;
  department: string;
  primarySubject: string;
  assignedLessons: number;
  targetLessons: number;
  maxLessons: number;
}

interface WorkloadOverviewProps {
  rows: TeacherLoadRow[];
  unplacedCount: number;
  conflictCount: number;
}

function getStatus(row: TeacherLoadRow): WorkloadLoadStatus {
  if (row.assignedLessons > row.maxLessons) return "over";
  if (row.assignedLessons < row.targetLessons) return "under";
  return "optimal";
}

export function WorkloadOverview({
  rows,
  unplacedCount,
  conflictCount,
}: WorkloadOverviewProps) {
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | WorkloadLoadStatus>("ALL");

  const departments = useMemo(
    () => ["ALL", ...Array.from(new Set(rows.map((r) => r.department).filter(Boolean))).sort()],
    [rows],
  );

  const enriched = useMemo(
    () =>
      rows.map((r) => ({
        ...r,
        status: getStatus(r),
        pct: r.targetLessons > 0 ? Math.round((r.assignedLessons / r.targetLessons) * 100) : 0,
      })),
    [rows],
  );

  const filtered = useMemo(
    () =>
      enriched.filter((r) => {
        const matchesDept = dept === "ALL" || r.department === dept;
        const matchesStatus = statusFilter === "ALL" || r.status === statusFilter;
        const q = query.trim().toLowerCase();
        const matchesQuery =
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.primarySubject.toLowerCase().includes(q) ||
          (r.tscNo ?? "").toLowerCase().includes(q);
        return matchesDept && matchesStatus && matchesQuery;
      }),
    [enriched, dept, statusFilter, query],
  );

  const overCount = enriched.filter((r) => r.status === "over").length;
  const optimalCount = enriched.filter((r) => r.status === "optimal").length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>TEACHERS TRACKED</span>
            <Users className="size-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums">{rows.length}</p>
          <p className="text-xs text-muted-foreground mt-1">{optimalCount} within target load</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>OVERLOADED</span>
            <AlertTriangle className="size-4 text-destructive" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-destructive">
            {overCount}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Exceeding max weekly cap</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>UNPLACED LESSONS</span>
            <AlertTriangle className="size-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums">{unplacedCount}</p>
          <p className="text-xs text-muted-foreground mt-1">Need slot or load adjustment</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>SCHEDULE CLASHES</span>
            <ShieldCheck className="size-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-600">
            {conflictCount}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {conflictCount === 0 ? "Zero double-bookings" : "Resolve before printing"}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">Weekly Load Progress (vs. Target)</h3>
          <span className="text-xs text-muted-foreground">Showing top {Math.min(filtered.length, 6)}</span>
        </div>
        <div className="space-y-3">
          {filtered.slice(0, 6).map((r) => (
            <div key={r.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  {r.name}{" "}
                  <span className="text-muted-foreground font-normal">({r.primarySubject})</span>
                </span>
                <span className="font-mono tabular-nums">
                  {r.assignedLessons} / {r.targetLessons} lessons ({r.pct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    r.status === "over"
                      ? "bg-destructive"
                      : r.status === "under"
                        ? "bg-amber-500"
                        : "bg-emerald-600"
                  }`}
                  style={{ width: `${Math.min(100, r.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="size-4 text-muted-foreground absolute left-3 top-2.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search teacher, TSC no., or subject..."
              className="h-9 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === "ALL" ? "All Departments" : d}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | WorkloadLoadStatus)
              }
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="under">Under Target</option>
              <option value="optimal">Optimal</option>
              <option value="over">Over Max</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2.5 px-3">Teacher</th>
                <th className="py-2.5 px-3">TSC No.</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Subject</th>
                <th className="py-2.5 px-3 text-right">Assigned</th>
                <th className="py-2.5 px-3 text-right">Target / Max</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-muted/30">
                  <td className="py-2.5 px-3 font-semibold">{r.name}</td>
                  <td className="py-2.5 px-3 font-mono text-muted-foreground">{r.tscNo ?? "—"}</td>
                  <td className="py-2.5 px-3">{r.department}</td>
                  <td className="py-2.5 px-3">{r.primarySubject}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                    {r.assignedLessons}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-muted-foreground">
                    {r.targetLessons} / {r.maxLessons}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        r.status === "over"
                          ? "bg-destructive/10 text-destructive"
                          : r.status === "under"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      }`}
                    >
                      {r.status === "optimal" && <CheckCircle2 className="size-3" />}
                      {r.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    No matching teachers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}