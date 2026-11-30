import { useMemo } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileEdit,
  Layers,
  Lock,
} from "lucide-react";
import type { AssessmentStoreState } from "../types";
import {
  getPermittedAssessments,
  getPermittedAssignments,
  getPermittedLearners,
  type AssessmentSessionContext,
} from "../access-control";
import {
  evaluateLearnerAssessment,
  getActiveGradingScale,
} from "../assessment-engine";

interface TeacherAssessmentDashboardProps {
  store: AssessmentStoreState;
  session: AssessmentSessionContext;
  onSelectAssessmentForEntry: (assessmentId: string) => void;
}

export function TeacherAssessmentDashboard({
  store,
  session,
  onSelectAssessmentForEntry,
}: TeacherAssessmentDashboardProps) {
  const assignments = useMemo(
    () => getPermittedAssignments(store, session),
    [store, session],
  );

  const assessments = useMemo(
    () => getPermittedAssessments(store, session),
    [store, session],
  );

  const learners = useMemo(
    () => getPermittedLearners(store, session),
    [store, session],
  );

  const scale = useMemo(
    () => getActiveGradingScale(store, store.activeAcademicYear, store.activeTerm),
    [store],
  );

  const stats = useMemo(() => {
    const draftCount = assessments.filter((a) => a.submissionStatus === "draft" || a.submissionStatus === "returned").length;
    const submittedCount = assessments.filter((a) => a.submissionStatus === "submitted").length;
    const approvedCount = assessments.filter((a) => a.submissionStatus === "approved").length;

    let totalCells = 0;
    let completedCells = 0;
    for (const asm of assessments) {
      const cohort = learners.filter(
        (l) => l.className === asm.className && l.stream === asm.stream,
      );
      for (const learner of cohort) {
        const res = evaluateLearnerAssessment(learner, asm, store.marks, scale);
        totalCells += 1;
        if (res.isComplete || res.specialCode !== null) completedCells += 1;
      }
    }

    const completionPct =
      totalCells > 0 ? Math.round((completedCells / totalCells) * 100) : 0;

    return {
      assignedClasses: Array.from(new Set(assignments.map((a) => a.className))),
      assignedStreams: Array.from(
        new Set(assignments.map((a) => `${a.className} ${a.stream}`)),
      ),
      assignedSubjects: Array.from(new Set(assignments.map((a) => a.subject))),
      draftCount,
      submittedCount,
      approvedCount,
      completionPct,
    };
  }, [assignments, assessments, learners, store.marks, scale]);

  return (
    <div className="space-y-6">
      {/* Scope & Isolation Banner */}
      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold flex items-center gap-1.5">
            <Lock className="size-3.5 text-primary" />
            <span>Teacher Scope: {session.userName}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Showing only your assigned classes, streams, and subjects ({store.activeAcademicYear} ·{" "}
            {store.activeTerm}). Unassigned classes and other teachers&apos; records are hidden.
          </p>
        </div>
        <div className="text-xs font-mono bg-muted/50 px-3 py-1.5 rounded-xl border border-border/70">
          Completion: <strong className="tabular-nums">{stats.completionPct}%</strong>
        </div>
      </div>

      {/* Assigned Scope Summary */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
          <div className="text-xs font-bold flex items-center gap-1.5 text-muted-foreground">
            <Layers className="size-3.5 text-primary" /> Assigned Classes &amp; Streams
          </div>
          <div className="flex flex-wrap gap-1.5">
            {stats.assignedStreams.length === 0 ? (
              <span className="text-xs text-muted-foreground">No streams assigned</span>
            ) : (
              stats.assignedStreams.map((st) => (
                <span
                  key={st}
                  className="rounded-lg border border-border bg-muted/30 px-2.5 py-1 text-xs font-semibold"
                >
                  {st}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
          <div className="text-xs font-bold flex items-center gap-1.5 text-muted-foreground">
            <BookOpen className="size-3.5 text-primary" /> Assigned Subjects
          </div>
          <div className="flex flex-wrap gap-1.5">
            {stats.assignedSubjects.length === 0 ? (
              <span className="text-xs text-muted-foreground">No subjects assigned</span>
            ) : (
              stats.assignedSubjects.map((subj) => (
                <span
                  key={subj}
                  className="rounded-lg border border-border bg-muted/30 px-2.5 py-1 text-xs font-semibold"
                >
                  {subj}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-muted/25 p-2">
            <div className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
              <FileEdit className="size-3" /> Draft/Ret
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums">
              {stats.draftCount}
            </div>
          </div>
          <div className="rounded-xl bg-muted/25 p-2">
            <div className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
              <Clock className="size-3" /> Submitted
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums">
              {stats.submittedCount}
            </div>
          </div>
          <div className="rounded-xl bg-muted/25 p-2">
            <div className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
              <CheckCircle2 className="size-3 text-emerald-600" /> Approved
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums">
              {stats.approvedCount}
            </div>
          </div>
        </div>
      </section>

      {/* Permitted Assessments & Submission History */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold">Assigned Assessments &amp; Submission History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] text-muted-foreground">
                <th className="py-2.5 pr-3">Assessment</th>
                <th className="py-2.5 px-3">Class &amp; Stream</th>
                <th className="py-2.5 px-3">Subject</th>
                <th className="py-2.5 px-3">Activities</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {assessments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-muted-foreground">
                    No assessments assigned to this teacher profile.
                  </td>
                </tr>
              ) : (
                assessments.map((asm) => (
                  <tr key={asm.id} className="hover:bg-muted/20">
                    <td className="py-3 pr-3">
                      <div className="font-semibold">{asm.title}</div>
                      {asm.returnReason && (
                        <div className="text-[11px] text-amber-600 dark:text-amber-400">
                          Returned: {asm.returnReason}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 font-medium">
                      {asm.className} {asm.stream}
                    </td>
                    <td className="py-3 px-3">{asm.subject}</td>
                    <td className="py-3 px-3 font-mono text-[11px]">
                      {asm.activities.map((act) => `${act.name} (${act.weight}%)`).join(", ")}
                    </td>
                    <td className="py-3 px-3">
                      <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[10px] font-mono uppercase">
                        {asm.submissionStatus}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectAssessmentForEntry(asm.id)}
                        className="rounded-xl bg-primary text-primary-foreground px-3 py-1.5 text-[11px] font-semibold hover:bg-primary/90"
                      >
                        Enter / View Marks
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}