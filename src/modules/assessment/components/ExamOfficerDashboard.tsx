import { useMemo, useState } from "react";
import {
  CheckCircle2,
  FileSpreadsheet,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { AssessmentStoreState } from "../types";
import {
  canApproveSpecificSubmission,
  type AssessmentSessionContext,
} from "../access-control";
import {
  evaluateLearnerAssessment,
  getActiveGradingScale,
} from "../assessment-engine";

interface ExamOfficerDashboardProps {
  store: AssessmentStoreState;
  session: AssessmentSessionContext;
  onApproveSubmission: (assessmentId: string) => void;
  onReturnSubmission: (assessmentId: string, reason: string) => void;
  onOpenResultsCentre: () => void;
}

export function ExamOfficerDashboard({
  store,
  session,
  onApproveSubmission,
  onReturnSubmission,
  onOpenResultsCentre,
}: ExamOfficerDashboardProps) {
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [streamFilter, setStreamFilter] = useState<string>("ALL");
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [returnReasons, setReturnReasons] = useState<Record<string, string>>({});

  const grades = useMemo(
    () => Array.from(new Set(store.learners.map((l) => l.grade))).sort(),
    [store.learners],
  );
  const streams = useMemo(
    () => Array.from(new Set(store.learners.map((l) => l.stream))).sort(),
    [store.learners],
  );
  const subjects = useMemo(
    () => Array.from(new Set(store.assessments.map((a) => a.subject))).sort(),
    [store.assessments],
  );

  const visibleAssessments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.assessments.filter((asm) => {
      if (gradeFilter !== "ALL" && asm.grade !== gradeFilter) return false;
      if (streamFilter !== "ALL" && asm.stream !== streamFilter) return false;
      if (subjectFilter !== "ALL" && asm.subject !== subjectFilter) return false;
      if (q) {
        const hay = `${asm.title} ${asm.teacherName} ${asm.subject} ${asm.className} ${asm.stream}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [store.assessments, gradeFilter, streamFilter, subjectFilter, searchQuery]);

  const streamComparisonRows = useMemo(() => {
    const scale = getActiveGradingScale(store, store.activeAcademicYear, store.activeTerm);
    const groups = new Map<
      string,
      {
        key: string;
        grade: string;
        stream: string;
        learnerCount: number;
        scores: number[];
        incompleteCount: number;
        specialCodeCount: number;
      }
    >();

    for (const asm of visibleAssessments) {
      const cohort = store.learners.filter(
        (l) => l.className === asm.className && l.stream === asm.stream,
      );
      const groupKey = `${asm.grade}::${asm.stream}`;
      const existing = groups.get(groupKey) ?? {
        key: groupKey,
        grade: asm.grade,
        stream: asm.stream,
        learnerCount: cohort.length,
        scores: [],
        incompleteCount: 0,
        specialCodeCount: 0,
      };
      existing.learnerCount = Math.max(existing.learnerCount, cohort.length);

      for (const learner of cohort) {
        const sum = evaluateLearnerAssessment(learner, asm, store.marks, scale);
        if (sum.specialCode) {
          existing.specialCodeCount += 1;
        } else if (!sum.isComplete || sum.weightedScore === null) {
          existing.incompleteCount += 1;
        } else {
          existing.scores.push(sum.weightedScore);
        }
      }
      groups.set(groupKey, existing);
    }

    return Array.from(groups.values()).map((g) => {
      const avg =
        g.scores.length > 0
          ? Math.round((g.scores.reduce((a, b) => a + b, 0) / g.scores.length) * 10) /
            10
          : null;
      return {
        ...g,
        averageScore: avg,
      };
    });
  }, [store, visibleAssessments]);

  return (
    <div className="space-y-6">
      {/* Header & Filter Strip */}
      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="size-5 text-primary shrink-0" />
          <div>
            <h2 className="text-sm font-bold">Exam Officer Institution Console</h2>
            <p className="text-xs text-muted-foreground">
              Institution-wide submission review, missing-mark auditing, stream comparison, and results generation.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenResultsCentre}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 text-xs font-semibold hover:bg-primary/90 shrink-0"
        >
          <FileSpreadsheet className="size-4" /> Results Generation Centre
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teacher, subject, stream..."
            className="h-9 w-full rounded-xl border border-input bg-background pl-8 pr-3 text-xs"
          />
        </div>

        <select
          aria-label="Filter Grade"
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
        >
          <option value="ALL">All Grades</option>
          {grades.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter Stream"
          value={streamFilter}
          onChange={(e) => setStreamFilter(e.target.value)}
          className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
        >
          <option value="ALL">All Streams</option>
          {streams.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter Subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
        >
          <option value="ALL">All Subjects</option>
          {subjects.map((subj) => (
            <option key={subj} value={subj}>
              {subj}
            </option>
          ))}
        </select>
      </div>

      {/* Stream & Grade Comparison Table */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold">Stream &amp; Grade Performance Comparison</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] text-muted-foreground">
                <th className="py-2.5 pr-3">Grade</th>
                <th className="py-2.5 px-3">Stream</th>
                <th className="py-2.5 px-3 font-mono">Learners</th>
                <th className="py-2.5 px-3 font-mono">Mean %</th>
                <th className="py-2.5 px-3 font-mono">Incomplete / Missing</th>
                <th className="py-2.5 pl-3 font-mono">Special (X/Y)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {streamComparisonRows.map((row) => (
                <tr key={row.key}>
                  <td className="py-2.5 pr-3 font-semibold">{row.grade}</td>
                  <td className="py-2.5 px-3">{row.stream}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{row.learnerCount}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-bold">
                    {row.averageScore !== null ? `${row.averageScore}%` : "—"}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-amber-600 dark:text-amber-400">
                    {row.incompleteCount}
                  </td>
                  <td className="py-2.5 pl-3 font-mono tabular-nums">
                    {row.specialCodeCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Submissions Approval & Return Queue */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold">Teacher Submissions &amp; Approval Queue</h3>
        <div className="divide-y divide-border/70">
          {visibleAssessments.map((asm) => {
            const approvable = canApproveSpecificSubmission(session, asm);
            const reasonVal = returnReasons[asm.id] ?? "";

            return (
              <div
                key={asm.id}
                className="py-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{asm.title}</span>
                    <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-mono uppercase">
                      {asm.submissionStatus}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {asm.className} {asm.stream} · {asm.subject} · Teacher: {asm.teacherName}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={reasonVal}
                    onChange={(e) =>
                      setReturnReasons((prev) => ({
                        ...prev,
                        [asm.id]: e.target.value,
                      }))
                    }
                    placeholder="Return note (e.g. verify missing practicals)..."
                    className="h-8 w-56 rounded-lg border border-input bg-background px-2.5 text-[11px]"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      onReturnSubmission(
                        asm.id,
                        reasonVal.trim() || "Returned for missing mark verification",
                      )
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-semibold hover:bg-muted/50"
                  >
                    <RotateCcw className="size-3.5" /> Return
                  </button>

                  <button
                    type="button"
                    disabled={!approvable || asm.submissionStatus === "approved"}
                    title={
                      !approvable
                        ? "Cannot approve your own submission"
                        : "Approve assessment submission"
                    }
                    onClick={() => onApproveSubmission(asm.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary text-primary-foreground px-3 text-[11px] font-semibold hover:bg-primary/90 disabled:opacity-40"
                  >
                    <CheckCircle2 className="size-3.5" /> Approve
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}