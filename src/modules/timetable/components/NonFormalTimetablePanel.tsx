import { useMemo, useState } from "react";
import {
  CalendarClock,
  Moon,
  Printer,
  RefreshCw,
  Sun,
  Sunrise,
} from "lucide-react";
import type { Allocation, TeacherException } from "../types/workload";
import {
  ALL_NON_FORMAL_DAYS,
  createDefaultSchoolNonFormalConfig,
  generateNonFormalTimetable,
  type NonFormalDayKey,
  type NonFormalScheduleResult,
  type SchoolNonFormalConfig,
  WEEKDAY_KEYS,
  WEEKEND_KEYS,
  normalizeSchoolName,
} from "../nonformal-scheduler";

interface NonFormalTimetablePanelProps {
  schoolName: string;
  allocations: Allocation[];
  exceptions: TeacherException[];
  configsBySchool: Record<string, SchoolNonFormalConfig>;
  scheduleBySchool: Record<string, NonFormalScheduleResult>;
  onSaveConfig: (school: string, nextConfig: SchoolNonFormalConfig) => void;
  onSaveSchedule: (school: string, result: NonFormalScheduleResult) => void;
}

export function NonFormalTimetablePanel({
  schoolName,
  allocations,
  exceptions,
  configsBySchool,
  scheduleBySchool,
  onSaveConfig,
  onSaveSchedule,
}: NonFormalTimetablePanelProps) {
  const [filterKind, setFilterKind] = useState<
    "all" | "morning-prep" | "evening-prep" | "weekend-remedial"
  >("all");
  const currentSchool = schoolName.trim() || "Default School";

  const config: SchoolNonFormalConfig = useMemo(
    () => {
      const savedConfig = Object.entries(configsBySchool).find(
        ([name]) => normalizeSchoolName(name) === normalizeSchoolName(currentSchool),
      )?.[1];
      return savedConfig ?? createDefaultSchoolNonFormalConfig(currentSchool);
    },
    [configsBySchool, currentSchool],
  );

  const schedule: NonFormalScheduleResult | null = Object.entries(
    scheduleBySchool,
  ).find(
    ([name]) => normalizeSchoolName(name) === normalizeSchoolName(currentSchool),
  )?.[1] ?? null;

  function patchConfig(patch: Partial<SchoolNonFormalConfig>) {
    onSaveConfig(currentSchool, {
      ...config,
      ...patch,
      schoolName: currentSchool,
    });
  }

  function toggleDayInList(
    list: NonFormalDayKey[],
    day: NonFormalDayKey,
  ): NonFormalDayKey[] {
    return list.includes(day)
      ? list.filter((d) => d !== day)
      : [...list, day];
  }

  function handleGenerate() {
    const generated = generateNonFormalTimetable(config, allocations, exceptions);
    onSaveSchedule(currentSchool, generated);
  }

  const filteredEntries = useMemo(() => {
    if (!schedule) return [];
    if (filterKind === "all") return schedule.entries;
    return schedule.entries.filter((e) => e.kind === filterKind);
  }, [schedule, filterKind]);

  const activeDays = useMemo(() => {
    const daysPresent = new Set(filteredEntries.map((e) => e.day));
    return ALL_NON_FORMAL_DAYS.filter((d) => daysPresent.has(d));
  }, [filteredEntries]);

  const distinctSessionRows = useMemo(() => {
    const map = new Map<string, { kind: string; label: string; timeRange: string }>();
    for (const entry of filteredEntries) {
      const k = `${entry.kind}|${entry.label}|${entry.timeRange}`;
      if (!map.has(k)) {
        map.set(k, {
          kind: entry.kind,
          label: entry.label,
          timeRange: entry.timeRange,
        });
      }
    }
    return Array.from(map.values());
  }, [filteredEntries]);

  return (
    <div className="space-y-6">
      {/* School Selector & Generator Header */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <CalendarClock className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">
                Remedial Timetable
              </h2>
              <p className="text-xs text-muted-foreground">
                Configure morning prep, evening prep, and weekend remedial sessions tailored to each school.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs font-semibold">
              {currentSchool}
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <RefreshCw className="size-3.5" /> Generate Remedial Timetable
            </button>

            {schedule && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted/50"
              >
                <Printer className="size-3.5" /> Print
              </button>
            )}
          </div>
        </div>

        {/* School Window Rules */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-1">
          {/* Morning Prep */}
          <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
            <label className="flex items-center justify-between text-xs font-bold cursor-pointer">
              <span className="inline-flex items-center gap-1.5">
                <Sunrise className="size-4 text-amber-500" /> Morning Prep
              </span>
              <input
                type="checkbox"
                checked={config.includeMorningPrep}
                onChange={(e) =>
                  patchConfig({ includeMorningPrep: e.target.checked })
                }
                className="size-4 accent-primary"
              />
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[11px] text-muted-foreground">Start</label>
                <input
                  type="time"
                  value={config.morningPrepStart}
                  onChange={(e) =>
                    patchConfig({ morningPrepStart: e.target.value })
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-input bg-background px-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">End</label>
                <input
                  type="time"
                  value={config.morningPrepEnd}
                  onChange={(e) =>
                    patchConfig({ morningPrepEnd: e.target.value })
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-input bg-background px-2 font-mono text-xs"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {WEEKDAY_KEYS.map((d) => {
                const active = config.morningPrepDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      patchConfig({
                        morningPrepDays: toggleDayInList(
                          config.morningPrepDays,
                          d,
                        ),
                      })
                    }
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Evening Prep */}
          <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
            <label className="flex items-center justify-between text-xs font-bold cursor-pointer">
              <span className="inline-flex items-center gap-1.5">
                <Moon className="size-4 text-indigo-500" /> Evening Prep
              </span>
              <input
                type="checkbox"
                checked={config.includeEveningPrep}
                onChange={(e) =>
                  patchConfig({ includeEveningPrep: e.target.checked })
                }
                className="size-4 accent-primary"
              />
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[11px] text-muted-foreground">Start</label>
                <input
                  type="time"
                  value={config.eveningPrepStart}
                  onChange={(e) =>
                    patchConfig({ eveningPrepStart: e.target.value })
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-input bg-background px-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">End</label>
                <input
                  type="time"
                  value={config.eveningPrepEnd}
                  onChange={(e) =>
                    patchConfig({ eveningPrepEnd: e.target.value })
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-input bg-background px-2 font-mono text-xs"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {WEEKDAY_KEYS.map((d) => {
                const active = config.eveningPrepDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      patchConfig({
                        eveningPrepDays: toggleDayInList(
                          config.eveningPrepDays,
                          d,
                        ),
                      })
                    }
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weekend Remedial */}
          <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
            <label className="flex items-center justify-between text-xs font-bold cursor-pointer">
              <span className="inline-flex items-center gap-1.5">
                <Sun className="size-4 text-emerald-500" /> Weekend Remedial
              </span>
              <input
                type="checkbox"
                checked={config.includeWeekendRemedial}
                onChange={(e) =>
                  patchConfig({ includeWeekendRemedial: e.target.checked })
                }
                className="size-4 accent-primary"
              />
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-[11px] text-muted-foreground">Start</label>
                <input
                  type="time"
                  value={config.weekendStartTime}
                  onChange={(e) =>
                    patchConfig({ weekendStartTime: e.target.value })
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-input bg-background px-1.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Slots/Day</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={config.weekendSlotsPerDay}
                  onChange={(e) =>
                    patchConfig({
                      weekendSlotsPerDay: Math.max(
                        1,
                        Number(e.target.value) || 1,
                      ),
                    })
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-input bg-background px-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Mins</label>
                <input
                  type="number"
                  min={30}
                  max={180}
                  step={15}
                  value={config.weekendSlotMinutes}
                  onChange={(e) =>
                    patchConfig({
                      weekendSlotMinutes: Math.max(
                        30,
                        Number(e.target.value) || 90,
                      ),
                    })
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-input bg-background px-2 font-mono text-xs"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1">
                {WEEKEND_KEYS.map((d) => {
                  const active = config.weekendDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        patchConfig({
                          weekendDays: toggleDayInList(config.weekendDays, d),
                        })
                      }
                      className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold border ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border"
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-muted-foreground">Max/wk:</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={config.maxSessionsPerTeacherPerWeek}
                  onChange={(e) =>
                    patchConfig({
                      maxSessionsPerTeacherPerWeek: Math.max(
                        1,
                        Number(e.target.value) || 6,
                      ),
                    })
                  }
                  className="h-7 w-12 rounded-md border border-input bg-background px-1.5 text-center font-mono text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Generated Remedial Grid */}
      {schedule ? (
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">
                {schedule.schoolName} — Prep &amp; Remedial Timetable
              </h3>
              <p className="text-xs text-muted-foreground font-mono">
                {schedule.entries.length} scheduled block(s) · {schedule.unassignedCount} duty self-study block(s)
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", "All Sessions"],
                  ["morning-prep", "Morning Prep"],
                  ["evening-prep", "Evening Prep"],
                  ["weekend-remedial", "Weekend Remedial"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterKind(key)}
                  className={`h-8 rounded-lg px-3 text-xs font-semibold ${
                    filterKind === key
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full border-collapse text-xs min-w-[760px]">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="p-2.5 text-left font-semibold sticky left-0 bg-muted z-10 border-r border-border">
                    Session
                  </th>
                  {activeDays.map((day) => (
                    <th
                      key={day}
                      className="p-2.5 text-left font-semibold border-l border-border/60"
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {distinctSessionRows.map((row) => (
                  <tr key={`${row.kind}|${row.label}|${row.timeRange}`}>
                    <th className="p-2.5 text-left sticky left-0 bg-card z-10 border-r border-border whitespace-nowrap">
                      <div className="font-semibold">{row.label}</div>
                      <div className="text-[10px] font-mono text-muted-foreground">
                        {row.timeRange}
                      </div>
                    </th>
                    {activeDays.map((day) => {
                      const cell = filteredEntries.find(
                        (e) =>
                          e.day === day &&
                          e.kind === row.kind &&
                          e.label === row.label &&
                          e.timeRange === row.timeRange,
                      );
                      return (
                        <td
                          key={`${row.label}-${day}`}
                          className="p-2 border-l border-border/50 align-top"
                        >
                          {cell ? (
                            <div className="rounded-lg border border-border/80 bg-muted/20 p-2 space-y-0.5">
                              <div className="font-bold text-foreground">
                                {cell.subject}
                              </div>
                              <div className="text-[11px] font-medium text-primary">
                                {cell.className}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {cell.teacher}
                                {cell.room ? ` · ${cell.room}` : ""}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              —
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
          Configure morning prep, evening prep, or weekend remedial times for{" "}
          <strong>{currentSchool}</strong> and click <strong>Generate Remedial Timetable</strong>.
        </div>
      )}
    </div>
  );
}