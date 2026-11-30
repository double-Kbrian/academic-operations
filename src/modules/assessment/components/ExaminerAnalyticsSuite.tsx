import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  BarChart2,
  ClipboardCheck,
  Download,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { ExaminerAnalyticsData } from "../types";
import {
  evaluateLearnerAssessment,
  getActiveGradingScale,
  requiresAcademicIntervention,
} from "../assessment-engine";
import {
  buildExaminerReportCsv,
  MINIMUM_AGGREGATE_GROUP_SIZE,
} from "../../../data/services/assessment-reporting";

interface ExaminerAnalyticsSuiteProps {
  data: ExaminerAnalyticsData;
}

type StakeholderAudience = "examiner_board" | "subject_leads" | "parents_community";

const ACHIEVEMENT_BUCKETS = [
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
] as const;

export function ExaminerAnalyticsSuite({ data }: ExaminerAnalyticsSuiteProps) {
  const subjects = useMemo(
    () => Array.from(new Set(data.assessments.map((a) => a.subject))).sort(),
    [data.assessments],
  );
  const streams = useMemo(
    () =>
      Array.from(
        new Set(data.learners.map((l) => `${l.className} ${l.stream}`)),
      ).sort(),
    [data.learners],
  );

  const [selectedSubject, setSelectedSubject] = useState<string>("ALL");
  const [selectedCohort, setSelectedCohort] = useState<string>("ALL");
  const [audience, setAudience] = useState<StakeholderAudience>("examiner_board");

  const scale = useMemo(
    () =>
      getActiveGradingScale(
        data,
        data.activeAcademicYear,
        data.activeTerm,
      ),
    [data],
  );

  const evaluations = useMemo(() => {
    const filteredAssessments = data.assessments.filter((asm) => {
      const cohortLabel = `${asm.className} ${asm.stream}`;
      const matchSubject =
        selectedSubject === "ALL" || asm.subject === selectedSubject;
      const matchCohort =
        selectedCohort === "ALL" || cohortLabel === selectedCohort;
      return matchSubject && matchCohort;
    });

    const rows: Array<{
      assessmentId: string;
      subject: string;
      cohort: string;
      learnerId: string;
      learnerName: string;
      admissionNo: string;
      weightedScore: number | null;
      reportingCode: string;
      isComplete: boolean;
      specialCode: string | null;
      needsIntervention: boolean;
    }> = [];

    for (const asm of filteredAssessments) {
      const cohortLearners = data.learners.filter(
        (l) => `${l.className} ${l.stream}` === `${asm.className} ${asm.stream}`,
      );
      for (const learner of cohortLearners) {
        const sum = evaluateLearnerAssessment(learner, asm, data.marks, scale);
        const evLevels = data.evidenceRecords
          .filter((ev) => ev.learnerId === learner.id && ev.subject === asm.subject)
          .map((ev) => ev.attainment);

        rows.push({
          assessmentId: asm.id,
          subject: asm.subject,
          cohort: `${asm.className} ${asm.stream}`,
          learnerId: learner.id,
          learnerName: learner.fullName,
          admissionNo: learner.admissionNo,
          weightedScore: sum.weightedScore,
          reportingCode: sum.reportingCode,
          isComplete: sum.isComplete,
          specialCode: sum.specialCode,
          needsIntervention: requiresAcademicIntervention(sum.reportingCode, evLevels),
        });
      }
    }

    return rows;
  }, [data, selectedSubject, selectedCohort, scale]);

  const cohortMetrics = useMemo(() => {
    const map = new Map<
      string,
      {
        cohort: string;
        scores: number[];
        total: number;
        learnerIds: Set<string>;
        completedOrSpecial: number;
        specialCount: number;
        interventionCount: number;
      }
    >();

    for (const r of evaluations) {
      const cur = map.get(r.cohort) ?? {
        cohort: r.cohort,
        scores: [],
        total: 0,
        learnerIds: new Set<string>(),
        completedOrSpecial: 0,
        specialCount: 0,
        interventionCount: 0,
      };
      cur.total += 1;
      cur.learnerIds.add(r.learnerId);
      if (r.weightedScore !== null) cur.scores.push(r.weightedScore);
      if (r.isComplete || r.specialCode !== null) cur.completedOrSpecial += 1;
      if (r.specialCode !== null || r.reportingCode === "INC") {
        cur.specialCount += 1;
      }
      if (r.needsIntervention) cur.interventionCount += 1;
      map.set(r.cohort, cur);
    }

    return Array.from(map.values()).map((c) => ({
      cohort: c.cohort,
      meanScore:
        c.scores.length > 0
          ? Math.round((c.scores.reduce((a, b) => a + b, 0) / c.scores.length) * 10) /
            10
          : null,
      completionPct:
        c.total > 0 ? Math.round((c.completedOrSpecial / c.total) * 100) : 0,
      specialCount: c.specialCount,
      interventionCount: c.interventionCount,
      sampleSize: c.learnerIds.size,
    }));
  }, [evaluations]);

  const codeDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of ACHIEVEMENT_BUCKETS) counts[b] = 0;
    for (const r of evaluations) {
      counts[r.reportingCode] = (counts[r.reportingCode] ?? 0) + 1;
    }
    const maxVal = Math.max(1, ...Object.values(counts));
    return ACHIEVEMENT_BUCKETS.map((code) => ({
      code,
      count: counts[code] ?? 0,
      pctOfMax: Math.round(((counts[code] ?? 0) / maxVal) * 100),
      isStatus: code === "X" || code === "Y" || code === "INC",
    }));
  }, [evaluations]);

  const subjectMatrix = useMemo(() => {
    const map = new Map<
      string,
      {
        subject: string;
        scores: number[];
        total: number;
        learnerIds: Set<string>;
        completed: number;
        interventions: number;
      }
    >();

    for (const r of evaluations) {
      const cur = map.get(r.subject) ?? {
        subject: r.subject,
        scores: [],
        total: 0,
        learnerIds: new Set<string>(),
        completed: 0,
        interventions: 0,
      };
      cur.total += 1;
      cur.learnerIds.add(r.learnerId);
      if (r.weightedScore !== null) cur.scores.push(r.weightedScore);
      if (r.isComplete || r.specialCode !== null) cur.completed += 1;
      if (r.needsIntervention) cur.interventions += 1;
      map.set(r.subject, cur);
    }

    return Array.from(map.values()).map((s) => ({
      subject: s.subject,
      meanScore:
        s.scores.length > 0
          ? Math.round((s.scores.reduce((a, b) => a + b, 0) / s.scores.length) * 10) /
            10
          : null,
      completionRate:
        s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0,
      interventions: s.interventions,
      learnerCount: s.learnerIds.size,
      records: s.total,
    }));
  }, [evaluations]);

  const overallMean = useMemo(() => {
    const allScores = evaluations
      .map((e) => e.weightedScore)
      .filter((v): v is number => v !== null);
    if (allScores.length === 0) return null;
    return (
      Math.round((allScores.reduce((a, b) => a + b, 0) / allScores.length) * 10) /
      10
    );
  }, [evaluations]);

  const overallCompletion = useMemo(() => {
    if (evaluations.length === 0) return 0;
    const done = evaluations.filter(
      (e) => e.isComplete || e.specialCode !== null,
    ).length;
    return Math.round((done / evaluations.length) * 100);
  }, [evaluations]);

  const isCommunityAudience = audience === "parents_community";
  const visibleSubjectMatrix = isCommunityAudience
    ? subjectMatrix.filter(
        (row) => row.learnerCount >= MINIMUM_AGGREGATE_GROUP_SIZE,
      )
    : subjectMatrix;

  function handleExportSummaryCsv() {
    const csv = buildExaminerReportCsv(audience, evaluations, subjectMatrix);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${audience === "examiner_board" ? "examiner" : "aggregate"}-analytics-${data.activeAcademicYear}-${data.activeTerm}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header & Examiner Controls */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <BarChart2 className="size-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold">
                  Examiner Analytics &amp; Stakeholder Reporting Suite
                </h2>
                <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-semibold">
                  Illustrative Sample Boundaries · Configurable Scale
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {data.schoolName} · {data.activeAcademicYear} · {data.activeTerm} · Active Scale: {scale.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportSummaryCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 text-xs font-semibold hover:bg-primary/90 self-start lg:self-auto"
          >
            <Download className="size-4" /> Export {audience === "examiner_board" ? "Examiner" : "Aggregate"} CSV
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="space-y-1">
            <label htmlFor="ex-subject-filter" className="text-xs font-semibold">
              Subject Filter
            </label>
            <select
              id="ex-subject-filter"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              disabled={isCommunityAudience}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              <option value="ALL">All Subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="ex-cohort-filter" className="text-xs font-semibold">
              Class &amp; Stream Filter
            </label>
            <select
              id="ex-cohort-filter"
              value={selectedCohort}
              onChange={(e) => setSelectedCohort(e.target.value)}
              disabled={isCommunityAudience}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              <option value="ALL">All Classes &amp; Streams</option>
              {streams.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="ex-audience" className="text-xs font-semibold">
              Stakeholder Briefing Lens
            </label>
            <select
              id="ex-audience"
              value={audience}
              onChange={(e) => {
                const nextAudience = e.target.value as StakeholderAudience;
                setAudience(nextAudience);
                if (nextAudience === "parents_community") {
                  setSelectedSubject("ALL");
                  setSelectedCohort("ALL");
                }
              }}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              <option value="examiner_board">Examinations Board &amp; Principal</option>
              <option value="subject_leads">Heads of Department &amp; Teachers</option>
              <option value="parents_community">Parents, Guardians &amp; BoM</option>
            </select>
            <p className="text-[11px] text-muted-foreground" role="note">
              Demo presentation only; this lens does not enforce data access.
            </p>
          </div>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] text-muted-foreground">Evaluated Entries</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
            {evaluations.length}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Learner × assessment records
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] text-muted-foreground">Mean Numerical Score</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums">
            {overallMean !== null ? `${overallMean}%` : "—"}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Excludes missing &amp; X/Y/INC statuses
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] text-muted-foreground">Mark Completion Rate</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {overallCompletion}%
          </div>
          <div className="text-[11px] text-muted-foreground">
            Complete or status-coded items
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-[11px] text-muted-foreground">Support &amp; Review Flags</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {evaluations.filter((e) => e.needsIntervention).length}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Requires targeted follow-up
          </div>
        </div>
      </div>

      {/* Charts Grid: Cohort Mean Chart + Achievement Code Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* 1. Cohort Comparison Bar Chart */}
        <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Users className="size-4 text-primary" /> Stream &amp; Class Mean Comparison
            </h3>
            <span className="text-[11px] font-mono text-muted-foreground">0–100%</span>
          </div>

          <div className="space-y-3">
            {isCommunityAudience ? (
              <p className="text-xs text-muted-foreground">
                Class and stream comparisons are hidden in the community summary.
              </p>
            ) : cohortMetrics.map((cm) => (
              <div key={cm.cohort} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{cm.cohort}</span>
                  <span className="font-mono tabular-nums">
                    <strong>{cm.meanScore !== null ? `${cm.meanScore}%` : "N/A"}</strong>{" "}
                    <span className="text-muted-foreground">
                      · {cm.completionPct}% done · {cm.interventionCount} flags
                    </span>
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${cm.meanScore ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Achievement Code & Non-Numeric Status Breakdown */}
        <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Award className="size-4 text-primary" /> Achievement Codes &amp; Statuses
            </h3>
            <span className="text-[11px] text-muted-foreground">
              EE1–BE2 + X / Y / INC
            </span>
          </div>

          {isCommunityAudience ? (
            <p className="text-xs text-muted-foreground">
              Detailed achievement-code counts are hidden in the community summary.
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {codeDistribution.map((item) => (
              <div
                key={item.code}
                className={`rounded-xl border p-2.5 space-y-1.5 ${
                  item.isStatus
                    ? "border-amber-500/35 bg-amber-500/10"
                    : "border-border/80 bg-muted/20"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono font-bold">
                  <span>{item.code}</span>
                  <span className="text-primary">{item.count}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-background overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.isStatus ? "bg-amber-500" : "bg-primary"
                    }`}
                    style={{ width: `${item.pctOfMax}%` }}
                  />
                </div>
              </div>
              ))}
            </div>
          )}

          <p className="text-[11px] text-muted-foreground">
            Non-numeric status codes (<strong>X</strong>, <strong>Y</strong>, and <strong>INC</strong>) are reported separately and never converted to zero.
          </p>
        </section>
      </div>

      {/* 3. Subject Readiness & Intervention Heatmap Table */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <ClipboardCheck className="size-4 text-primary" /> Subject Assessment Readiness &amp; Performance Matrix
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] text-muted-foreground">
                <th className="py-2.5 pr-3">Subject</th>
                <th className="py-2.5 px-3 font-mono">Mean %</th>
                <th className="py-2.5 px-3 font-mono">Completion</th>
                <th className="py-2.5 px-3 font-mono">Support Flags</th>
                <th className="py-2.5 pl-3">Readiness Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {visibleSubjectMatrix.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-muted-foreground">
                    No subject aggregate meets the minimum group size of five.
                  </td>
                </tr>
              ) : visibleSubjectMatrix.map((row) => {
                const heatTone =
                  row.completionRate >= 90 && row.interventions === 0
                    ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                    : row.completionRate >= 70
                      ? "bg-sky-500/15 text-sky-800 dark:text-sky-300"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300";

                return (
                  <tr key={row.subject} className="hover:bg-muted/20">
                    <td className="py-2.5 pr-3 font-semibold">{row.subject}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums font-bold">
                      {row.meanScore !== null ? `${row.meanScore}%` : "—"}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums">
                      {row.completionRate}%
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums">
                      {row.interventions > 0 ? (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                          <AlertTriangle className="size-3.5" /> {row.interventions}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">0</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${heatTone}`}
                      >
                        {row.completionRate >= 90 && row.interventions === 0
                          ? "Audit Ready"
                          : row.completionRate >= 70
                            ? "In Progress"
                            : "Needs Mark Follow-Up"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Stakeholder Briefing Panel */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold">
          <ShieldCheck className="size-4 text-primary" />
          <span>
            Stakeholder Briefing:{" "}
            {audience === "examiner_board"
              ? "Examinations Board & School Leadership"
              : audience === "subject_leads"
                ? "Subject Departments & Class Teachers"
                : "Parents, Guardians & Board of Management"}
          </span>
        </div>

        {audience === "examiner_board" && (
          <p className="text-xs text-muted-foreground leading-relaxed">
            Overall mark completion stands at <strong>{overallCompletion}%</strong> with a numerical mean of{" "}
            <strong>{overallMean !== null ? `${overallMean}%` : "N/A"}</strong> across{" "}
            {evaluations.length} evaluated entries. Verify remaining incomplete or status-coded records (<strong>X</strong>, <strong>Y</strong>, <strong>INC</strong>) and confirm active grading version metadata before publishing official term reports.
          </p>
        )}

        {audience === "subject_leads" && (
          <p className="text-xs text-muted-foreground leading-relaxed">
            Review subjects where mark completion is below 90% or support flags are elevated. Pair numerical performance review with competency observation logs so targeted academic support addresses both skill gaps and missing tasks without penalizing unentered items as zero.
          </p>
        )}

        {audience === "parents_community" && (
          <p className="text-xs text-muted-foreground leading-relaxed">
            Term reporting highlights both subject learning progress and competency evidence across {data.schoolName}. Status codes such as <strong>X</strong> or <strong>Y</strong> indicate special non-numeric reporting conditions rather than a zero score, and learners flagged for support receive structured guidance rather than a single static label.
          </p>
        )}
      </section>
    </div>
  );
}