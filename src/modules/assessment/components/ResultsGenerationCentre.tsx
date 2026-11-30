import { useMemo, useState } from "react";
import { Download, FileText, Lock, Printer } from "lucide-react";
import type { AssessmentStoreState } from "../types";
import {
  canGenerateInstitutionalReports,
  type AssessmentSessionContext,
} from "../access-control";
import {
  evaluateLearnerAssessment,
  getActiveGradingScale,
} from "../assessment-engine";

interface ResultsGenerationCentreProps {
  store: AssessmentStoreState;
  session: AssessmentSessionContext;
}

type ReportScopeType =
  | "individual_learner"
  | "subject_results"
  | "stream_results"
  | "whole_class_results"
  | "grade_level_results"
  | "school_wide_results"
  | "competency_achievement"
  | "continuous_assessment";

type ExportFormatPreview = "PDF" | "Excel" | "CSV";

export function ResultsGenerationCentre({
  store,
  session,
}: ResultsGenerationCentreProps) {
  const permitted = canGenerateInstitutionalReports(session.role);
  const [scope, setScope] = useState<ReportScopeType>("stream_results");
  const [format, setFormat] = useState<ExportFormatPreview>("PDF");
  const [targetStream, setTargetStream] = useState<string>("Grade 10::East");
  const [remarks, setRemarks] = useState<string>(
    "Approved for Term 1 continuous assessment & progression review.",
  );

  const scale = useMemo(
    () => getActiveGradingScale(store, store.activeAcademicYear, store.activeTerm),
    [store],
  );

  const streamOptions = useMemo(
    () =>
      Array.from(
        new Set(store.learners.map((l) => `${l.className}::${l.stream}`)),
      ).sort(),
    [store.learners],
  );

  const previewRows = useMemo(() => {
    const [cls, strm] = targetStream.split("::");
    const matchingLearners =
      scope === "school_wide_results" || scope === "grade_level_results"
        ? store.learners
        : store.learners.filter((l) => l.className === cls && l.stream === strm);

    const matchingAssessments =
      scope === "school_wide_results" || scope === "grade_level_results"
        ? store.assessments
        : store.assessments.filter((a) => a.className === cls && a.stream === strm);

    const rows: Array<{
      admNo: string;
      learnerName: string;
      subject: string;
      scoreDisplay: string;
      code: string;
      statusNote: string;
    }> = [];

    for (const asm of matchingAssessments) {
      for (const l of matchingLearners) {
        const sum = evaluateLearnerAssessment(l, asm, store.marks, scale);
        rows.push({
          admNo: l.admissionNo,
          learnerName: l.fullName,
          subject: asm.subject,
          scoreDisplay:
            sum.weightedScore !== null ? `${sum.weightedScore}%` : "N/A (Non-numeric)",
          code: sum.reportingCode,
          statusNote: sum.specialCode
            ? `Special code ${sum.specialCode}`
            : sum.isComplete
              ? "Complete"
              : `Incomplete (${sum.missingActivities.join(", ") || "Missing"})`,
        });
      }
    }

    return rows.slice(0, 20);
  }, [store, scope, targetStream, scale]);

  function handleDownloadCsvPreview() {
    const header = ["Admission No", "Learner", "Subject", "Weighted Score", "Code", "Status"];
    const lines = [
      header.join(","),
      ...previewRows.map((r) =>
        [
          r.admNo,
          `"${r.learnerName}"`,
          `"${r.subject}"`,
          `"${r.scoreDisplay}"`,
          r.code,
          `"${r.statusNote}"`,
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${store.schoolName.toLowerCase().replace(/\s+/g, "-")}-${scope}-preview.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="size-5 text-primary shrink-0" />
            <div>
              <h2 className="text-sm font-bold">Results Generation Centre</h2>
              <p className="text-xs text-muted-foreground">
                Generate institutional reports with PDF, Excel, and CSV export previews, remarks, and grading version metadata.
              </p>
            </div>
          </div>

          {!permitted && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <Lock className="size-3.5" /> Exam Officer / Admin Access Required
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label htmlFor="rg-scope" className="text-xs font-semibold">
              Report Scope
            </label>
            <select
              id="rg-scope"
              disabled={!permitted}
              value={scope}
              onChange={(e) => setScope(e.target.value as ReportScopeType)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              <option value="individual_learner">Individual Learner Report</option>
              <option value="subject_results">Subject Results</option>
              <option value="stream_results">Stream Results</option>
              <option value="whole_class_results">Whole-Class Results</option>
              <option value="grade_level_results">Grade-Level Results</option>
              <option value="school_wide_results">School-Wide Results</option>
              <option value="competency_achievement">Competency Achievement Report</option>
              <option value="continuous_assessment">Continuous Assessment Report</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="rg-cohort" className="text-xs font-semibold">
              Target Class &amp; Stream
            </label>
            <select
              id="rg-cohort"
              disabled={!permitted}
              value={targetStream}
              onChange={(e) => setTargetStream(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              {streamOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt.replace("::", " ")}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="rg-format" className="text-xs font-semibold">
              Export Preview Format
            </label>
            <select
              id="rg-format"
              disabled={!permitted}
              value={format}
              onChange={(e) => setFormat(e.target.value as ExportFormatPreview)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              <option value="PDF">PDF Report Preview</option>
              <option value="Excel">Excel (.xlsx) Preview</option>
              <option value="CSV">CSV Export Preview</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="rg-remarks" className="text-xs font-semibold">
            Official Remarks &amp; Approval Header Note
          </label>
          <input
            id="rg-remarks"
            disabled={!permitted}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={!permitted}
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3.5 text-xs font-semibold hover:bg-muted/50 disabled:opacity-50"
          >
            <Printer className="size-4" /> Print / PDF View
          </button>
          <button
            type="button"
            disabled={!permitted}
            onClick={handleDownloadCsvPreview}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
          >
            <Download className="size-4" /> Export CSV Preview
          </button>
        </div>
      </div>

      {/* Live Report Sheet Preview */}
      <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="border-b border-border pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-primary">
              {format} Export Preview · {scope.replace(/_/g, " ")}
            </div>
            <h3 className="text-base font-bold">{store.schoolName}</h3>
            <p className="text-xs text-muted-foreground">
              {store.activeAcademicYear} · {store.activeTerm} · Grading Scale: {scale.name}
            </p>
          </div>
          <div className="text-xs text-muted-foreground max-w-sm">
            <strong>Remarks:</strong> {remarks}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] text-muted-foreground">
                <th className="py-2 pr-3 font-mono">Adm No.</th>
                <th className="py-2 px-3">Learner</th>
                <th className="py-2 px-3">Subject</th>
                <th className="py-2 px-3 font-mono">Score</th>
                <th className="py-2 px-3 font-mono">Code</th>
                <th className="py-2 pl-3">Record Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {previewRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-muted-foreground">
                    No assessment rows match the selected scope.
                  </td>
                </tr>
              ) : (
                previewRows.map((r, i) => (
                  <tr key={`${r.admNo}-${r.subject}-${i}`}>
                    <td className="py-2 pr-3 font-mono text-[11px]">{r.admNo}</td>
                    <td className="py-2 px-3 font-semibold">{r.learnerName}</td>
                    <td className="py-2 px-3">{r.subject}</td>
                    <td className="py-2 px-3 font-mono tabular-nums">{r.scoreDisplay}</td>
                    <td className="py-2 px-3 font-mono font-bold">{r.code}</td>
                    <td className="py-2 pl-3 text-[11px]">{r.statusNote}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}