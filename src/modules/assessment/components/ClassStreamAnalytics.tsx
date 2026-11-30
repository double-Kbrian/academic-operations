import { useMemo, useState } from "react";
import { AlertTriangle, BarChart3, Layers, Users } from "lucide-react";
import type { AssessmentStoreState } from "../types";
import {
  evaluateLearnerAssessment,
  getActiveGradingScale,
  requiresAcademicIntervention,
} from "../assessment-engine";

interface ClassStreamAnalyticsProps {
  store: AssessmentStoreState;
}

export function ClassStreamAnalytics({ store }: ClassStreamAnalyticsProps) {
  const grades = useMemo(
    () => Array.from(new Set(store.learners.map((l) => l.grade))).sort(),
    [store.learners],
  );
  const streams = useMemo(
    () => Array.from(new Set(store.learners.map((l) => l.stream))).sort(),
    [store.learners],
  );

  const [selectedGrade, setSelectedGrade] = useState<string>(
    grades.includes("Grade 10") ? "Grade 10" : grades[0] ?? "ALL",
  );
  const [selectedStream, setSelectedStream] = useState<string>("ALL");

  const scale = useMemo(
    () => getActiveGradingScale(store, store.activeAcademicYear, store.activeTerm),
    [store],
  );

  const streamRows = useMemo(() => {
    const cohorts = new Map<
      string,
      {
        key: string;
        grade: string;
        className: string;
        stream: string;
        learners: typeof store.learners;
      }
    >();

    for (const learner of store.learners) {
      if (selectedGrade !== "ALL" && learner.grade !== selectedGrade) continue;
      if (selectedStream !== "ALL" && learner.stream !== selectedStream) continue;
      const key = `${learner.className}::${learner.stream}`;
      const existing = cohorts.get(key) ?? {
        key,
        grade: learner.grade,
        className: learner.className,
        stream: learner.stream,
        learners: [],
      };
      existing.learners.push(learner);
      cohorts.set(key, existing);
    }

    return Array.from(cohorts.values()).map((cohort) => {
      const relevantAssessments = store.assessments.filter(
        (a) => a.className === cohort.className && a.stream === cohort.stream,
      );

      const scores: number[] = [];
      let completedCount = 0;
      let totalCount = 0;
      const interventionIds = new Set<string>();
      const codeCounts: Record<string, number> = {};

      for (const asm of relevantAssessments) {
        for (const learner of cohort.learners) {
          const sum = evaluateLearnerAssessment(learner, asm, store.marks, scale);
          totalCount += 1;
          if (sum.isComplete || sum.specialCode !== null) completedCount += 1;
          if (sum.weightedScore !== null) scores.push(sum.weightedScore);
          codeCounts[sum.reportingCode] = (codeCounts[sum.reportingCode] ?? 0) + 1;

          const evLevels = store.evidenceRecords
            .filter((ev) => ev.learnerId === learner.id && ev.subject === asm.subject)
            .map((ev) => ev.attainment);
          if (requiresAcademicIntervention(sum.reportingCode, evLevels)) {
            interventionIds.add(learner.id);
          }
        }
      }

      const avg =
        scores.length > 0
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
          : null;
      const highest = scores.length > 0 ? Math.max(...scores) : null;
      const lowest = scores.length > 0 ? Math.min(...scores) : null;
      const completionRate =
        totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

      return {
        ...cohort,
        learnerCount: cohort.learners.length,
        assessmentCount: relevantAssessments.length,
        averageScore: avg,
        highestScore: highest,
        lowestScore: lowest,
        completionRate,
        interventionCount: interventionIds.size,
        codeCounts,
      };
    });
  }, [store, selectedGrade, selectedStream, scale]);

  const gradeComparison = useMemo(() => {
    const byGrade = new Map<
      string,
      { grade: string; learners: number; scores: number[]; interventions: number }
    >();
    for (const row of streamRows) {
      const cur = byGrade.get(row.grade) ?? {
        grade: row.grade,
        learners: 0,
        scores: [],
        interventions: 0,
      };
      cur.learners += row.learnerCount;
      if (row.averageScore !== null) cur.scores.push(row.averageScore);
      cur.interventions += row.interventionCount;
      byGrade.set(row.grade, cur);
    }
    return Array.from(byGrade.values()).map((g) => ({
      grade: g.grade,
      learners: g.learners,
      avgScore:
        g.scores.length > 0
          ? Math.round((g.scores.reduce((a, b) => a + b, 0) / g.scores.length) * 10) /
            10
          : null,
      interventions: g.interventions,
    }));
  }, [streamRows]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="size-5 text-primary shrink-0" />
          <div>
            <h2 className="text-sm font-bold">Class &amp; Stream Performance Analytics</h2>
            <p className="text-xs text-muted-foreground">
              Compare streams within a grade (e.g., Grade 10 East vs. West vs. North) and inspect completion and support needs.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Select Grade for Comparison"
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value)}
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
            aria-label="Select Stream for Comparison"
            value={selectedStream}
            onChange={(e) => setSelectedStream(e.target.value)}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
          >
            <option value="ALL">All Streams</option>
            {streams.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stream Comparison Table */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <Layers className="size-4 text-primary" /> Stream Comparison Breakdown
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] text-muted-foreground">
                <th className="py-2.5 pr-3">Class &amp; Stream</th>
                <th className="py-2.5 px-3 font-mono">Learners</th>
                <th className="py-2.5 px-3 font-mono">Mean %</th>
                <th className="py-2.5 px-3 font-mono">High / Low</th>
                <th className="py-2.5 px-3 font-mono">Completion</th>
                <th className="py-2.5 px-3 font-mono">Support Flags</th>
                <th className="py-2.5 pl-3">Top Codes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {streamRows.map((row) => {
                const topCodes = Object.entries(row.codeCounts)
                  .filter(([, c]) => c > 0)
                  .map(([code, c]) => `${code}:${c}`)
                  .join(" · ");

                return (
                  <tr key={row.key} className="hover:bg-muted/20">
                    <td className="py-3 pr-3 font-semibold">
                      {row.className} {row.stream}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Users className="size-3 text-muted-foreground" />
                        {row.learnerCount}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums font-bold">
                      {row.averageScore !== null ? `${row.averageScore}%` : "—"}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      {row.highestScore !== null && row.lowestScore !== null
                        ? `${row.highestScore}% / ${row.lowestScore}%`
                        : "—"}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      {row.completionRate}%
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      {row.interventionCount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                          <AlertTriangle className="size-3.5" />
                          {row.interventionCount}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">0</span>
                      )}
                    </td>
                    <td className="py-3 pl-3 font-mono text-[11px] text-muted-foreground">
                      {topCodes || "No evaluated records"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cross-Grade Summary */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold">Grade-Level Rollup</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {gradeComparison.map((g) => (
            <div
              key={g.grade}
              className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-1"
            >
              <div className="text-xs font-bold">{g.grade}</div>
              <div className="text-lg font-bold font-mono tabular-nums">
                {g.avgScore !== null ? `${g.avgScore}%` : "No marks yet"}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {g.learners} learners · {g.interventions} support flag(s)
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}