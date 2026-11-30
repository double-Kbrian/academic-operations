import { useMemo, useState } from "react";
import { RotateCcw, Shield, UserCheck } from "lucide-react";
import type { WorkloadInput } from "../types";
import { TSC_MAX, TSC_TARGET } from "../constants";
import {
  computeWorkloadMetrics,
  type RoleCapacityOverride,
} from "../engine";

export type SchoolRolePresetKey =
  | "principal"
  | "deputy"
  | "hod"
  | "senior_teacher"
  | "teacher";

export interface SchoolRolePreset {
  key: SchoolRolePresetKey;
  roleLabel: string;
  targetLessons: number;
  maxLessons: number;
  description: string;
}

export const SCHOOL_ROLE_PRESETS: SchoolRolePreset[] = [
  {
    key: "principal",
    roleLabel: "Chief Principal",
    targetLessons: 6,
    maxLessons: 10,
    description: "Light executive teaching load focused on institutional leadership and supervision.",
  },
  {
    key: "deputy",
    roleLabel: "Deputy Principal",
    targetLessons: 12,
    maxLessons: 16,
    description: "Reduced load accounting for curriculum oversight, discipline, and daily operations.",
  },
  {
    key: "hod",
    roleLabel: "Head of Department (HOD)",
    targetLessons: 18,
    maxLessons: 22,
    description: "Departmental coordination, schemes/portfolio moderation, and lab/subject leadership.",
  },
  {
    key: "senior_teacher",
    roleLabel: "Senior Teacher / Coordinator",
    targetLessons: 22,
    maxLessons: 26,
    description: "Moderated teaching load for guidance, timetabling, or boarding/curriculum coordination.",
  },
  {
    key: "teacher",
    roleLabel: "Standard Classroom Teacher",
    targetLessons: TSC_TARGET,
    maxLessons: TSC_MAX,
    description: `Default TSC secondary school benchmark (${TSC_TARGET} target / ${TSC_MAX} max lessons/week).`,
  },
];

interface RoleCapacityPanelProps {
  workloadInput: WorkloadInput;
  roleCaps: Record<string, RoleCapacityOverride>;
  onChangeRoleCaps: (next: Record<string, RoleCapacityOverride>) => void;
}

export function RoleCapacityPanel({
  workloadInput,
  roleCaps,
  onChangeRoleCaps,
}: RoleCapacityPanelProps) {
  const [selectedTeacherKey, setSelectedTeacherKey] = useState<string>("");
  const [selectedPresetKey, setSelectedPresetKey] =
    useState<SchoolRolePresetKey>("hod");
  const [roleLabelsByKey, setRoleLabelsByKey] = useState<Record<string, string>>({});

  const metrics = useMemo(
    () => computeWorkloadMetrics(workloadInput, roleCaps),
    [workloadInput, roleCaps],
  );

  const activeKey =
    selectedTeacherKey && metrics.some((m) => m.key === selectedTeacherKey)
      ? selectedTeacherKey
      : (metrics[0]?.key ?? "");

  const activeTeacherMetric = useMemo(
    () => metrics.find((m) => m.key === activeKey) ?? null,
    [metrics, activeKey],
  );

  const activeOverride: RoleCapacityOverride = activeKey
    ? (roleCaps[activeKey] ?? {
        targetLessons: activeTeacherMetric?.targetLessons ?? TSC_TARGET,
        maxLessons: activeTeacherMetric?.maxLessons ?? TSC_MAX,
      })
    : {
        targetLessons: TSC_TARGET,
        maxLessons: TSC_MAX,
      };

  const activeRoleLabel = activeKey
    ? (roleLabelsByKey[activeKey] ??
      (roleCaps[activeKey] ? "Custom Role Override" : "Standard Classroom Teacher"))
    : "Standard Classroom Teacher";

  function setRoleLabelForKey(key: string, label: string) {
    if (!key) return;
    setRoleLabelsByKey((prev) => ({ ...prev, [key]: label }));
  }

  function updateTeacherOverride(key: string, patch: Partial<RoleCapacityOverride>) {
    if (!key) return;
    const current = roleCaps[key] ?? {
      targetLessons: TSC_TARGET,
      maxLessons: TSC_MAX,
    };
    const nextTarget = Math.max(
      0,
      Number(patch.targetLessons ?? current.targetLessons ?? TSC_TARGET),
    );
    const nextMax = Math.max(
      nextTarget,
      Number(patch.maxLessons ?? current.maxLessons ?? TSC_MAX),
    );

    onChangeRoleCaps({
      ...roleCaps,
      [key]: {
        ...current,
        ...patch,
        targetLessons: nextTarget,
        maxLessons: nextMax,
      },
    });
  }

  function applyPresetToSelected() {
    if (!activeKey) return;
    const preset = SCHOOL_ROLE_PRESETS.find((p) => p.key === selectedPresetKey);
    if (!preset) return;
    setRoleLabelForKey(activeKey, preset.roleLabel);
    updateTeacherOverride(activeKey, {
      targetLessons: preset.targetLessons,
      maxLessons: preset.maxLessons,
    });
  }

  function resetTeacherOverride(key: string) {
    if (!key) return;
    if (roleCaps[key]) {
      const next = { ...roleCaps };
      delete next[key];
      onChangeRoleCaps(next);
    }
    setRoleLabelsByKey((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function resetAllOverrides() {
    onChangeRoleCaps({});
    setRoleLabelsByKey({});
  }

  return (
    <div className="space-y-6">
      {/* Role Benchmark Reference Cards */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Shield className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">
                Role-Based TSC Target &amp; Max Lesson Overrides
              </h2>
              <p className="text-xs text-muted-foreground">
                Adjust weekly target and ceiling lessons for Principals, Deputies, HODs, Senior Teachers, and individual staff.
              </p>
            </div>
          </div>

          {Object.keys(roleCaps).length > 0 && (
            <button
              type="button"
              onClick={resetAllOverrides}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted/50 self-start sm:self-auto"
            >
              <RotateCcw className="size-3.5" /> Reset All ({Object.keys(roleCaps).length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {SCHOOL_ROLE_PRESETS.map((preset) => (
            <div
              key={preset.key}
              className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-1.5"
            >
              <div className="text-xs font-bold">{preset.roleLabel}</div>
              <div className="text-xs font-mono font-semibold text-primary tabular-nums">
                Target {preset.targetLessons} · Max {preset.maxLessons}
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                {preset.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Role Assignment Tool */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <UserCheck className="size-4 text-primary" />
          <h3 className="text-sm font-bold">Assign Role or Custom Load Cap</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="space-y-1">
            <label htmlFor="role-cap-teacher" className="text-xs font-semibold">
              Staff Member
            </label>
            <select
              id="role-cap-teacher"
              value={activeKey}
              onChange={(e) => setSelectedTeacherKey(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              {metrics.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.teacher} ({m.tscNo || "No TSC"})
                </option>
              ))}
              {!metrics.length && <option value="">No teachers in allocations</option>}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="role-cap-preset" className="text-xs font-semibold">
              Role Benchmark
            </label>
            <select
              id="role-cap-preset"
              value={selectedPresetKey}
              onChange={(e) =>
                setSelectedPresetKey(e.target.value as SchoolRolePresetKey)
              }
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              {SCHOOL_ROLE_PRESETS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.roleLabel} ({p.targetLessons}/{p.maxLessons})
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={applyPresetToSelected}
              disabled={!activeKey}
              className="h-9 flex-1 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              Apply Role
            </button>
            {activeKey && roleCaps[activeKey] && (
              <button
                type="button"
                onClick={() => resetTeacherOverride(activeKey)}
                className="h-9 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted/50"
              >
                Reset
              </button>
            )}
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/20 px-3 py-2 text-xs">
            <span className="text-muted-foreground">Planned Load: </span>
            <strong className="font-mono tabular-nums">
              {activeTeacherMetric?.plannedLessons ?? 0}
            </strong>{" "}
            <span className="text-muted-foreground">lessons/wk</span>
          </div>
        </div>

        {activeKey && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/70">
            <div className="space-y-1">
              <label htmlFor="custom-role-label" className="text-xs font-medium">
                Role Title
              </label>
              <input
                id="custom-role-label"
                value={activeRoleLabel}
                onChange={(e) => setRoleLabelForKey(activeKey, e.target.value)}
                placeholder="e.g. HOD Sciences"
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="custom-target-lessons" className="text-xs font-medium">
                Weekly Target Lessons
              </label>
              <input
                id="custom-target-lessons"
                type="number"
                min={0}
                max={45}
                value={activeOverride.targetLessons ?? TSC_TARGET}
                onChange={(e) =>
                  updateTeacherOverride(activeKey, {
                    targetLessons: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="custom-max-lessons" className="text-xs font-medium">
                Weekly Max Cap
              </label>
              <input
                id="custom-max-lessons"
                type="number"
                min={0}
                max={45}
                value={activeOverride.maxLessons ?? TSC_MAX}
                onChange={(e) =>
                  updateTeacherOverride(activeKey, {
                    maxLessons: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono tabular-nums"
              />
            </div>
          </div>
        )}
      </div>

      {/* Staff Capacity Table */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold">Staff Capacity Matrix ({metrics.length})</h3>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full border-collapse text-xs min-w-[680px]">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-muted-foreground">
                <th className="py-2.5 px-3">Teacher</th>
                <th className="py-2.5 px-3">Role / Department</th>
                <th className="py-2.5 px-3 text-right">Planned</th>
                <th className="py-2.5 px-3 text-right">Target</th>
                <th className="py-2.5 px-3 text-right">Max Cap</th>
                <th className="py-2.5 px-3 text-center">Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {metrics.map((m) => {
                const hasOverride = Boolean(roleCaps[m.key]);
                const rowRoleLabel =
                  roleLabelsByKey[m.key] ??
                  (hasOverride ? "Custom Role Override" : "Standard Classroom Teacher");
                return (
                  <tr
                    key={m.key}
                    onClick={() => setSelectedTeacherKey(m.key)}
                    className={`cursor-pointer transition-colors ${
                      m.key === activeKey ? "bg-primary/5" : "hover:bg-muted/30"
                    }`}
                  >
                    <td className="py-2.5 px-3 font-semibold">
                      <div>{m.teacher}</div>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        {m.tscNo || "No TSC"}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium">{rowRoleLabel}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {m.department}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {m.plannedLessons}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {m.targetLessons}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {m.maxLessons}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {hasOverride ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            resetTeacherOverride(m.key);
                          }}
                          className="rounded-lg border border-border bg-muted/50 hover:bg-muted px-2 py-1 text-[11px] font-semibold"
                        >
                          Clear Override
                        </button>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          TSC Default
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!metrics.length && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No teacher allocations available yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}