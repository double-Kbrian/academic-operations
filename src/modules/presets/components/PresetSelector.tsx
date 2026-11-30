import React, { useState } from 'react';
import type {
  CbePathway,
  CbeSubjectPreset,
} from '../types';
import { CBE_SUBJECT_PRESETS } from '../cbeSubjectPresets';

export interface PresetSelectorProps {
  activePresetId: string | null;
  hasUnsavedConstraintEdits: boolean;
  onApplyPreset: (preset: CbeSubjectPreset) => void;
}

const PATHWAY_BADGE_STYLES: Record<CbePathway, { label: string; className: string }> = {
  CORE: {
    label: 'Core',
    className: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  STEM: {
    label: 'STEM',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  SOCIAL_SCIENCES: {
    label: 'Social Sciences',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  ARTS_SPORTS_SCIENCE: {
    label: 'Arts & Sports',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
};

export const PresetSelector: React.FC<PresetSelectorProps> = ({
  activePresetId,
  hasUnsavedConstraintEdits,
  onApplyPreset,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    activePresetId ?? CBE_SUBJECT_PRESETS[0].id
  );
  const [pendingConfirmPreset, setPendingConfirmPreset] =
    useState<CbeSubjectPreset | null>(null);

  const selectedPreset =
    CBE_SUBJECT_PRESETS.find((p) => p.id === selectedId) ?? CBE_SUBJECT_PRESETS[0];

  const lockedLabCount = selectedPreset.subjects.filter(
    (s) => s.constraints.exclusiveFacilityLock
  ).length;

  const regularTeacherCap = selectedPreset.roleCaps.find(
    (c) => c.role === 'REGULAR_TEACHER'
  )?.maxWeeklyLessons;

  const handleTriggerApply = () => {
    if (hasUnsavedConstraintEdits) {
      setPendingConfirmPreset(selectedPreset);
      return;
    }
    onApplyPreset(selectedPreset);
  };

  const handleConfirmOverwrite = () => {
    if (!pendingConfirmPreset) return;
    onApplyPreset(pendingConfirmPreset);
    setPendingConfirmPreset(null);
  };

  return (
    <section
      aria-labelledby="preset-selector-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div>
          <h2
            id="preset-selector-heading"
            className="text-base font-semibold text-slate-900"
          >
            Kenyan Senior School CBE Presets
          </h2>
          <p className="text-xs text-slate-500">
            Load KICD learning areas, lab locks, and TSC role caps into the workspace.
          </p>
        </div>
        {activePresetId && (
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            Active:{' '}
            {CBE_SUBJECT_PRESETS.find((p) => p.id === activePresetId)?.label ??
              'Custom'}
          </span>
        )}
      </div>

      {/* Preset Cards */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {CBE_SUBJECT_PRESETS.map((preset) => {
          const isSelected = preset.id === selectedPreset.id;
          const isCurrent = preset.id === activePresetId;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setSelectedId(preset.id);
                setPendingConfirmPreset(null);
              }}
              className={`flex flex-col justify-between rounded-lg border p-4 text-left transition ${
                isSelected
                  ? 'border-slate-900 bg-slate-50/70 ring-1 ring-slate-900'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/40'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {preset.label}
                  </span>
                  {isCurrent && (
                    <span className="shrink-0 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700">
                      Loaded
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-medium text-slate-600">
                  {preset.schoolProfile}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  {preset.description}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 pt-2">
                {preset.supportedPathways.map((pathway) => {
                  const badge = PATHWAY_BADGE_STYLES[pathway];
                  return (
                    <span
                      key={pathway}
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Preset Summary & Apply Bar */}
      <div className="mt-4 flex flex-col justify-between gap-3 rounded-lg bg-slate-50 p-3.5 sm:flex-row sm:items-center">
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
          <div>
            <dt className="inline font-medium text-slate-800">Subjects: </dt>
            <dd className="inline">{selectedPreset.subjects.length} learning areas</dd>
          </div>
          <div>
            <dt className="inline font-medium text-slate-800">Lab Locks: </dt>
            <dd className="inline">{lockedLabCount} exclusive facilities</dd>
          </div>
          <div>
            <dt className="inline font-medium text-slate-800">Regular Teacher Cap: </dt>
            <dd className="inline">{regularTeacherCap ?? 27} lessons/wk</dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={handleTriggerApply}
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
        >
          Apply Preset to Workspace
        </button>
      </div>

      {/* Overwrite Guard Banner */}
      {pendingConfirmPreset && (
        <div
          role="alert"
          className="mt-3 flex flex-col justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 sm:flex-row sm:items-center"
        >
          <span>
            Applying <strong>{pendingConfirmPreset.label}</strong> will replace your
            unsaved TSC role cap and constraint rules.
          </span>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setPendingConfirmPreset(null)}
              className="rounded border border-amber-300 bg-white px-2.5 py-1 font-medium text-amber-900 hover:bg-amber-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmOverwrite}
              className="rounded bg-amber-900 px-2.5 py-1 font-semibold text-white hover:bg-amber-800"
            >
              Overwrite &amp; Apply
            </button>
          </div>
        </div>
      )}
    </section>
  );
};