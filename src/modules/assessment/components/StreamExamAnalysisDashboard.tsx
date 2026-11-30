import React, { useEffect, useMemo, useState } from 'react';
import ExcelJS from 'exceljs';
import {
  CHANGE_EXAM_OPTIONS,
  COMPARISON_EXAM_OPTIONS,
  GRADE_10_GRADE_BREAKDOWN,
  STREAM_EXAM_PROFILES,
  SUBJECT_FILTER_OPTIONS,
} from '../data/grade10ExamData';
import type {
  CbePerformanceLevel,
  StreamGradeBreakdownRow,
  StreamExamProfile,
} from '../data/grade10ExamData';

export interface StreamExamAnalysisDashboardProps {
  examName: string;
  className: string;
  term: string;
  academicYear: string;
}

function getStreamRowsForClass(className: string) {
  const normalizedClassName = className.trim().toLowerCase();
  return GRADE_10_GRADE_BREAKDOWN.filter((row) => {
    const normalizedStreamName = row.streamName.trim().toLowerCase();
    return (
      normalizedStreamName === normalizedClassName ||
      normalizedStreamName.startsWith(`${normalizedClassName} `)
    );
  });
}

function getInitialStreamForClass(className: string): string {
  const rows = getStreamRowsForClass(className);
  return (
    rows.find((row) => row.streamName.toLowerCase() === className.trim().toLowerCase())
      ?.streamName ??
    rows[0]?.streamName ??
    ''
  );
}

const COMPARISON_TREND_LABELS: Record<string, string> = {
  'Opener Exam (2026 Term 1)': 'Opener (T1 26)',
  'Mid-Term Exam (2026 Term 1)': 'Mid-Term (T1 26)',
};

export function calculateComparisonDeltas(
  profile: StreamExamProfile,
  comparisonExam: string
): { mmDev: number; mpDev: number } | null {
  const trendLabel = COMPARISON_TREND_LABELS[comparisonExam];
  const comparison = profile.trendHistory.find(
    (point) => point.examLabel === trendLabel
  );
  if (!comparison) return null;

  return {
    mmDev: Number((profile.meanMarks - comparison.meanMarks).toFixed(2)),
    mpDev: Number((profile.meanPoints - comparison.meanPoints).toFixed(2)),
  };
}

export function calculateSubjectChange(
  subjectPoints: number,
  changeExam: string
): number | null {
  if (changeExam !== CHANGE_EXAM_OPTIONS[0]) return null;
  return Number((subjectPoints - subjectPoints).toFixed(2));
}

function formatDelta(value: number | null | undefined): string {
  return value == null ? '—' : value.toFixed(2);
}

export function getSubjectStreamBreakdown(
  streamRows: StreamGradeBreakdownRow[],
  subjectName: string
) {
  return streamRows.flatMap((row) => {
    const subject = STREAM_EXAM_PROFILES[row.streamName]?.subjects.find(
      (item) => item.name === subjectName
    );
    return subject ? [{ streamName: row.streamName, subject }] : [];
  });
}

function getPerformanceBadgeStyle(level: CbePerformanceLevel): string {
  switch (level) {
    case 'Exceeding Expectations':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20';
    case 'Meeting Expectations':
      return 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20';
    case 'Approaching Expectations':
      return 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20';
    case 'Below Expectations':
      return 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20';
  }
}

export const StreamExamAnalysisDashboard: React.FC<
  StreamExamAnalysisDashboardProps
> = ({ examName, className, term, academicYear }) => {
  const streamRows = useMemo(() => getStreamRowsForClass(className), [className]);
  const defaultStream = useMemo(
    () => getInitialStreamForClass(className),
    [className]
  );
  const [selectedStream, setSelectedStream] = useState<string>(defaultStream);
  const [comparisonExam, setComparisonExam] = useState<string>(
    COMPARISON_EXAM_OPTIONS[0]
  );
  const [changeExam, setChangeExam] = useState<string>(CHANGE_EXAM_OPTIONS[0]);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>(
    SUBJECT_FILTER_OPTIONS[0]
  );
  const [exportMessage, setExportMessage] = useState<{
    type: 'status' | 'alert';
    text: string;
  } | null>(null);

  useEffect(() => {
    setSelectedStream(defaultStream);
    setSelectedSubjectFilter(SUBJECT_FILTER_OPTIONS[0]);
  }, [examName, className, term, academicYear, defaultStream]);

  const activeProfile =
    STREAM_EXAM_PROFILES[selectedStream] ??
    STREAM_EXAM_PROFILES[defaultStream] ??
    null;

  const filteredSubjects = useMemo(() => {
    if (!activeProfile) return [];
    if (selectedSubjectFilter === SUBJECT_FILTER_OPTIONS[0]) {
      return activeProfile.subjects;
    }
    return activeProfile.subjects.filter(
      (s) => s.name === selectedSubjectFilter
    );
  }, [activeProfile, selectedSubjectFilter]);
  const comparisonDeltas = useMemo(
    () =>
      activeProfile
        ? calculateComparisonDeltas(activeProfile, comparisonExam)
        : null,
    [activeProfile, comparisonExam]
  );
  const subjectStreamRows = useMemo(
    () => getSubjectStreamBreakdown(streamRows, selectedSubjectFilter),
    [streamRows, selectedSubjectFilter]
  );

  const handleExportExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'School Academic Operations Platform';

    const subjectSheet = workbook.addWorksheet('Subject Performance');
    subjectSheet.addRow(['Subject', 'Points', 'Change', 'Performance Level']);
    filteredSubjects.forEach((subject) => {
      subjectSheet.addRow([
        subject.name,
        subject.points,
        formatDelta(calculateSubjectChange(subject.points, changeExam)),
        subject.performanceLevel,
      ]);
    });

    const streamSheet = workbook.addWorksheet('Stream Breakdown');
    if (selectedSubjectFilter === SUBJECT_FILTER_OPTIONS[0]) {
      streamSheet.addRow([
        'Stream',
        'EE1',
        'EE2',
        'ME1',
        'ME2',
        'AE1',
        'AE2',
        'BE1',
        'BE2',
        'XY',
        'Entries',
        'Mean Marks',
        'MM Dev',
        'Mean Points',
        'MP Dev',
        'Performance Level',
        'Class Teacher / TSC No',
      ]);
      streamRows.forEach((row) => {
        const rowProfile = STREAM_EXAM_PROFILES[row.streamName];
        const deltas = rowProfile
          ? calculateComparisonDeltas(rowProfile, comparisonExam)
          : null;
        streamSheet.addRow([
          row.streamName,
          row.ee1,
          row.ee2,
          row.me1,
          row.me2,
          row.ae1,
          row.ae2,
          row.be1,
          row.be2,
          row.xy,
          row.entries,
          row.meanMarks,
          formatDelta(deltas?.mmDev),
          row.meanPoints,
          formatDelta(deltas?.mpDev),
          row.performanceLevel,
          row.tscNoOrSubNote
            ? `${row.classTeacherOrNote} / ${row.tscNoOrSubNote}`
            : row.classTeacherOrNote,
        ]);
      });
    } else {
      streamSheet.addRow([
        'Stream',
        'Subject',
        'Points',
        'Change',
        'Performance Level',
      ]);
      subjectStreamRows.forEach(({ streamName, subject }) => {
        streamSheet.addRow([
          streamName,
          subject.name,
          subject.points,
          formatDelta(calculateSubjectChange(subject.points, changeExam)),
          subject.performanceLevel,
        ]);
      });
    }

    workbook.worksheets.forEach((sheet) => {
      sheet.getRow(1).font = { bold: true };
      sheet.columns.forEach((column) => {
        column.width = Math.min(
          32,
          Math.max(14, String(column.header ?? '').length + 2)
        );
      });
    });

    try {
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeSubject = selectedSubjectFilter.replace(/[^a-z0-9]+/gi, '-');
      link.href = url;
      const safeClassName = className.replace(/[^a-z0-9]+/gi, '-');
      link.download = `${safeClassName}-${academicYear}-${safeSubject}-analysis.xlsx`;
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setExportMessage({ type: 'status', text: 'Excel export downloaded.' });
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      setExportMessage({
        type: 'alert',
        text: `Excel export failed: ${error.message}`,
      });
    }
  };

  // SVG coordinates for Stream Mean Line Graph across streams
  const streamLinePoints = useMemo(() => {
    const rows = streamRows;
    const width = 620;
    const height = 210;
    const padX = 48;
    const padY = 26;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const minPt = 4.0;
    const maxPt = 6.2;

    return rows.map((row, idx) => {
      const x =
        rows.length === 1
          ? width / 2
          : padX + (idx / (rows.length - 1)) * usableW;
      const clamped = Math.min(maxPt, Math.max(minPt, row.meanPoints));
      const ratio = (clamped - minPt) / (maxPt - minPt);
      const y = padY + (1 - ratio) * usableH;
      const shortLabel = row.streamName.replace(`${className} `, '');
      return {
        id: row.id,
        streamName: row.streamName,
        shortLabel,
        meanPoints: row.meanPoints,
        meanMarks: row.meanMarks,
        x,
        y,
      };
    });
  }, [className, streamRows]);

  const streamPolyline = streamLinePoints
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');

  // SVG coordinates for Performance Over Time line graph
  const trendGeometry = useMemo(() => {
    const points = activeProfile?.trendHistory ?? [];
    const width = 620;
    const height = 210;
    const padX = 64;
    const padY = 28;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const minPt = 4.0;
    const maxPt = 6.2;

    const mapped = points.map((pt, idx) => {
      const x =
        points.length === 1
          ? width / 2
          : padX + (idx / (points.length - 1)) * usableW;
      const clamped = Math.min(maxPt, Math.max(minPt, pt.meanPoints));
      const ratio = (clamped - minPt) / (maxPt - minPt);
      const y = padY + (1 - ratio) * usableH;
      return { ...pt, x, y };
    });

    return {
      mapped,
      polyline: mapped.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    };
  }, [activeProfile?.trendHistory]);

  if (!activeProfile) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 bg-slate-50 p-4 sm:p-6">
        <header className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            {academicYear} • {term}
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            {examName} — {className}
          </h1>
        </header>
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"
        >
          No stream analysis data is available for {className} in {examName} (
          {term}, {academicYear}).
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 bg-slate-50 p-4 sm:p-6 text-slate-900">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #exam-analysis-print-area,
          #exam-analysis-print-area * { visibility: visible !important; }
          #exam-analysis-print-area {
            position: absolute;
            inset: 0;
            width: 100%;
          }
          .exam-analysis-export-controls { display: none !important; }
        }
      `}</style>
      {/* Top Header & Stream Selector */}
      <header className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
              {examName}
            </span>
            <span className="text-xs font-medium text-slate-500">
              {academicYear} • {term}
            </span>
          </div>
          <h1 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900">
            {examName} analysis — {className} / {activeProfile.streamName}
          </h1>
          <p className="text-xs text-slate-500">
            {activeProfile.curriculumLabel} • {academicYear} {term} •
            Comparison: {comparisonExam} • Change: {changeExam}
          </p>
        </div>

        <div className="flex flex-col gap-1.5 sm:min-w-64">
          <label
            htmlFor="stream-select"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Select Stream
          </label>
          <select
            id="stream-select"
            value={selectedStream}
            onChange={(e) => setSelectedStream(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 shadow-2xs focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
          >
            {streamRows.map((row) => (
              <option key={row.id} value={row.streamName}>
                {row.streamName}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Comparison & Change Controls + Summary & Mean Cards */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Comparison / Change Exam Controls + Sat Count */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Compare analysis using
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="comparison-exam-select"
                  className="block text-xs font-medium text-slate-600"
                >
                  Comparison Exam
                </label>
                <select
                  id="comparison-exam-select"
                  value={comparisonExam}
                  onChange={(e) => setComparisonExam(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
                >
                  {COMPARISON_EXAM_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="change-exam-select"
                  className="block text-xs font-medium text-slate-600"
                >
                  Change Exam
                </label>
                <select
                  id="change-exam-select"
                  value={changeExam}
                  onChange={(e) => setChangeExam(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
                >
                  {CHANGE_EXAM_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Students who sat for the exam
              </p>
              <p className="mt-0.5 text-2xl font-bold text-slate-900">
                {activeProfile.satCount}
              </p>
              <p className="text-xs text-slate-500">
                Out of {activeProfile.totalStudents} total students
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                {activeProfile.curriculumLabel}
              </span>
              <div className="mt-2">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPerformanceBadgeStyle(
                    activeProfile.performanceLevel
                  )}`}
                >
                  {activeProfile.performanceLevel}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Mean Marks (Card 1) & Mean Points (Card 2) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {/* Card 1: Mean Marks */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Mean Marks (Card 1)
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {activeProfile.streamName}
              </span>
            </div>
            <div className="my-4">
              <div className="text-3xl font-bold text-slate-900">
                {activeProfile.meanMarks.toFixed(1)} %
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {examName} — {className} ({term}, {academicYear})
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="text-slate-500">
                Difference vs {comparisonExam}
              </span>
              <span className="font-mono font-semibold text-slate-700">
                {formatDelta(comparisonDeltas?.mmDev)}
              </span>
            </div>
          </div>

          {/* Card 2: Mean Points */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Mean Points (Card 2)
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {activeProfile.performanceLevel}
              </span>
            </div>
            <div className="my-4">
              <div className="text-3xl font-bold text-slate-900">
                {activeProfile.meanPoints.toFixed(1)}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {examName} — {className} ({term}, {academicYear})
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="text-slate-500">
                Difference vs {comparisonExam}
              </span>
              <span className="font-mono font-semibold text-slate-700">
                {formatDelta(comparisonDeltas?.mpDev)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Line Graphs Section: Mean Across Streams & Performance Over Time */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Line Graph 1: Mean Across Streams */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Line graphs (showing mean across streams)
              </h2>
              <p className="text-xs text-slate-500">
                Mean points across {className} streams • Selected:{' '}
                <strong className="text-slate-700">{selectedStream}</strong>
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 620 210"
              className="h-52 w-full min-w-[460px]"
              role="img"
              aria-label={`Line graph showing mean points across ${className} streams`}
            >
              {/* Horizontal Grid Lines */}
              {[4.0, 4.5, 5.0, 5.5, 6.0].map((tick) => {
                const y = 26 + (1 - (tick - 4.0) / 2.2) * (210 - 52);
                return (
                  <g key={tick}>
                    <line
                      x1={48}
                      y1={y}
                      x2={572}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={40}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748b"
                    >
                      {tick.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {/* Line */}
              <polyline
                fill="none"
                stroke="#0f172a"
                strokeWidth="2.5"
                points={streamPolyline}
              />

              {/* Points & Stream Labels */}
              {streamLinePoints.map((pt) => {
                const isSelected = pt.streamName === selectedStream;
                return (
                  <g
                    key={pt.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedStream(pt.streamName)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 6 : 4}
                      fill={isSelected ? '#0284c7' : '#0f172a'}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 9}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight={isSelected ? '700' : '500'}
                      fill={isSelected ? '#0284c7' : '#334155'}
                    >
                      {pt.meanPoints.toFixed(2)}
                    </text>
                    <text
                      x={pt.x}
                      y={198}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight={isSelected ? '700' : '400'}
                      fill={isSelected ? '#0f172a' : '#64748b'}
                    >
                      {pt.shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Line Graph 2: Performance Over Time */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Performance over time
              </h2>
              <p className="text-xs text-slate-500">
                Line graph showing {selectedStream} performance across exams
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 620 210"
              className="h-52 w-full min-w-[460px]"
              role="img"
              aria-label="Performance over time line graph"
            >
              {[4.0, 4.5, 5.0, 5.5, 6.0].map((tick) => {
                const y = 28 + (1 - (tick - 4.0) / 2.2) * (210 - 56);
                return (
                  <g key={tick}>
                    <line
                      x1={64}
                      y1={y}
                      x2={556}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={56}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748b"
                    >
                      {tick.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              <polyline
                fill="none"
                stroke="#0284c7"
                strokeWidth="2.5"
                points={trendGeometry.polyline}
              />

              {trendGeometry.mapped.map((pt) => (
                <g key={pt.examLabel}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={5}
                    fill="#0284c7"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#0f172a"
                  >
                    {pt.meanPoints.toFixed(2)} ({pt.meanMarks.toFixed(1)}%)
                  </text>
                  <text
                    x={pt.x}
                    y={198}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#475569"
                  >
                    {pt.examLabel}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </section>

      <div id="exam-analysis-print-area" className="space-y-6">
      {/* Subject Performance (Tabular Format) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Subject Performance (Tabular Format)
            </h2>
            <p className="text-xs text-slate-500">
              {examName} • {className} / {activeProfile.streamName} • {term},{' '}
              {academicYear} • Change vs {changeExam} (— means history is unavailable)
            </p>
          </div>
          <div className="exam-analysis-export-controls flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleExportExcel()}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
            >
              Print / Save PDF
            </button>
          </div>
        </div>
        {exportMessage && (
          <p
            role={exportMessage.type}
            className={`mb-3 text-xs ${
              exportMessage.type === 'alert' ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {exportMessage.text}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Points</th>
                <th className="px-4 py-3">Change</th>
                <th className="px-4 py-3">Performance Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSubjects.map((subject) => (
                <tr key={subject.name} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {subject.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-800">
                    {subject.points}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700">
                    {formatDelta(
                      calculateSubjectChange(subject.points, changeExam)
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPerformanceBadgeStyle(
                        subject.performanceLevel
                      )}`}
                    >
                      {subject.performanceLevel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Grade Breakdown with Overall / Subject Dropdown */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Grade breakdown
            </h2>
            <p className="text-xs text-slate-500">
              {selectedSubjectFilter === SUBJECT_FILTER_OPTIONS[0]
                ? 'CBE rubric distribution (EE1–BE2 & XY), entries, mean marks, mean points, and deviations'
                : `Selected subject performance by stream. Subject-level rubric counts are not available for ${selectedSubjectFilter}.`}
            </p>
          </div>

          <div className="flex flex-col gap-1 sm:min-w-60">
            <label
              htmlFor="grade-breakdown-subject-select"
              className="text-xs font-medium text-slate-600"
            >
              Select subject
            </label>
            <select
              id="grade-breakdown-subject-select"
              value={selectedSubjectFilter}
              onChange={(e) => setSelectedSubjectFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {SUBJECT_FILTER_OPTIONS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedSubjectFilter === SUBJECT_FILTER_OPTIONS[0] ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-600">
                  <th className="px-3 py-2.5">Form / Stream</th>
                  <th className="px-2 py-2.5 text-center">EE1</th>
                  <th className="px-2 py-2.5 text-center">EE2</th>
                  <th className="px-2 py-2.5 text-center">ME1</th>
                  <th className="px-2 py-2.5 text-center">ME2</th>
                  <th className="px-2 py-2.5 text-center">AE1</th>
                  <th className="px-2 py-2.5 text-center">AE2</th>
                  <th className="px-2 py-2.5 text-center">BE1</th>
                  <th className="px-2 py-2.5 text-center">BE2</th>
                  <th className="px-2 py-2.5 text-center">XY</th>
                  <th className="px-2.5 py-2.5 text-right">Entries</th>
                  <th className="px-2.5 py-2.5 text-right">Mean Marks</th>
                  <th className="px-2.5 py-2.5 text-right">MM Dev</th>
                  <th className="px-2.5 py-2.5 text-right">Mean Points</th>
                  <th className="px-2.5 py-2.5 text-right">MP Dev</th>
                  <th className="px-3 py-2.5">Performance Level</th>
                  <th className="px-3 py-2.5">Class Teacher / TSC No</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {streamRows.map((row) => {
                  const isActive = row.streamName === selectedStream;
                  const rowProfile = STREAM_EXAM_PROFILES[row.streamName];
                  const rowDeltas = rowProfile
                    ? calculateComparisonDeltas(rowProfile, comparisonExam)
                    : null;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedStream(row.streamName)}
                      className={`cursor-pointer transition ${
                        isActive
                          ? 'bg-sky-50/70 font-medium'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-slate-900">
                        {row.streamName}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono">
                        {row.ee1}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono">
                        {row.ee2}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono">
                        {row.me1}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono">
                        {row.me2}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono">
                        {row.ae1}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono">
                        {row.ae2}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono">
                        {row.be1}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono">
                        {row.be2}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono">
                        {row.xy}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono font-semibold">
                        {row.entries}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono">
                        {row.meanMarks.toFixed(1)}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono">
                        {formatDelta(rowDeltas?.mmDev)}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono font-semibold">
                        {row.meanPoints}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono">
                        {formatDelta(rowDeltas?.mpDev)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${getPerformanceBadgeStyle(
                            row.performanceLevel
                          )}`}
                        >
                          {row.performanceLevel}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                        <div>{row.classTeacherOrNote}</div>
                        {row.tscNoOrSubNote && (
                          <div className="text-[11px] text-slate-400">
                            {row.tscNoOrSubNote}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-600">
                  <th className="px-3 py-2.5">Form / Stream</th>
                  <th className="px-3 py-2.5">Subject</th>
                  <th className="px-3 py-2.5 text-right">Points</th>
                  <th className="px-3 py-2.5 text-right">
                    Change vs {changeExam}
                  </th>
                  <th className="px-3 py-2.5">Performance Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjectStreamRows.map(({ streamName, subject }) => (
                  <tr
                    key={streamName}
                    onClick={() => setSelectedStream(streamName)}
                    className={`cursor-pointer transition ${
                      streamName === selectedStream
                        ? 'bg-sky-50/70 font-medium'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-slate-900">
                      {streamName}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">
                      {subject.name}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">
                      {subject.points.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">
                      {formatDelta(
                        calculateSubjectChange(subject.points, changeExam)
                      )}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${getPerformanceBadgeStyle(
                          subject.performanceLevel
                        )}`}
                      >
                        {subject.performanceLevel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </div>
    </div>
  );
};

export default StreamExamAnalysisDashboard;