import { useMemo, useState } from "react";
import { ArrowRightLeft, CheckCircle2, UserPlus } from "lucide-react";
import { TSC_MAX, TSC_TARGET } from "../constants";
import { canonicalTeacherKey, simulateNewTeacherRebalance } from "../engine";
import type { ProposedRosterTransfer, TeacherRosterEntry } from "../types";

interface TeacherOnboardingPanelProps {
  roster: TeacherRosterEntry[];
  onCommitOnboarding: (
    transfers: ProposedRosterTransfer[],
    summary: { teacherName: string; transferredCount: number },
  ) => void;
}

export function TeacherOnboardingPanel({
  roster,
  onCommitOnboarding,
}: TeacherOnboardingPanelProps) {
  const [name, setName] = useState("");
  const [tscNo, setTscNo] = useState("");
  const [department, setDepartment] = useState("");
  const [subjectsInput, setSubjectsInput] = useState("");
  const [targetCap, setTargetCap] = useState<number>(TSC_TARGET);
  const [maxCap, setMaxCap] = useState<number>(TSC_MAX);
  const [previewActive, setPreviewActive] = useState(false);

  const availableSubjects = useMemo(() => {
    return Array.from(new Set(roster.map((entry) => entry.subject.trim()).filter(Boolean))).sort();
  }, [roster]);

  const parsedSubjects = useMemo(() => {
    return Array.from(
      new Set(
        subjectsInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    );
  }, [subjectsInput]);

  const preview = useMemo(() => {
    if (!name.trim() || parsedSubjects.length === 0) return { transfers: [] };
    return simulateNewTeacherRebalance(
      roster,
      {
        name: name.trim(),
        tscNo: tscNo.trim() || undefined,
        department: department.trim() || undefined,
        subjects: parsedSubjects,
      },
      targetCap,
      maxCap,
    );
  }, [roster, name, tscNo, department, parsedSubjects, targetCap, maxCap]);

  const previewIncomingTotal = useMemo(() => {
    if (!name.trim()) return 0;
    const key = canonicalTeacherKey(name.trim(), tscNo.trim() || undefined);
    const existing = roster
      .filter((entry) => canonicalTeacherKey(entry.teacher, entry.tscNo) === key)
      .reduce((sum, entry) => sum + entry.weeklyLessons, 0);
    const proposed = preview.transfers.reduce(
      (sum, transfer) => sum + transfer.weeklyLessons,
      0,
    );
    return existing + proposed;
  }, [roster, preview.transfers, name, tscNo]);

  function toggleSubjectChip(subj: string) {
    const current = new Set(parsedSubjects.map((s) => s.toLowerCase()));
    if (current.has(subj.toLowerCase())) {
      const next = parsedSubjects.filter((s) => s.toLowerCase() !== subj.toLowerCase());
      setSubjectsInput(next.join(", "));
    } else {
      setSubjectsInput([...parsedSubjects, subj].join(", "));
    }
  }

  function handleApply() {
    if (!name.trim() || preview.transfers.length === 0) return;
    onCommitOnboarding(preview.transfers, {
      teacherName: name.trim(),
      transferredCount: preview.transfers.length,
    });
    setName("");
    setTscNo("");
    setDepartment("");
    setSubjectsInput("");
    setPreviewActive(false);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Teacher Details & Capacity Bounds */}
      <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <UserPlus className="size-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold">Onboard New Teacher</h2>
            <p className="text-xs text-muted-foreground">
              Assign subjects and preview balanced load relief from existing staff.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mr. K. Njoroge"
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold mb-1">TSC Number</label>
              <input
                value={tscNo}
                onChange={(e) => setTscNo(e.target.value)}
                placeholder="Optional"
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Mathematics"
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Teaching Subjects (comma-separated)
            </label>
            <input
              value={subjectsInput}
              onChange={(e) => setSubjectsInput(e.target.value)}
              placeholder="e.g. Mathematics, Computer Studies"
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            />
            {availableSubjects.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {availableSubjects.slice(0, 8).map((subj) => {
                  const selected = parsedSubjects.some(
                    (s) => s.toLowerCase() === subj.toLowerCase(),
                  );
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleSubjectChip(subj)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                        selected
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted/50 text-muted-foreground border-border hover:text-foreground"
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div>
              <label className="block text-xs font-semibold mb-1">Target Cap / Wk</label>
              <input
                type="number"
                min={1}
                max={45}
                value={targetCap}
                onChange={(e) => setTargetCap(Math.max(1, Number(e.target.value) || TSC_TARGET))}
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Max Cap / Wk</label>
              <input
                type="number"
                min={targetCap}
                max={45}
                value={maxCap}
                onChange={(e) =>
                  setMaxCap(Math.max(targetCap, Number(e.target.value) || TSC_MAX))
                }
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setPreviewActive(true)}
            disabled={!name.trim() || parsedSubjects.length === 0}
            className="h-9 flex-1 rounded-xl border border-border bg-muted/60 hover:bg-muted disabled:opacity-50 text-xs font-semibold"
          >
            Preview Shifts
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!name.trim() || preview.transfers.length === 0}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <CheckCircle2 className="size-4" />
            Apply ({preview.transfers.length})
          </button>
        </div>
      </div>

      {/* Right: Rebalancing Preview */}
      <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="size-4 text-primary" />
            <h3 className="text-sm font-bold">Proposed Allocation Transfers</h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-muted-foreground">
            Newcomer load: {previewIncomingTotal} / {targetCap} target lessons
          </span>
        </div>

        {!name.trim() || parsedSubjects.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted-foreground">
            Enter a teacher name and at least one subject to preview eligible stream transfers.
          </p>
        ) : preview.transfers.length === 0 ? (
          <div className="rounded-xl border border-border/80 bg-muted/20 p-4 text-xs text-muted-foreground">
            {previewActive
              ? "No whole allocations can be moved without pushing donors below target (unless overloaded) or exceeding the newcomer's target cap."
              : "Click Preview Shifts to inspect candidate stream transfers before committing."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="py-2 px-3">From Teacher</th>
                  <th className="py-2 px-3">Subject</th>
                  <th className="py-2 px-3">Class</th>
                  <th className="py-2 px-3 text-right">Lessons/Wk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {preview.transfers.map((s) => (
                  <tr key={s.allocationId} className="hover:bg-muted/30">
                    <td className="py-2 px-3 font-medium">{s.fromTeacher}</td>
                    <td className="py-2 px-3">{s.subject}</td>
                    <td className="py-2 px-3">{s.className}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                      {s.weeklyLessons}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}