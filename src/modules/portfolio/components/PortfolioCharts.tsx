import { useState } from "react";
import type {
  AchievementCode,
  CompetencyLevel,
  CoreCompetencyItem,
  SubjectTermRecord,
} from "../types";
import { clampPercentage } from "../evidence-utils";

const ACHIEVEMENT_ORDER: AchievementCode[] = [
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

function levelToNumeric(level: CompetencyLevel): number {
  switch (level) {
    case "Exceeding":
      return 4;
    case "Meeting":
      return 3;
    case "Approaching":
      return 2;
    case "Emerging":
      return 1;
  }
}

interface TermTrajectoryChartProps {
  subject: SubjectTermRecord;
}

export function TermTrajectoryChart({ subject }: TermTrajectoryChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const points = [
    {
      label: "Term 1",
      score: subject.term1Score,
      code: subject.term1Code,
    },
    {
      label: "Term 2",
      score: subject.term2Score,
      code: subject.term2Code,
    },
    {
      label: "Term 3",
      score: subject.term3Score,
      code: subject.term3Code,
    },
  ];

  // SVG coordinate space: 420 x 190
  const width = 420;
  const height = 190;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = points.map((pt, idx) => {
    const score =
      typeof pt.score === "number" && Number.isFinite(pt.score)
        ? clampPercentage(pt.score)
        : null;
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (points.length - 1)) * plotW;
    const y =
      score !== null
        ? padTop + plotH - (score / 100) * plotH
        : null;
    return { ...pt, score, x, y, idx };
  });

  const validCoords = coords.filter(
    (c): c is typeof c & { y: number; score: number } =>
      c.y !== null && c.score !== null,
  );

  const polylinePoints = validCoords.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-[#0b192c]">
            Multi-Term Performance Trend — {subject.subject}
          </h4>
          <p className="text-[11px] text-slate-500">
            Plots recorded numerical scores (0–100). Missing or status-coded terms (X, Y, INC) are unplotted—never drawn as 0.
          </p>
        </div>
        {hoveredIdx !== null && coords[hoveredIdx] && (
          <div className="rounded-lg bg-slate-900 text-white px-2.5 py-1 text-[11px] font-mono">
            {coords[hoveredIdx].label}:{" "}
            {coords[hoveredIdx].score !== null
              ? `${coords[hoveredIdx].score}%`
              : "No numeric mark"}{" "}
            ({coords[hoveredIdx].code})
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full max-w-[520px] h-auto select-none"
          role="img"
          aria-label={`Performance over time for ${subject.subject}`}
        >
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = padTop + plotH - (tick / 100) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={tick === 0 ? undefined : "3 3"}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {validCoords.length >= 2 && (
            <polyline
              fill="none"
              stroke="#2563eb"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polylinePoints}
            />
          )}

          {coords.map((c) => {
            const isHovered = hoveredIdx === c.idx;
            return (
              <g
                key={c.label}
                onMouseEnter={() => setHoveredIdx(c.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <text
                  x={c.x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-600 text-[11px] font-semibold"
                >
                  {c.label}
                </text>

                {c.y !== null ? (
                  <>
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isHovered ? 6.5 : 4.5}
                      fill="#0891b2"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                    <text
                      x={c.x}
                      y={c.y - 10}
                      textAnchor="middle"
                      className="fill-[#0b192c] text-[10px] font-mono font-bold"
                    >
                      {c.score}% ({c.code})
                    </text>
                  </>
                ) : (
                  <text
                    x={c.x}
                    y={padTop + plotH / 2}
                    textAnchor="middle"
                    className="fill-amber-600 text-[10px] font-mono font-bold"
                  >
                    [{c.code}]
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface SubjectComparisonBarChartProps {
  subjects: SubjectTermRecord[];
  term: "term1" | "term2" | "term3";
  selectedSubject: string;
  onSelectSubject: (subjectName: string) => void;
}

export function SubjectComparisonBarChart({
  subjects,
  term,
  selectedSubject,
  onSelectSubject,
}: SubjectComparisonBarChartProps) {
  const scoreKey =
    term === "term1" ? "term1Score" : term === "term2" ? "term2Score" : "term3Score";
  const codeKey =
    term === "term1" ? "term1Code" : term === "term2" ? "term2Code" : "term3Code";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-[#0b192c]">
            Horizontal Subject Comparison ({term.replace("term", "Term ")})
          </h4>
          <p className="text-[11px] text-slate-500">
            Click any learning area bar to inspect its multi-term trend and teacher remarks.
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {subjects.map((sub) => {
          const score = sub[scoreKey];
          const code = sub[codeKey];
          const isSelected = sub.subject === selectedSubject;
          const isNonNumeric = score === null;

          return (
            <button
              key={sub.subject}
              type="button"
              onClick={() => onSelectSubject(sub.subject)}
              className={`w-full text-left rounded-xl p-2 transition-colors border ${
                isSelected
                  ? "border-[#2563eb] bg-blue-50/50"
                  : "border-transparent hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-[#0b192c]">{sub.subject}</span>
                <span className="font-mono text-[11px]">
                  {score !== null ? (
                    <strong className="text-[#0b192c]">{score}%</strong>
                  ) : (
                    <span className="text-amber-700 font-semibold">No numeric score</span>
                  )}{" "}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-[#2563eb]">
                    {code}
                  </span>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    isNonNumeric ? "bg-amber-300/70" : "bg-[#2563eb]"
                  }`}
                  style={{
                    width: `${score === null ? 12 : clampPercentage(score)}%`,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface AchievementBreakdownChartProps {
  subjects: SubjectTermRecord[];
  term: "term1" | "term2" | "term3";
}

export function AchievementBreakdownChart({
  subjects,
  term,
}: AchievementBreakdownChartProps) {
  const codeKey =
    term === "term1" ? "term1Code" : term === "term2" ? "term2Code" : "term3Code";

  const counts = ACHIEVEMENT_ORDER.reduce<Record<string, number>>((acc, code) => {
    acc[code] = 0;
    return acc;
  }, {});

  for (const s of subjects) {
    const c = s[codeKey];
    counts[c] = (counts[c] ?? 0) + 1;
  }

  const maxCount = Math.max(1, ...Object.values(counts));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <div>
        <h4 className="text-xs font-bold text-[#0b192c]">
          Achievement &amp; Status Code Breakdown ({term.replace("term", "Term ")})
        </h4>
        <p className="text-[11px] text-slate-500">
          Illustrative sample reporting scale. X and Y represent configurable non-numeric status codes; INC indicates incomplete records.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-11 gap-2">
        {ACHIEVEMENT_ORDER.map((code) => {
          const count = counts[code] ?? 0;
          const pct = Math.round((count / maxCount) * 100);
          const isStatusCode = code === "X" || code === "Y" || code === "INC";

          return (
            <div
              key={code}
              className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                isStatusCode
                  ? "border-amber-200 bg-amber-50/50"
                  : "border-slate-200 bg-slate-50/60"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#0b192c]">
                  {code}
                </span>
                <span className="font-mono text-xs font-bold text-[#2563eb]">
                  {count}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    isStatusCode ? "bg-amber-500" : "bg-[#0891b2]"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface CompetencyRadarChartProps {
  competencies: CoreCompetencyItem[];
}

export function CompetencyRadarChart({
  competencies,
}: CompetencyRadarChartProps) {
  const count = competencies.length;
  if (count === 0) return null;

  const size = 300;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 102;
  const levels = 4;

  function polarPoint(index: number, ratio: number) {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    const r = maxRadius * ratio;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  }

  const t1Polygon = competencies
    .map((c, idx) => {
      const t1Val = c.termTrend.find((t) => t.term === "T1")?.levelScore ?? 2.5;
      const p = polarPoint(idx, t1Val / levels);
      return `${p.x},${p.y}`;
    })
    .join(" ");

  const t2Polygon = competencies
    .map((c, idx) => {
      const t2Val =
        c.termTrend.find((t) => t.term === "T2")?.levelScore ??
        levelToNumeric(c.attainment);
      const p = polarPoint(idx, t2Val / levels);
      return `${p.x},${p.y}`;
    })
    .join(" ");

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-[#0b192c]">
            CBC Core Competencies Radar (T1 vs. T2 Evidence)
          </h4>
          <p className="text-[11px] text-slate-500">
            1 = Emerging · 2 = Approaching · 3 = Meeting · 4 = Exceeding (evidence-linked).
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1 text-slate-500">
            <span className="size-2.5 rounded-full bg-slate-400 inline-block" /> Term 1
          </span>
          <span className="inline-flex items-center gap-1 text-[#2563eb]">
            <span className="size-2.5 rounded-full bg-[#2563eb] inline-block" /> Term 2
          </span>
        </div>
      </div>

      <div className="flex justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full max-w-[340px] h-auto select-none"
          role="img"
          aria-label="Core competencies radar chart"
        >
          {[1, 2, 3, 4].map((ring) => {
            const ringPts = competencies
              .map((_, idx) => {
                const pt = polarPoint(idx, ring / levels);
                return `${pt.x},${pt.y}`;
              })
              .join(" ");
            return (
              <polygon
                key={ring}
                points={ringPts}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth={1}
              />
            );
          })}

          {competencies.map((c, idx) => {
            const outer = polarPoint(idx, 1);
            const labelPt = polarPoint(idx, 1.24);
            const shortName = c.name.split(" ").slice(0, 2).join(" ");
            return (
              <g key={c.id}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-slate-700 text-[9.5px] font-semibold"
                >
                  {shortName}
                </text>
              </g>
            );
          })}

          <polygon
            points={t1Polygon}
            fill="rgba(148, 163, 184, 0.22)"
            stroke="#94a3b8"
            strokeWidth={1.5}
          />
          <polygon
            points={t2Polygon}
            fill="rgba(37, 99, 235, 0.22)"
            stroke="#2563eb"
            strokeWidth={2}
          />
        </svg>
      </div>
    </div>
  );
}

interface CompetencyHeatmapProps {
  competencies: CoreCompetencyItem[];
  selectedCompetencyId: string;
  onSelectCompetency: (id: string) => void;
}

function cellHeatClasses(score: number): string {
  if (score >= 3.75) return "bg-[#0b192c] text-white";
  if (score >= 3.25) return "bg-[#2563eb] text-white";
  if (score >= 2.5) return "bg-cyan-100 text-cyan-950";
  return "bg-amber-100 text-amber-950";
}

export function CompetencyHeatmap({
  competencies,
  selectedCompetencyId,
  onSelectCompetency,
}: CompetencyHeatmapProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <div>
        <h4 className="text-xs font-bold text-[#0b192c]">
          Competency Progression &amp; Evidence Heatmap
        </h4>
        <p className="text-[11px] text-slate-500">
          Click a competency row to inspect its rubric attainment, evidence count, and teacher feedback.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-2 pr-3">Competency</th>
              <th className="py-2 px-2 text-center font-mono">T1</th>
              <th className="py-2 px-2 text-center font-mono">T2</th>
              <th className="py-2 px-2 text-center font-mono">Evidence</th>
              <th className="py-2 pl-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {competencies.map((cmp) => {
              const t1 = cmp.termTrend.find((t) => t.term === "T1")?.levelScore ?? 2.5;
              const t2 =
                cmp.termTrend.find((t) => t.term === "T2")?.levelScore ??
                levelToNumeric(cmp.attainment);
              const isSelected = cmp.id === selectedCompetencyId;

              return (
                <tr
                  key={cmp.id}
                  onClick={() => onSelectCompetency(cmp.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? "bg-blue-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <td className="py-2.5 pr-3 font-semibold text-[#0b192c]">
                    {cmp.name}
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${cellHeatClasses(
                        t1,
                      )}`}
                    >
                      {t1.toFixed(1)}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${cellHeatClasses(
                        t2,
                      )}`}
                    >
                      {t2.toFixed(1)}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono font-semibold text-slate-700">
                    {cmp.evidenceCount}
                  </td>
                  <td className="py-2.5 pl-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-[#0b192c]">
                      {cmp.attainment}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}