import { useMemo, useState } from "react";
import { ExternalLink, FileText, User } from "lucide-react";
import type { AssessmentStoreState } from "../types";
import {
  getPermittedLearners,
  type AssessmentSessionContext,
} from "../access-control";
import {
  evaluateLearnerAssessment,
  getActiveGradingScale,
  requiresAcademicIntervention,
} from "../assessment-engine";

interface LearnerProfileAnalyticsProps {
  store: AssessmentStoreState;
  session: AssessmentSessionContext;
}

export function LearnerProfileAnalytics({
  store,
  session,
}: LearnerProfileAnalyticsProps) {
  const permittedLearners = useMemo(
    () => getPermittedLearners(store, session),
    [store, session],
  );
  const [selectedLearnerId, setSelectedLearnerId] = useState<string>(
    () => permittedLearners[0]?.id ?? "",
  );

  const learner = useMemo(
    () =>
      permittedLearners.find((l) => l.id === selectedLearnerId) ??
      permittedLearners[0] ??
      null,
    [permittedLearners, selectedLearnerId],
  );

  const scale = useMemo(
    () => getActiveGradingScale(store, store.activeAcademicYear, store.activeTerm),
    [store],
  );

  const learnerAssessments = useMemo(() => {
    if (!learner) return [];
    return store.assessments
      .filter(
        (a) => a.className === learner.className && a.stream === learner.stream,
      )
      .map((asm) => ({
        assessment: asm,
        summary: evaluateLearnerAssessment(learner, asm, store.marks, scale),
      }));
  }, [learner, store.assessments, store.marks, scale]);

  const learnerEvidence = useMemo(() => {
    if (!learner) return [];
    return store.evidenceRecords.filter((ev) => ev.learnerId === learner.id);
  }, [learner, store.evidenceRecords]);

  const needsSupport = useMemo(() => {
    return learnerAssessments.some(({ assessment, summary }) => {
      const levels = learnerEvidence
        .filter((ev) => ev.subject === assessment.subject)
        .map((ev) => ev.attainment);
      return requiresAcademicIntervention(summary.reportingCode, levels);
    });
  }, [learnerAssessments, learnerEvidence]);

  if (!learner) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-xs text-muted-foreground">
        No learners available within your current role scope.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Learner Selector & Digital Portfolio Link */}
      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <User className="size-5" />
          </div>
          <div>
            <label htmlFor="learner-profile-select" className="text-xs font-bold block">
              Learner Assessment Profile
            </label>
            <select
              id="learner-profile-select"
              value={learner.id}
              onChange={(e) => setSelectedLearnerId(e.target.value)}
              className="mt-1 h-9 rounded-xl border border-input bg-background px-3 text-xs font-semibold"
            >
              {permittedLearners.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.admissionNo} — {l.fullName} ({l.className} {l.stream})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xl border border-border bg-muted/30 px-3 py-1.5 text-xs font-mono">
            Adm: <strong>{learner.admissionNo}</strong>
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/30 px-3 py-1.5 text-xs font-semibold text-primary"
            title="Learner Digital Portfolio Reference"
          >
            <ExternalLink className="size-3.5" /> Portfolio: {learner.portfolioId}
          </span>
        </div>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] text-muted-foreground">Class &amp; Stream</div>
          <div className="mt-1 text-base font-bold">
            {learner.className} · {learner.stream}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {store.activeAcademicYear} · {store.activeTerm}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] text-muted-foreground">Logged Evidence Items</div>
          <div className="mt-1 text-base font-bold font-mono tabular-nums">
            {learnerEvidence.length}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Rubric &amp; teacher observation entries
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] text-muted-foreground">Support Status</div>
          <div className="mt-1 text-base font-bold">
            {needsSupport ? (
              <span className="text-amber-600 dark:text-amber-400">
                Targeted Support Recommended
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400">
                On Track
              </span>
            )}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Derived from achievement &amp; competency evidence
          </div>
        </div>
      </section>

      {/* Subject Performance & Achievement Codes */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold">Subject Assessment &amp; Achievement History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] text-muted-foreground">
                <th className="py-2.5 pr-3">Subject</th>
                <th className="py-2.5 px-3">Assessment</th>
                <th className="py-2.5 px-3 font-mono">Weighted %</th>
                <th className="py-2.5 px-3 font-mono">Code</th>
                <th className="py-2.5 pl-3">Completeness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {learnerAssessments.map(({ assessment, summary }) => (
                <tr key={assessment.id}>
                  <td className="py-2.5 pr-3 font-semibold">{assessment.subject}</td>
                  <td className="py-2.5 px-3">{assessment.title}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-bold">
                    {summary.weightedScore !== null ? `${summary.weightedScore}%` : "—"}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-mono font-bold">
                      {summary.reportingCode}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-[11px]">
                    {summary.specialCode
                      ? `Special status ${summary.specialCode}`
                      : summary.isComplete
                        ? "Complete"
                        : `Incomplete (${summary.missingActivities.join(", ") || "Pending"})`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Competency Evidence & Teacher Observations */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <FileText className="size-4 text-primary" /> Competency Evidence &amp; Teacher Observations
        </h3>
        <div className="divide-y divide-border/70">
          {learnerEvidence.length === 0 ? (
            <p className="py-4 text-xs text-muted-foreground">
              No individual competency evidence records logged yet for {learner.fullName}.
            </p>
          ) : (
            learnerEvidence.map((ev) => (
              <div key={ev.id} className="py-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">
                    {ev.subject} · SLO {ev.sloId}
                  </span>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-mono uppercase">
                    {ev.attainment}
                  </span>
                </div>
                <p className="text-muted-foreground">{ev.rubricDescriptor}</p>
                <p className="text-[11px] font-medium">
                  Observation: &ldquo;{ev.teacherObservation}&rdquo; — {ev.recordedBy}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}