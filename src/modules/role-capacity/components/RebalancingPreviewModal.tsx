import React, { useEffect, useState } from 'react';
import type {
  RebalancingSimulationResult,
  TeacherRebalanceDiff,
} from '../types';
import type { TscAdministrativeRole } from '../types';

export interface RebalancingPreviewModalProps {
  isOpen: boolean;
  simulation: RebalancingSimulationResult | null;
  changeSummary?: string[];
  onConfirmApply: (simulation: RebalancingSimulationResult) => void;
  onCancel: () => void;
}

const ROLE_LABELS: Record<TscAdministrativeRole, string> = {
  PRINCIPAL: 'Principal',
  DEPUTY_PRINCIPAL: 'Deputy Principal',
  SENIOR_MASTER_HOD: 'Senior Master / HoD',
  CLASS_TEACHER: 'Class Teacher',
  REGULAR_TEACHER: 'Regular Teacher',
};

export const RebalancingPreviewModal: React.FC<RebalancingPreviewModalProps> = ({
  isOpen,
  simulation,
  changeSummary = [],
  onConfirmApply,
  onCancel,
}) => {
  const [showViolationsOnly, setShowViolationsOnly] = useState(false);

  // Close modal on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen || !simulation) return null;

  const visibleDiffs = simulation.diffs.filter((diff) => {
    if (showViolationsOnly) return diff.isOverCapAfter;
    return (
      diff.rawLessonDelta !== 0 ||
      diff.before.targetLessons !== diff.after.targetLessons ||
      diff.before.maxCap !== diff.after.maxCap ||
      diff.reassignedSubjects.length > 0 ||
      diff.wasOverCap ||
      diff.isOverCapAfter
    );
  });

  const resolvedCount = Math.max(
    0,
    simulation.totalViolationsBefore - simulation.totalViolationsAfter
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rebalance-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Workload Impact Preview
            </span>
            <h2
              id="rebalance-modal-title"
              className="mt-0.5 text-lg font-semibold text-slate-900"
            >
              Review Rebalancing — {simulation.triggerLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close preview modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 gap-3 border-b border-slate-200 bg-slate-50 px-6 py-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-xs font-medium text-slate-500">Lessons Shifted</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {simulation.totalLessonsShifted}{' '}
              <span className="text-xs font-normal text-slate-500">periods/wk</span>
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-xs font-medium text-slate-500">TSC Cap Violations</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xl font-bold text-slate-900">
                {simulation.totalViolationsBefore} → {simulation.totalViolationsAfter}
              </span>
              {resolvedCount > 0 && (
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  -{resolvedCount} resolved
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-xs font-medium text-slate-500">Staff Affected</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {visibleDiffs.length}{' '}
              <span className="text-xs font-normal text-slate-500">
                of {simulation.diffs.length} teachers
              </span>
            </p>
          </div>
        </div>

        {/* Unresolved Warning Alert */}
        {simulation.hasUnresolvedOverages && (
          <div
            role="alert"
            className="mx-6 mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"
          >
            <strong>Unresolved TSC Overages Remain:</strong>{' '}
            {simulation.totalViolationsAfter} teacher(s) still exceed their role cap
            because available subject specialists are saturated. You can still apply
            this layout and resolve remaining deficits manually or by hiring/adjunct
            allocation.
          </div>
        )}

        {/* Filter Controls */}
        <div className="flex items-center justify-between px-6 pt-4">
          <p className="text-xs text-slate-500">
            Effective load matches raw contact lessons; no subject prep weights are configured for this preview.
          </p>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={showViolationsOnly}
              onChange={(e) => setShowViolationsOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            Show violations only ({simulation.totalViolationsAfter})
          </label>
        </div>

        {changeSummary.length > 0 && (
          <ul className="mx-6 mt-3 list-disc space-y-1 rounded-lg border border-sky-200 bg-sky-50 px-8 py-3 text-xs text-sky-900">
            {changeSummary.map((summary) => (
              <li key={summary}>{summary}</li>
            ))}
          </ul>
        )}

        {/* Scrollable Diff Table */}
        <div className="mt-3 flex-1 overflow-y-auto px-6 pb-4">
          {visibleDiffs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
              {simulation.diffs.length === 0
                ? 'This change does not affect current teacher loads or caps.'
                : 'No teachers match the current filter. All staff are within TSC caps.'}
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 pr-3">Teacher &amp; Role</th>
                  <th className="px-3 py-2.5">Before</th>
                  <th className="px-3 py-2.5">After</th>
                  <th className="px-3 py-2.5">Delta</th>
                  <th className="px-3 py-2.5">Subject Shifts</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleDiffs.map((diff) => (
                  <DiffRow key={diff.teacherId} diff={diff} />
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Discard Changes
          </button>
          <button
            type="button"
            onClick={() => onConfirmApply(simulation)}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
          >
            Confirm &amp; Apply Rebalancing
          </button>
        </div>
      </div>
    </div>
  );
};

const DiffRow: React.FC<{ diff: TeacherRebalanceDiff }> = ({ diff }) => {
  const deltaPrefix = diff.rawLessonDelta > 0 ? '+' : '';
  const deltaBadgeClass =
    diff.rawLessonDelta < 0
      ? 'bg-emerald-50 text-emerald-700'
      : diff.rawLessonDelta > 0
      ? 'bg-sky-50 text-sky-700'
      : 'bg-slate-100 text-slate-600';

  return (
    <tr className="align-top hover:bg-slate-50/70">
      <td className="py-3 pr-3">
        <div className="font-semibold text-slate-900">{diff.teacherName}</div>
        <div className="text-[11px] text-slate-500">{ROLE_LABELS[diff.role]}</div>
      </td>

      <td className="px-3 py-3 whitespace-nowrap text-slate-600">
        <span className="font-medium text-slate-800">
          {diff.before.rawLessons}/{diff.before.maxCap}
        </span>{' '}
        <span className="text-[11px] text-slate-400">
          (target {diff.before.targetLessons} · {diff.before.effectiveLoad.toFixed(1)} eff)
        </span>
      </td>

      <td className="px-3 py-3 whitespace-nowrap">
        <span
          className={`font-semibold ${
            diff.isOverCapAfter ? 'text-rose-700' : 'text-slate-900'
          }`}
        >
          {diff.after.rawLessons}/{diff.after.maxCap}
        </span>{' '}
        <span className="text-[11px] text-slate-400">
          (target {diff.after.targetLessons} · {diff.after.effectiveLoad.toFixed(1)} eff)
        </span>
      </td>

      <td className="px-3 py-3 whitespace-nowrap">
        <span
          className={`inline-block rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${deltaBadgeClass}`}
        >
          {deltaPrefix}
          {diff.rawLessonDelta}
        </span>
      </td>

      <td className="px-3 py-3">
        {diff.reassignedSubjects.length === 0 ? (
          <span className="text-[11px] text-slate-400">Cap ceiling updated only</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {diff.reassignedSubjects.map((shift, idx) => (
              <span
                key={`${shift.subjectCode}-${idx}`}
                className={`rounded border px-1.5 py-0.5 text-[11px] ${
                  shift.direction === 'REMOVED'
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-sky-200 bg-sky-50 text-sky-800'
                }`}
              >
                {shift.direction === 'REMOVED' ? '-' : '+'}
                {shift.lessons} {shift.subjectName}
              </span>
            ))}
          </div>
        )}
      </td>

      <td className="py-3 pl-3 text-right whitespace-nowrap">
        {diff.isOverCapAfter ? (
          <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
            Over by {diff.after.rawLessons - diff.after.maxCap}
          </span>
        ) : diff.wasOverCap ? (
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            Resolved
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Compliant
          </span>
        )}
      </td>
    </tr>
  );
};