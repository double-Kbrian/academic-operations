import React, { useMemo, useState } from 'react';
import {
  ACADEMIC_YEAR_OPTIONS,
  INITIAL_EXAM_RECORDS,
} from '../data/examRegistryData';
import type {
  ExamRecord,
  ExamStatus,
  ExamTerm,
} from '../data/examRegistryData';
import { StreamExamAnalysisDashboard } from './StreamExamAnalysisDashboard';

const TERM_ORDER: ExamTerm[] = ['Term 3', 'Term 2'];
const NEW_EXAM_TERM_OPTIONS: Array<Extract<ExamTerm, 'Term 2' | 'Term 3'>> = [
  'Term 2',
  'Term 3',
];
const EXAM_STATUS_OPTIONS: ExamStatus[] = [
  'Draft',
  'Released',
  'Published',
  'Withdrawn',
];

type PendingResultAction = {
  exam: ExamRecord;
  action: 'send' | 'withdraw';
};

interface NewExamForm {
  term: Extract<ExamTerm, 'Term 2' | 'Term 3'>;
  examName: string;
  className: string;
  status: ExamStatus;
  updatedBy: string;
}

const INITIAL_NEW_EXAM_FORM: NewExamForm = {
  term: 'Term 2',
  examName: '',
  className: '',
  status: 'Draft',
  updatedBy: 'Incharge',
};

function getStatusBadgeClass(status: ExamStatus): string {
  switch (status) {
    case 'Published':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20';
    case 'Released':
      return 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20';
    case 'Withdrawn':
      return 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20';
    case 'Draft':
      return 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20';
  }
}

function formatTodayDate(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export const ExamResultsRegistry: React.FC = () => {
  const [academicYear, setAcademicYear] = useState<string>('2026');
  const [records, setRecords] = useState<ExamRecord[]>(INITIAL_EXAM_RECORDS);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [activeAnalysisExam, setActiveAnalysisExam] =
    useState<ExamRecord | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [pendingResultAction, setPendingResultAction] =
    useState<PendingResultAction | null>(null);
  const [isNewExamModalOpen, setIsNewExamModalOpen] = useState(false);
  const [newExamForm, setNewExamForm] =
    useState<NewExamForm>(INITIAL_NEW_EXAM_FORM);
  const [newExamFormError, setNewExamFormError] = useState<string | null>(null);

  const filteredByYear = useMemo(
    () => records.filter((r) => r.academicYear === academicYear),
    [records, academicYear]
  );

  const handleAnalyzeResults = (exam: ExamRecord) => {
    setOpenMenuId(null);
    setActiveAnalysisExam(exam);
  };

  const handleSendResults = (exam: ExamRecord) => {
    setOpenMenuId(null);
    setPendingResultAction({ exam, action: 'send' });
  };

  const handleWithdrawResults = (exam: ExamRecord) => {
    setOpenMenuId(null);
    setPendingResultAction({ exam, action: 'withdraw' });
  };

  const confirmResultAction = () => {
    if (!pendingResultAction) return;

    const { exam, action } = pendingResultAction;
    setRecords((prev) =>
      prev.map((item) =>
        item.id === exam.id
          ? {
              ...item,
              status: action === 'send' ? 'Published' : 'Withdrawn',
              updatedBy: 'Incharge',
              updatedOn: formatTodayDate(),
            }
          : item
      )
    );
    setFeedbackToast(
      action === 'send'
        ? `Results sent and marked Published for ${exam.className} — ${exam.examName} (${exam.term}).`
        : `Results withdrawn for ${exam.className} — ${exam.examName} (${exam.term}).`
    );
    setPendingResultAction(null);
  };

  const closeNewExamModal = () => {
    setIsNewExamModalOpen(false);
    setNewExamForm(INITIAL_NEW_EXAM_FORM);
    setNewExamFormError(null);
  };

  const handleCreateExam = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const examName = newExamForm.examName.trim();
    const className = newExamForm.className.trim();
    const updatedBy = newExamForm.updatedBy.trim();
    if (!examName || !className || !updatedBy) {
      setNewExamFormError('Exam name, class, and updated by are required.');
      return;
    }

    const newExam: ExamRecord = {
      id: crypto.randomUUID(),
      academicYear,
      term: newExamForm.term,
      examName,
      className,
      status: newExamForm.status,
      updatedBy,
      updatedOn: formatTodayDate(),
    };

    setRecords((prev) => [...prev, newExam]);
    setFeedbackToast(
      `Exam record added for ${className} — ${examName} (${newExamForm.term}, ${academicYear}).`
    );
    closeNewExamModal();
  };

  // When an exam's "Analyze Results" action is triggered, display the analysis view
  if (activeAnalysisExam) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 bg-slate-50 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setActiveAnalysisExam(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              ← Back to Exam Registry
            </button>
            <span className="text-slate-400">/</span>
            <span className="font-semibold text-slate-900">
              {activeAnalysisExam.academicYear} • {activeAnalysisExam.term}
            </span>
            <span className="text-slate-400">•</span>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
              {activeAnalysisExam.className} — {activeAnalysisExam.examName}
            </span>
          </div>

          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
              activeAnalysisExam.status
            )}`}
          >
            {activeAnalysisExam.status}
          </span>
        </div>

        <StreamExamAnalysisDashboard
          examName={activeAnalysisExam.examName}
          className={activeAnalysisExam.className}
          term={activeAnalysisExam.term}
          academicYear={activeAnalysisExam.academicYear}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 bg-slate-50 p-4 sm:p-6 text-slate-900">
      {/* Top Bar: Academic Year Selector */}
      <header className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Examination &amp; Results Management
          </h1>
          <p className="text-xs text-slate-500">
            Select an academic year to inspect term examinations, dispatch
            results, or open stream analysis.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1 sm:min-w-44">
            <label
              htmlFor="academic-year-select"
              className="text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Academic Year
            </label>
            <select
              id="academic-year-select"
              value={academicYear}
              onChange={(e) => {
                setAcademicYear(e.target.value);
                setOpenMenuId(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-2xs focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            >
              {ACADEMIC_YEAR_OPTIONS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              setIsNewExamModalOpen(true);
              setNewExamFormError(null);
            }}
            className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
          >
            Add new exam
          </button>
        </div>
      </header>

      {/* Action Status Banner */}
      {feedbackToast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-900"
        >
          <span>{feedbackToast}</span>
          <button
            type="button"
            onClick={() => setFeedbackToast(null)}
            className="text-sky-700 hover:text-sky-950"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Term Sections (Term 3, Term 2) */}
      {TERM_ORDER.map((term) => {
        const termRows = filteredByYear.filter((r) => r.term === term);

        return (
          <section
            key={term}
            aria-labelledby={`term-heading-${term.replace(/\s+/g, '-')}`}
            className="rounded-xl border border-slate-200 bg-white shadow-2xs"
          >
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h2
                id={`term-heading-${term.replace(/\s+/g, '-')}`}
                className="text-base font-bold text-slate-900"
              >
                {term}
              </h2>
            </div>

            {termRows.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-slate-500">
                No examinations recorded for {term} in {academicYear}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      <th className="px-5 py-3">Exam</th>
                      <th className="px-5 py-3">Class</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Updated By</th>
                      <th className="px-5 py-3">Updated On</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {termRows.map((row) => {
                      const isMenuOpen = openMenuId === row.id;

                      return (
                        <tr
                          key={row.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-3.5 font-semibold text-slate-900">
                            {row.examName}
                          </td>
                          <td className="px-5 py-3.5 text-slate-700">
                            {row.className}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                                row.status
                              )}`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-slate-700">
                            {row.updatedBy}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                            {row.updatedOn}
                          </td>
                          <td className="relative px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenuId(isMenuOpen ? null : row.id)
                              }
                              aria-expanded={isMenuOpen}
                              aria-haspopup="menu"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                            >
                              Actions
                              <span aria-hidden="true">▾</span>
                            </button>

                            {isMenuOpen && (
                              <div
                                role="menu"
                                aria-label={`Actions for ${row.examName} ${row.className}`}
                                className="absolute right-5 z-20 mt-1.5 w-48 origin-top-right rounded-lg border border-slate-200 bg-white py-1 text-left shadow-lg ring-1 ring-black/5"
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => handleAnalyzeResults(row)}
                                  className="flex w-full items-center px-3.5 py-2 text-xs font-medium text-slate-800 transition hover:bg-slate-100"
                                >
                                  Analyze Results
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => handleSendResults(row)}
                                  className="flex w-full items-center px-3.5 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50"
                                >
                                  Send results
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => handleWithdrawResults(row)}
                                  className="flex w-full items-center px-3.5 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
                                >
                                  Withdraw results
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}

      {pendingResultAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="result-action-dialog-title"
            aria-describedby="result-action-dialog-description"
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <h2
              id="result-action-dialog-title"
              className="text-base font-bold text-slate-900"
            >
              {pendingResultAction.action === 'send'
                ? 'Send results?'
                : 'Withdraw results?'}
            </h2>
            <p
              id="result-action-dialog-description"
              className="mt-2 text-sm text-slate-600"
            >
              {pendingResultAction.action === 'send'
                ? `This will mark ${pendingResultAction.exam.className} — ${pendingResultAction.exam.examName} (${pendingResultAction.exam.term}) as Published and update its timestamp.`
                : `This will mark ${pendingResultAction.exam.className} — ${pendingResultAction.exam.examName} (${pendingResultAction.exam.term}) as Withdrawn and update its timestamp.`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingResultAction(null)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmResultAction}
                className={`rounded-lg px-3 py-2 text-xs font-semibold text-white transition ${
                  pendingResultAction.action === 'send'
                    ? 'bg-emerald-700 hover:bg-emerald-800'
                    : 'bg-rose-700 hover:bg-rose-800'
                }`}
              >
                {pendingResultAction.action === 'send'
                  ? 'Confirm send'
                  : 'Confirm withdraw'}
              </button>
            </div>
          </section>
        </div>
      )}

      {isNewExamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-exam-dialog-title"
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <div className="mb-4">
              <h2
                id="new-exam-dialog-title"
                className="text-base font-bold text-slate-900"
              >
                Add new exam record
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                This record will be added to academic year {academicYear}.
              </p>
            </div>

            <form onSubmit={handleCreateExam} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="new-exam-term"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Term
                  </label>
                  <select
                    id="new-exam-term"
                    value={newExamForm.term}
                    onChange={(event) => {
                      const term = NEW_EXAM_TERM_OPTIONS.find(
                        (option) => option === event.target.value
                      );
                      if (term) {
                        setNewExamForm((form) => ({ ...form, term }));
                      }
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  >
                    {NEW_EXAM_TERM_OPTIONS.map((term) => (
                      <option key={term} value={term}>
                        {term}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="new-exam-status"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Status
                  </label>
                  <select
                    id="new-exam-status"
                    value={newExamForm.status}
                    onChange={(event) => {
                      const status = EXAM_STATUS_OPTIONS.find(
                        (option) => option === event.target.value
                      );
                      if (status) {
                        setNewExamForm((form) => ({ ...form, status }));
                      }
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  >
                    {EXAM_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="new-exam-name"
                  className="text-xs font-semibold text-slate-700"
                >
                  Exam name
                </label>
                <input
                  id="new-exam-name"
                  value={newExamForm.examName}
                  onChange={(event) =>
                    setNewExamForm((form) => ({
                      ...form,
                      examName: event.target.value,
                    }))
                  }
                  required
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="new-exam-class"
                  className="text-xs font-semibold text-slate-700"
                >
                  Class
                </label>
                <input
                  id="new-exam-class"
                  value={newExamForm.className}
                  onChange={(event) =>
                    setNewExamForm((form) => ({
                      ...form,
                      className: event.target.value,
                    }))
                  }
                  required
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="new-exam-updated-by"
                  className="text-xs font-semibold text-slate-700"
                >
                  Updated by
                </label>
                <input
                  id="new-exam-updated-by"
                  value={newExamForm.updatedBy}
                  onChange={(event) =>
                    setNewExamForm((form) => ({
                      ...form,
                      updatedBy: event.target.value,
                    }))
                  }
                  required
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              {newExamFormError && (
                <p role="alert" className="text-xs font-medium text-rose-700">
                  {newExamFormError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeNewExamModal}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
                >
                  Add exam
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default ExamResultsRegistry;