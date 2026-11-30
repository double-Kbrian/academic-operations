import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Save,
  Send,
  ShieldAlert,
} from "lucide-react";
import type {
  AssessmentStoreState,
  MarkEntry,
  SubmissionStatus,
} from "../types";
import {
  canMutateMarks,
  getPermittedAssessments,
  getPermittedLearners,
  type AssessmentSessionContext,
} from "../access-control";
import {
  evaluateLearnerAssessment,
  getActiveGradingScale,
  validateRawMarkInput,
} from "../assessment-engine";

interface MarksEntrySheetProps {
  store: AssessmentStoreState;
  session: AssessmentSessionContext;
  initialAssessmentId?: string | null;
  onSaveDraftMarks: (assessmentId: string, nextMarks: MarkEntry[]) => void;
  onSubmitAssessment: (assessmentId: string, status: SubmissionStatus) => void;
}

function formatEntryCellValue(entry: MarkEntry | undefined): string {
  if (!entry) return "";
  if (entry.status === "valid" && entry.rawScore !== null) {
    return String(entry.rawScore);
  }
  if (entry.status === "special_status" && entry.specialCode) {
    return entry.specialCode;
  }
  if (entry.status === "absent") return "ABS";
  if (entry.status === "exempted") return "EX";
  if (entry.status === "pending") return "PENDING";
  return "";
}

export function MarksEntrySheet({
  store,
  session,
  initialAssessmentId,
  onSaveDraftMarks,
  onSubmitAssessment,
}: MarksEntrySheetProps) {
  const permittedAssessments = useMemo(
    () => getPermittedAssessments(store, session),
    [store, session],
  );

  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>(
    () => initialAssessmentId || permittedAssessments[0]?.id || "",
  );

  useEffect(() => {
    if (
      initialAssessmentId &&
      permittedAssessments.some((a) => a.id === initialAssessmentId)
    ) {
      setSelectedAssessmentId(initialAssessmentId);
    } else if (!permittedAssessments.some((a) => a.id === selectedAssessmentId)) {
      setSelectedAssessmentId(permittedAssessments[0]?.id ?? "");
    }
  }, [initialAssessmentId, permittedAssessments, selectedAssessmentId]);

  const activeAssessment = useMemo(
    () =>
      permittedAssessments.find((a) => a.id === selectedAssessmentId) ??
      permittedAssessments[0] ??
      null,
    [permittedAssessments, selectedAssessmentId],
  );

  const cohortLearners = useMemo(() => {
    if (!activeAssessment) return [];
    return getPermittedLearners(store, session).filter(
      (l) =>
        l.className === activeAssessment.className &&
        l.stream === activeAssessment.stream,
    );
  }, [store, session, activeAssessment]);

  const [draftGrid, setDraftGrid] = useState<Record<string, string>>({});
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!activeAssessment) {
      setDraftGrid({});
      return;
    }
    const nextGrid: Record<string, string> = {};
    for (const learner of cohortLearners) {
      for (const act of activeAssessment.activities) {
        const key = `${learner.id}::${act.id}`;
        const existing = store.marks.find(
          (m) =>
            m.assessmentId === activeAssessment.id &&
            m.learnerId === learner.id &&
            m.activityId === act.id,
        );
        nextGrid[key] = formatEntryCellValue(existing);
      }
    }
    setDraftGrid(nextGrid);
    setValidationErrors([]);
  }, [activeAssessment, cohortLearners, store.marks]);

  const mutationPermission = useMemo(() => {
    if (!activeAssessment) {
      return { allowed: false, reason: "Select an assessment first." };
    }
    return canMutateMarks(store, session, activeAssessment.id);
  }, [store, session, activeAssessment]);

  const scale = useMemo(
    () =>
      getActiveGradingScale(
        store,
        activeAssessment?.academicYear,
        activeAssessment?.term,
      ),
    [store, activeAssessment],
  );

  const previewMarks: MarkEntry[] = useMemo(() => {
    if (!activeAssessment) return [];
    const built: MarkEntry[] = [];
    for (const learner of cohortLearners) {
      for (const act of activeAssessment.activities) {
        const key = `${learner.id}::${act.id}`;
        const rawText = draftGrid[key] ?? "";
        const check = validateRawMarkInput(rawText);
        const existing = store.marks.find(
          (m) =>
            m.assessmentId === activeAssessment.id &&
            m.learnerId === learner.id &&
            m.activityId === act.id,
        );
        if (check.valid && check.parsed) {
          built.push({
            id: existing?.id ?? `mk-${activeAssessment.id}-${learner.id}-${act.id}`,
            assessmentId: activeAssessment.id,
            activityId: act.id,
            learnerId: learner.id,
            rawScore: check.parsed.rawScore,
            status: check.parsed.status,
            specialCode: check.parsed.specialCode,
            teacherRemark: existing?.teacherRemark,
            updatedAt: new Date().toISOString(),
            updatedBy: session.userName,
          });
        }
      }
    }
    return built;
  }, [activeAssessment, cohortLearners, draftGrid, store.marks, session.userName]);

  function handleCellChange(learnerId: string, activityId: string, val: string) {
    const key = `${learnerId}::${activityId}`;
    setDraftGrid((prev) => ({ ...prev, [key]: val }));
  }

  function validateAllCells(): { ok: boolean; errors: string[] } {
    if (!activeAssessment) return { ok: false, errors: ["No assessment selected."] };
    const errs: string[] = [];
    for (const learner of cohortLearners) {
      for (const act of activeAssessment.activities) {
        const key = `${learner.id}::${act.id}`;
        const rawText = draftGrid[key] ?? "";
        const res = validateRawMarkInput(rawText);
        if (!res.valid && res.error) {
          errs.push(`${learner.admissionNo} (${learner.fullName}) · ${act.name}: ${res.error}`);
        }
      }
    }
    setValidationErrors(errs);
    return { ok: errs.length === 0, errors: errs };
  }

  function handleSaveDraft() {
    if (!activeAssessment || !mutationPermission.allowed) return;
    const check = validateAllCells();
    if (!check.ok) {
      setStatusBanner("Fix invalid cell entries before saving draft.");
      return;
    }
    onSaveDraftMarks(activeAssessment.id, previewMarks);
    setStatusBanner(`Saved draft marks for ${activeAssessment.title}.`);
  }

  function handleSubmitForReview() {
    if (!activeAssessment || !mutationPermission.allowed) return;
    const check = validateAllCells();
    if (!check.ok) {
      setStatusBanner("Resolve validation errors before submitting marks.");
      return;
    }
    onSaveDraftMarks(activeAssessment.id, previewMarks);
    onSubmitAssessment(activeAssessment.id, "submitted");
    setStatusBanner(`Submitted marks for ${activeAssessment.title} to Exam Officer.`);
  }

  async function handleCsvUpload(file: File) {
    if (!activeAssessment || !mutationPermission.allowed) {
      setStatusBanner(mutationPermission.reason ?? "Cannot import marks for this assessment.");
      return;
    }
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      setStatusBanner("CSV file must include a header row and at least one learner row.");
      return;
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const admIdx = headers.findIndex((h) => h.includes("adm"));
    if (admIdx === -1) {
      setStatusBanner("CSV must include an Admission No column.");
      return;
    }

    const nextGrid = { ...draftGrid };
    const importErrors: string[] = [];
    let matchedLearners = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      const admNo = (cols[admIdx] ?? "").toLowerCase();
      const learner = cohortLearners.find(
        (l) => l.admissionNo.toLowerCase() === admNo,
      );
      if (!learner) continue;
      matchedLearners += 1;

      for (const act of activeAssessment.activities) {
        const colIdx = headers.findIndex((h) => h === act.name.trim().toLowerCase());
        if (colIdx === -1) continue;
        const cellText = cols[colIdx] ?? "";
        const valid = validateRawMarkInput(cellText);
        if (!valid.valid && valid.error) {
          importErrors.push(`Row ${i + 1} (${learner.admissionNo}) · ${act.name}: ${valid.error}`);
        } else {
          nextGrid[`${learner.id}::${act.id}`] = cellText;
        }
      }
    }

    setDraftGrid(nextGrid);
    setValidationErrors(importErrors);
    setStatusBanner(
      `Imported CSV for ${matchedLearners} learner(s)${
        importErrors.length ? ` with ${importErrors.length} validation warning(s)` : ""
      }. Review and click Save Draft or Submit.`,
    );
  }

  return (
    <div className="space-y-4">
      {/* Assessment Selector & Actions */}
      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 flex-1 min-w-0">
          <label htmlFor="marks-assessment-select" className="text-xs font-bold block">
            Select Assigned Assessment
          </label>
          <select
            id="marks-assessment-select"
            value={activeAssessment?.id ?? ""}
            onChange={(e) => setSelectedAssessmentId(e.target.value)}
            className="h-9 w-full max-w-xl rounded-xl border border-input bg-background px-3 text-xs"
          >
            {permittedAssessments.map((asm) => (
              <option key={asm.id} value={asm.id}>
                {asm.className} {asm.stream} · {asm.subject} — {asm.title} [
                {asm.submissionStatus.toUpperCase()}]
              </option>
            ))}
            {!permittedAssessments.length && (
              <option value="">No permitted assessments available</option>
            )}
          </select>
          <p className="text-[11px] text-muted-foreground">
            Enter 0–100 marks, or status codes: <strong>X</strong>, <strong>Y</strong>,{" "}
            <strong>ABS</strong>, <strong>EX</strong>, <strong>PENDING</strong>, or leave blank (never auto-converted to 0).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!mutationPermission.allowed}
            onClick={() => csvInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted/50 disabled:opacity-50"
          >
            <FileSpreadsheet className="size-4" /> Import CSV
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleCsvUpload(f);
              e.target.value = "";
            }}
          />

          <button
            type="button"
            disabled={!mutationPermission.allowed}
            onClick={handleSaveDraft}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted/50 disabled:opacity-50"
          >
            <Save className="size-4" /> Save Draft
          </button>

          <button
            type="button"
            disabled={!mutationPermission.allowed}
            onClick={handleSubmitForReview}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 text-xs font-semibold hover:bg-primary/90 disabled:opacity-50"
          >
            <Send className="size-4" /> Submit Marks
          </button>
        </div>
      </div>

      {!mutationPermission.allowed && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <ShieldAlert className="size-4 shrink-0" />
          <span>{mutationPermission.reason}</span>
        </div>
      )}

      {statusBanner && (
        <div className="rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-xs flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="size-4 text-primary shrink-0" />
            {statusBanner}
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-[11px] font-semibold text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      )}

      {validationErrors.length > 0 && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="size-4" /> Validation Errors ({validationErrors.length})
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {validationErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Spreadsheet Marks Grid */}
      {activeAssessment && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-[11px] text-muted-foreground">
                  <th className="py-3 px-3 font-mono">Admission No.</th>
                  <th className="py-3 px-3">Learner</th>
                  {activeAssessment.activities.map((act) => (
                    <th key={act.id} className="py-3 px-2 font-mono">
                      <div>{act.name}</div>
                      <div className="text-[10px] font-normal">
                        Max {act.maxScore} · Wt {act.weight}%
                      </div>
                    </th>
                  ))}
                  <th className="py-3 px-3 font-mono">Weighted %</th>
                  <th className="py-3 px-3 font-mono">Code</th>
                  <th className="py-3 px-3">Completeness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {cohortLearners.map((learner) => {
                  const summary = evaluateLearnerAssessment(
                    learner,
                    activeAssessment,
                    previewMarks,
                    scale,
                  );

                  return (
                    <tr key={learner.id} className="hover:bg-muted/15">
                      <td className="py-2.5 px-3 font-mono text-[11px]">
                        {learner.admissionNo}
                      </td>
                      <td className="py-2.5 px-3 font-semibold">{learner.fullName}</td>
                      {activeAssessment.activities.map((act) => {
                        const key = `${learner.id}::${act.id}`;
                        return (
                          <td key={act.id} className="py-2 px-2">
                            <input
                              type="text"
                              disabled={!mutationPermission.allowed}
                              value={draftGrid[key] ?? ""}
                              onChange={(e) =>
                                handleCellChange(learner.id, act.id, e.target.value)
                              }
                              aria-label={`${learner.fullName} ${act.name}`}
                              placeholder="0–100"
                              className="h-8 w-20 rounded-lg border border-input bg-background px-2 text-xs font-mono tabular-nums focus:border-primary focus:outline-none disabled:opacity-60"
                            />
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 font-mono tabular-nums font-semibold">
                        {summary.weightedScore !== null ? `${summary.weightedScore}%` : "—"}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-mono font-bold">
                          {summary.reportingCode}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[11px]">
                        {summary.specialCode ? (
                          <span className="text-amber-600 dark:text-amber-400 font-medium">
                            Status {summary.specialCode}
                          </span>
                        ) : summary.isComplete ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            Complete
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400">
                            Missing: {summary.missingActivities.join(", ") || "Pending"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}