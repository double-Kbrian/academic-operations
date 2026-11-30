import { useMemo, useState } from "react";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Filter,
  Layers,
  RotateCcw,
  Users,
} from "lucide-react";
import type {
  AssessmentDefinition,
  AssessmentStoreState,
  ReportingCode,
} from "../types";
import {
  evaluateLearnerAssessment,
  getActiveGradingScale,
  requiresAcademicIntervention,
} from "../assessment-engine";

interface AssessmentLandingDashboardProps {
  store: AssessmentStoreState;
  onOpenMarksEntry: (assessmentId: string) => void;
  onOpenReviewQueue: () => void;
}

const REPORTING_CODES_ORDER: ReportingCode[] = [
  "EE1",
  "EE2",
  "ME1",
  "ME2",
  "AE1",
  "AE2",
  "BE1",
  "BE2",
  "X",
  "Y",
  "INC",
];

export function AssessmentLandingDashboard({
  store,
  onOpenMarksEntry,
  onOpenReviewQueue,
}: AssessmentLandingDashboardProps) {
  const [academicYear, setAcademicYear] = useState<string>(store.activeAcademicYear);
  const [term, setTerm] = useState<string>(store.activeTerm);
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [streamFilter, setStreamFilter] = useState<string>("ALL");
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");
  const [periodFilter, setPeriodFilter] = useState<string>("ALL");

  const filterOptions = useMemo(() => {
    const years = Array.from(
      new Set([store.activeAcademicYear, ...store.assessments.map((a) => a.academicYear)]),
    ).filter(Boolean);
    const terms = Array.from(
      new Set([store.activeTerm, ...store.assessments.map((a) => a.term)]),
    ).filter(Boolean);
    const grades = Array.from(new Set(store.learners.map((l) => l.grade))).sort();
    const classes = Array.from(new Set(store.learners.map((l) => l.className))).sort();
    const streams = Array.from(new Set(store.learners.map((l) => l.stream))).sort();
    const subjects = Array.from(
      new Set([
        ...store.assignments.map((a) => a.subject),
        ...store.assessments.map((a) => a.subject),
      ]),
    ).sort();
    return { years, terms, grades, classes, streams, subjects };
  }, [store]);

  const filteredAssessments = useMemo(() => {
    return store.assessments.filter((asm) => {
      if (academicYear !== "ALL" && asm.academicYear !== academicYear) return false;
      if (term !== "ALL" && asm.term !== term) return false;
      if (gradeFilter !== "ALL" && asm.grade !== gradeFilter) return false;
      if (classFilter !== "ALL" && asm.className !== classFilter) return false;
      if (streamFilter !== "ALL" && asm.stream !== streamFilter) return false;
      if (subjectFilter !== "ALL" && asm.subject !== subjectFilter) return false;
      if (periodFilter !== "ALL" && asm.periodId !== periodFilter) return false;
      return true;
    });
  }, [
    store.assessments,
    academicYear,
    term,
    gradeFilter,
    classFilter,
    streamFilter,
    subjectFilter,
    periodFilter,
  ]);

  const filteredLearners = useMemo(() => {
    return store.learners.filter((l) => {
      if (gradeFilter !== "ALL" && l.grade !== gradeFilter) return false;
      if (classFilter !== "ALL" && l.className !== classFilter) return false;
      if (streamFilter !== "ALL" && l.stream !== streamFilter) return false;
      return true;
    });
  }, [store.learners, gradeFilter, classFilter, streamFilter]);

  const analytics = useMemo(() => {
    const scale = getActiveGradingScale(
      store,
      academicYear === "ALL" ? undefined : academicYear,
      term === "ALL" ? undefined : term,
    );

    const distribution: Record<ReportingCode, number> = {
      EE1: 0,
      EE2: 0,
      ME1: 0,
      ME2: 0,
      AE1: 0,
      AE2: 0,
      BE1: 0,
      BE2: 0,
      X: 0,
      Y: 0,
      INC: 0,
    };

    const assessedLearnerIds = new Set<string>();
    const interventionLearnerIds = new Set<string>();
    let totalEvaluations = 0;
    let completedEvaluations = 0;

    for (const asm of filteredAssessments) {
      const cohort = filteredLearners.filter(
        (l) => l.className === asm.className && l.stream === asm.stream,
      );
      for (const learner of cohort) {
        const summary = evaluateLearnerAssessment(learner, asm, store.marks, scale);
        totalEvaluations += 1;
        if (summary.isComplete || summary.specialCode !== null) {
          completedEvaluations += 1;
        }
        const hasAnyMark = store.marks.some(
          (m) =>
            m.assessmentId === asm.id &&
            m.learnerId === learner.id &&
            (m.rawScore !== null || m.specialCode !== undefined),
        );
        if (hasAnyMark) {
          assessedLearnerIds.add(learner.id);
        }
        distribution[summary.reportingCode] += 1;

        const learnerEv = store.evidenceRecords
          .filter((ev) => ev.learnerId === learner.id && ev.subject === asm.subject)
          .map((ev) => ev.attainment);
        if (requiresAcademicIntervention(summary.reportingCode, learnerEv)) {
          interventionLearnerIds.add(learner.id);
        }
      }
    }

    const completionRate =
      totalEvaluations > 0
        ? Math.round((completedEvaluations / totalEvaluations) * 100)
        : 0;

    const pendingApprovals = filteredAssessments.filter(
      (a) => a.submissionStatus === "submitted",
    );

    const recentSubmissions = [...filteredAssessments]
      .filter((a) => a.submittedAt || a.submissionStatus !== "draft")
      .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""))
      .slice(0, 6);

    const byApproach = new Map<string, number>();
    for (const asm of filteredAssessments) {
      for (const act of asm.activities) {
        const label = act.approach.replace("_", " ");
        byApproach.set(label, (byApproach.get(label) ?? 0) + 1);
      }
    }

    return {
      scale,
      totalLearnersAssessed: assessedLearnerIds.size,
      totalAssessmentsConducted: filteredAssessments.length,
      completionRate,
      activeClassesCount: new Set(filteredLearners.map((l) => `${l.className}-${l.stream}`)).size,
      activeSubjectsCount: new Set(filteredAssessments.map((a) => a.subject)).size,
      interventionCount: interventionLearnerIds.size,
      distribution,
      pendingApprovals,
      recentSubmissions,
      approachBreakdown: Array.from(byApproach.entries()),
    };
  }, [store, academicYear, term, filteredAssessments, filteredLearners]);

  function resetFilters() {
    setAcademicYear(store.activeAcademicYear);
    setTerm(store.activeTerm);
    setGradeFilter("ALL");
    setClassFilter("ALL");
    setStreamFilter("ALL");
    setSubjectFilter("ALL");
    setPeriodFilter("ALL");
  }

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold">
            <Filter className="size-4 text-primary" />
            <span>Assessment Analytics Filters</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
              {analytics.scale.isIllustrativeDefault
                ? "Illustrative Grading Boundaries"
                : analytics.scale.name}
            </span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-semibold hover:bg-muted/50"
          >
            <RotateCcw className="size-3" /> Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          <select
            aria-label="Academic Year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
          >
            <option value="ALL">All Years</option>
            {filterOptions.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            aria-label="Term"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
          >
            <option value="ALL">All Terms</option>
            {filterOptions.terms.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Grade"
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
          >
            <option value="ALL">All Grades</option>
            {filterOptions.grades.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
          >
            <option value="ALL">All Classes</option>
            {filterOptions.classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Stream"
            value={streamFilter}
            onChange={(e) => setStreamFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
          >
            <option value="ALL">All Streams</option>
            {filterOptions.streams.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
          >
            <option value="ALL">All Subjects</option>
            {filterOptions.subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          <select
            aria-label="Assessment Period"
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
          >
            <option value="ALL">All Periods</option>
            {store.periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            <Users className="size-3.5 text-primary" /> Learners Assessed
          </div>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums">
            {analytics.totalLearnersAssessed}
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            of {filteredLearners.length} in cohort
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            <ClipboardCheck className="size-3.5 text-primary" /> Assessments
          </div>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums">
            {analytics.totalAssessmentsConducted}
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            Continuous &amp; structured tasks
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5 text-emerald-600" /> Completion Rate
          </div>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums">
            {analytics.completionRate}%
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${analytics.completionRate}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            <Layers className="size-3.5 text-primary" /> Active Streams
          </div>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums">
            {analytics.activeClassesCount}
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            Across {analytics.activeSubjectsCount} subject(s)
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            <AlertCircle className="size-3.5 text-amber-500" /> Needs Support
          </div>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {analytics.interventionCount}
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            Competency / score flags
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenReviewQueue}
          className="rounded-2xl border border-border bg-card hover:bg-muted/30 p-4 text-left transition-colors"
        >
          <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            <Clock className="size-3.5 text-primary" /> Pending Approvals
          </div>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums">
            {analytics.pendingApprovals.length}
          </div>
          <div className="mt-0.5 text-[10px] font-semibold text-primary">
            Open review queue →
          </div>
        </button>
      </section>

      {/* Achievement Distribution & Activity Trends */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Award className="size-4 text-primary" /> Achievement &amp; Status Distribution
              </h3>
              <p className="text-xs text-muted-foreground">
                EE1–BE2 levels plus status codes X, Y, and INC (incomplete records are never coerced to zero).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-11 gap-2">
            {REPORTING_CODES_ORDER.map((code) => {
              const count = analytics.distribution[code];
              const isSpecial = code === "X" || code === "Y" || code === "INC";
              return (
                <div
                  key={code}
                  className={`rounded-xl border p-2.5 text-center ${
                    isSpecial
                      ? "border-amber-500/30 bg-amber-500/5"
                      : "border-border/80 bg-muted/20"
                  }`}
                >
                  <div className="text-[11px] font-mono font-bold">{code}</div>
                  <div className="mt-1 text-base font-bold font-mono tabular-nums">
                    {count}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Assessment Activity Mix</h3>
          <p className="text-xs text-muted-foreground">
            Activities across filtered continuous &amp; structured assessments.
          </p>
          <div className="space-y-2.5 pt-1">
            {analytics.approachBreakdown.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No assessment activities match the current filter selection.
              </p>
            ) : (
              analytics.approachBreakdown.map(([approachName, count]) => (
                <div key={approachName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="capitalize font-medium">{approachName}</span>
                    <span className="font-mono font-bold tabular-nums">{count}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (count /
                              Math.max(
                                1,
                                analytics.approachBreakdown.reduce((s, [, c]) => s + c, 0),
                              )) *
                              100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Recent Submissions & Pending Approvals */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Recent Assessment Submissions</h3>
          <div className="divide-y divide-border/70">
            {analytics.recentSubmissions.length === 0 ? (
              <p className="py-4 text-xs text-muted-foreground">
                No submissions recorded for the selected filters.
              </p>
            ) : (
              analytics.recentSubmissions.map((asm: AssessmentDefinition) => (
                <div
                  key={asm.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{asm.title}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {asm.className} {asm.stream} · {asm.subject} · {asm.teacherName}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[10px] font-mono uppercase">
                      {asm.submissionStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenMarksEntry(asm.id)}
                      className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold hover:bg-muted/50"
                    >
                      Open
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Pending Exam Officer Approvals</h3>
          <div className="divide-y divide-border/70">
            {analytics.pendingApprovals.length === 0 ? (
              <p className="py-4 text-xs text-muted-foreground">
                No submitted assessments awaiting approval under the current filter.
              </p>
            ) : (
              analytics.pendingApprovals.map((asm) => (
                <div
                  key={asm.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{asm.title}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {asm.className} {asm.stream} · {asm.subject} · Due {asm.dueDate}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenReviewQueue}
                    className="rounded-lg bg-primary text-primary-foreground px-2.5 py-1 text-[11px] font-semibold hover:bg-primary/90 shrink-0"
                  >
                    Review
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}