import { useMemo, useState } from "react";
import { ArrowRightLeft, CheckCircle2, Eye, RotateCcw, UserPlus } from "lucide-react";
import { TSC_MAX, TSC_TARGET } from "../constants";
import { simulateNewTeacherRebalance } from "../engine";
import type { ProposedRosterTransfer, TeacherRosterEntry } from "../types";

interface RebalancePreviewPanelProps {
  roster: TeacherRosterEntry[];
  onCommitTransfers: (
    transfers: ProposedRosterTransfer[],
    summary: { teacherName: string; transferredCount: number; totalLessons: number },
  ) => void;
}

export function RebalancePreviewPanel({
  roster,
  onCommitTransfers,
}: RebalancePreviewPanelProps) {
  const availableSubjects = useMemo(
    () =>
      Array.from(
        new Set(roster.map((entry) => entry.subject.trim()).filter(Boolean)),
      ).sort(),
    [roster],
  );

  const [teacherName, setTeacherName] = useState("New Teacher");
  const [tscNo, setTscNo] = useState("");
  const [department, setDepartment] = useState("General");
  const [targetLessons, setTargetLessons] = useState<number>(TSC_TARGET);
  const [maxLessons, setMaxLessons] = useState<number>(TSC_MAX);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(() =>
    availableSubjects.slice(0, 2),
  );
  const [excludedIds, setExcludedIds] = useState<Set<string>>(() => new Set());

  const effectiveSubjects = useMemo(() => {
    if (selectedSubjects.length > 0) return selectedSubjects;
    return availableSubjects.slice(0, 2);
  }, [selectedSubjects, availableSubjects]);

  const preview = useMemo(
    () =>
      simulateNewTeacherRebalance(
        roster,
        {
          name: teacherName.trim() || "New Teacher",
          tscNo: tscNo.trim() || undefined,
          department: department.trim() || undefined,
          subjects: effectiveSubjects,
        },
        targetLessons,
        maxLessons,
      ),
    [
      roster,
      teacherName,
      tscNo,
      department,
      effectiveSubjects,
      targetLessons,
      maxLessons,
    ],
  );

  // Identify which allocations changed teacher in the candidate rebalance result
  const candidateTransfers = preview.transfers;

  const approvedTransfers = useMemo(
    () =>
      candidateTransfers.filter((item) => !excludedIds.has(item.allocationId)),
    [candidateTransfers, excludedIds],
  );

  const approvedLessonTotal = useMemo(
    () =>
      approvedTransfers.reduce((sum, item) => sum + item.weeklyLessons, 0),
    [approvedTransfers],
  );

  function toggleSubject(subj: string) {
    setSelectedSubjects((prev) => {
      const base = prev.length > 0 ? prev : effectiveSubjects;
      const exists = base.includes(subj);
      const next = exists ? base.filter((s) => s !== subj) : [...base, subj];
      return next;
    });
    setExcludedIds(new Set());
  }

  function toggleTransferSelection(id: string) {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleCommit() {
    const cleanName = teacherName.trim() || "New Teacher";
    onCommitTransfers(approvedTransfers, {
      teacherName: cleanName,
      transferredCount: approvedTransfers.length,
      totalLessons: approvedLessonTotal,
    });
    setExcludedIds(new Set());
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Eye className="size-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold">
              New-Teacher Workload Rebalance Preview
            </h2>
            <p className="text-xs text-muted-foreground">
              Review and toggle proposed stream transfers before committing them to the active register.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="rounded-full bg-primary/10 text-primary px-3 py-1 font-semibold tabular-nums">
            {approvedTransfers.length} / {candidateTransfers.length} selected ({approvedLessonTotal} lessons)
          </span>
        </div>
      </div>

      {/* Incoming Teacher Parameters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="space-y-1">
          <label htmlFor="rebalance-name" className="text-xs font-semibold">
            Teacher Name
          </label>
          <input
            id="rebalance-name"
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="rebalance-tsc" className="text-xs font-semibold">
            TSC Number
          </label>
          <input
            id="rebalance-tsc"
            value={tscNo}
            onChange={(e) => setTscNo(e.target.value)}
            placeholder="e.g. TSC-84920"
            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="rebalance-dept" className="text-xs font-semibold">
            Department
          </label>
          <input
            id="rebalance-dept"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="rebalance-target" className="text-xs font-semibold">
            Target Lessons
          </label>
          <input
            id="rebalance-target"
            type="number"
            min={1}
            max={40}
            value={targetLessons}
            onChange={(e) =>
              setTargetLessons(Math.max(1, Number(e.target.value) || TSC_TARGET))
            }
            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="rebalance-max" className="text-xs font-semibold">
            Max Cap
          </label>
          <input
            id="rebalance-max"
            type="number"
            min={1}
            max={45}
            value={maxLessons}
            onChange={(e) =>
              setMaxLessons(Math.max(1, Number(e.target.value) || TSC_MAX))
            }
            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono tabular-nums"
          />
        </div>
      </div>

      {/* Subject Filter Chips */}
      {availableSubjects.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold">Matching Subjects</div>
          <div className="flex flex-wrap gap-1.5">
            {availableSubjects.map((subj) => {
              const active = effectiveSubjects.includes(subj);
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => toggleSubject(subj)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Proposed Transfers List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <ArrowRightLeft className="size-3.5" /> Proposed Stream Transfers
          </span>
          {excludedIds.size > 0 && (
            <button
              type="button"
              onClick={() => setExcludedIds(new Set())}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <RotateCcw className="size-3" /> Select All
            </button>
          )}
        </div>

        {candidateTransfers.length > 0 ? (
          <div className="divide-y divide-border/70 rounded-xl border border-border overflow-hidden">
            {candidateTransfers.map((item) => {
              const checked = !excludedIds.has(item.allocationId);
              return (
                <label
                  key={item.allocationId}
                  className={`flex items-center justify-between gap-3 px-4 py-3 text-xs cursor-pointer transition-colors ${
                    checked ? "bg-background" : "bg-muted/25 opacity-65"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleTransferSelection(item.allocationId)
                      }
                      className="size-4 accent-primary"
                    />
                    <div>
                      <div className="font-bold">
                        {item.subject} · {item.className}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        From <strong>{item.fromTeacher}</strong> →{" "}
                        <strong>{item.toTeacher}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-semibold tabular-nums text-right shrink-0">
                    {item.weeklyLessons} / wk
                  </div>
                </label>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground flex flex-col items-center gap-1.5">
            <CheckCircle2 className="size-4 text-muted-foreground" />
            <span>
              No overloaded stream transfers found for the selected subjects and target capacity.
            </span>
          </div>
        )}
      </div>

      {/* Commit Action Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/70">
        <p className="text-xs text-muted-foreground">
          Committing updates the allocation register and marks the timetable as needing regeneration.
        </p>
        <button
          type="button"
          onClick={handleCommit}
          disabled={approvedTransfers.length === 0}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <UserPlus className="size-4" />
          Commit {approvedTransfers.length} Transfer(s)
        </button>
      </div>
    </div>
  );
}