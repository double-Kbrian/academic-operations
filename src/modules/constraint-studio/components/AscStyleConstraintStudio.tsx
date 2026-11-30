import { useMemo, useState, type FormEvent } from "react";
import {
  Ban,
  BookOpen,
  CheckCircle2,
  Clock,
  Plus,
  SlidersHorizontal,
  Trash2,
  Users,
} from "lucide-react";
import type {
  Allocation,
  BellSlot,
  Rules,
  TeacherException,
} from "../../timetable";
import { DAYS, DEFAULT_MAX_PER_DAY } from "../../timetable";

export interface SubjectConstraintProfile {
  subject: string;
  requiresLabOrRoom: boolean;
  preferAfternoon: boolean;
  maxPerDay: number;
  allowDoubles: boolean;
  requiredDoubleLessons?: number;
  facility?: string;
  exclusiveFacilityLock?: boolean;
  prepLoadMultiplier?: number;
}

interface AscStyleConstraintStudioProps {
  allocations: Allocation[];
  bell: BellSlot[];
  rules: Rules;
  exceptions: TeacherException[];
  subjectProfiles: Record<string, SubjectConstraintProfile>;
  onUpdateRules: (patch: Partial<Rules>) => void;
  onUpdateExceptions: (next: TeacherException[]) => void;
  onUpdateSubjectProfiles: (next: Record<string, SubjectConstraintProfile>) => void;
}

type StudioSection = "matrix" | "subjects" | "teachers";

export function AscStyleConstraintStudio({
  allocations,
  bell,
  rules,
  exceptions,
  subjectProfiles,
  onUpdateRules,
  onUpdateExceptions,
  onUpdateSubjectProfiles,
}: AscStyleConstraintStudioProps) {
  const [section, setSection] = useState<StudioSection>("matrix");
  const [newSubject, setNewSubject] = useState("");

  const lessonSlots = useMemo(
    () => bell.filter((s) => s.kind === "lesson"),
    [bell],
  );

  const teachers = useMemo(
    () =>
      Array.from(
        new Set(allocations.map((a) => a.teacher.trim()).filter(Boolean)),
      ).sort(),
    [allocations],
  );

  const subjects = useMemo(
    () => {
      const byName = new Map<string, string>();
      for (const name of [
        ...allocations.map((a) => a.subject.trim()),
        ...Object.entries(subjectProfiles).map(
          ([name, profile]) => profile.subject.trim() || name.trim(),
        ),
      ]) {
        if (name && !byName.has(name.toLowerCase())) {
          byName.set(name.toLowerCase(), name);
        }
      }
      return Array.from(byName.values()).sort((a, b) => a.localeCompare(b));
    },
    [allocations, subjectProfiles],
  );

  const [activeTeacher, setActiveTeacher] = useState<string>(
    () => teachers[0] ?? "",
  );
  const currentTeacher =
    activeTeacher && teachers.includes(activeTeacher)
      ? activeTeacher
      : (teachers[0] ?? "");

  // Build quick lookup of blocked (day, slotId) cells for the active teacher
  const blockedCellSet = useMemo(() => {
    const set = new Set<string>();
    if (!currentTeacher) return set;

    for (const ex of exceptions) {
      if (!ex.active) continue;
      if (ex.teacher.trim().toLowerCase() !== currentTeacher.toLowerCase()) {
        continue;
      }
      const targetDays = ex.days.length ? ex.days : DAYS.map((_, idx) => idx);
      const targetSlots = ex.slots.length
        ? ex.slots
        : lessonSlots.map((s) => s.id);

      for (const d of targetDays) {
        for (const slotId of targetSlots) {
          set.add(`${d}|${slotId}`);
        }
      }
    }
    return set;
  }, [exceptions, currentTeacher, lessonSlots]);

  function getSubjectProfile(subj: string): SubjectConstraintProfile {
    const savedProfile = Object.entries(subjectProfiles).find(
      ([key, profile]) =>
        key.trim().toLowerCase() === subj.toLowerCase() ||
        profile.subject.trim().toLowerCase() === subj.toLowerCase(),
    )?.[1];
    return (
      savedProfile ?? {
        subject: subj,
        requiresLabOrRoom: /chem|phy|bio|ict|comp|agri|home|art|wood|metal/i.test(
          subj,
        ),
        preferAfternoon: /pe|games|phy\s*ed|music|drama|club/i.test(subj),
        maxPerDay: 2,
        allowDoubles: true,
      }
    );
  }

  function upsertSubjectProfile(
    subj: string,
    patch: Partial<SubjectConstraintProfile>,
  ) {
    const base = getSubjectProfile(subj);
    const normalizedSubject = subj.trim().toLowerCase();
    const profilesWithoutSubject = Object.fromEntries(
      Object.entries(subjectProfiles).filter(
        ([key, profile]) =>
          key.trim().toLowerCase() !== normalizedSubject &&
          profile.subject.trim().toLowerCase() !== normalizedSubject,
      ),
    );
    onUpdateSubjectProfiles({
      ...profilesWithoutSubject,
      [subj]: { ...base, ...patch },
    });
  }

  function handleAddSubject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const subject = newSubject.trim();
    if (!subject || subjects.some((item) => item.toLowerCase() === subject.toLowerCase())) {
      return;
    }

    onUpdateSubjectProfiles({
      ...subjectProfiles,
      [subject]: getSubjectProfile(subject),
    });
    setNewSubject("");
  }

  function removeSubjectRules(subject: string) {
    const normalizedSubject = subject.trim().toLowerCase();
    onUpdateSubjectProfiles(
      Object.fromEntries(
        Object.entries(subjectProfiles).filter(
          ([key, profile]) =>
            key.trim().toLowerCase() !== normalizedSubject &&
            profile.subject.trim().toLowerCase() !== normalizedSubject,
        ),
      ),
    );
  }

  function setTeacherBlockedCells(
    teacherName: string,
    nextBlocked: Set<string>,
    reason = "Custom time-off grid",
  ) {
    const otherExceptions = exceptions.filter(
      (ex) =>
        !(
          ex.active &&
          ex.teacher.trim().toLowerCase() === teacherName.toLowerCase() &&
          ex.reason === reason
        ),
    );

    if (nextBlocked.size === 0) {
      onUpdateExceptions(otherExceptions);
      return;
    }

    // Group blocked slots by day so compact TeacherException records are emitted
    const byDay = new Map<number, string[]>();
    for (const key of nextBlocked) {
      const [dStr, slotId] = key.split("|");
      const dayIdx = Number(dStr);
      const list = byDay.get(dayIdx) ?? [];
      if (!list.includes(slotId)) list.push(slotId);
      byDay.set(dayIdx, list);
    }

    const grouped: TeacherException[] = [];
    for (const [dayIdx, slots] of byDay.entries()) {
      const isFullDay =
        lessonSlots.length > 0 &&
        lessonSlots.every((ls) => slots.includes(ls.id));
      grouped.push({
        id: `ex-grid-${teacherName.toLowerCase().replace(/\s+/g, "-")}-d${dayIdx}-${crypto.randomUUID().slice(0, 4)}`,
        teacher: teacherName,
        days: [dayIdx],
        slots: isFullDay ? [] : slots,
        reason,
        active: true,
      });
    }

    onUpdateExceptions([...otherExceptions, ...grouped]);
  }

  function toggleCell(dayIdx: number, slotId: string) {
    if (!currentTeacher) return;
    const next = new Set(blockedCellSet);
    const key = `${dayIdx}|${slotId}`;
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setTeacherBlockedCells(currentTeacher, next);
  }

  function toggleWholeDay(dayIdx: number) {
    if (!currentTeacher || !lessonSlots.length) return;
    const next = new Set(blockedCellSet);
    const allBlocked = lessonSlots.every((s) => next.has(`${dayIdx}|${s.id}`));
    for (const s of lessonSlots) {
      const k = `${dayIdx}|${s.id}`;
      if (allBlocked) next.delete(k);
      else next.add(k);
    }
    setTeacherBlockedCells(currentTeacher, next);
  }

  function toggleWholePeriod(slotId: string) {
    if (!currentTeacher) return;
    const next = new Set(blockedCellSet);
    const allBlocked = DAYS.every((_, dIdx) => next.has(`${dIdx}|${slotId}`));
    for (let dIdx = 0; dIdx < DAYS.length; dIdx += 1) {
      const k = `${dIdx}|${slotId}`;
      if (allBlocked) next.delete(k);
      else next.add(k);
    }
    setTeacherBlockedCells(currentTeacher, next);
  }

  function clearTeacherMatrix() {
    if (!currentTeacher) return;
    const remaining = exceptions.filter(
      (ex) => ex.teacher.trim().toLowerCase() !== currentTeacher.toLowerCase(),
    );
    onUpdateExceptions(remaining);
  }

  const teacherStats = useMemo(() => {
    return teachers.map((t) => {
      const tAllocs = allocations.filter(
        (a) => a.teacher.trim().toLowerCase() === t.toLowerCase(),
      );
      const totalLessons = tAllocs.reduce((sum, a) => sum + a.perWeek, 0);
      const totalDoubles = tAllocs.reduce((sum, a) => sum + a.doubles, 0);
      const tExceptions = exceptions.filter(
        (ex) =>
          ex.active && ex.teacher.trim().toLowerCase() === t.toLowerCase(),
      );
      return {
        teacher: t,
        totalLessons,
        totalDoubles,
        classes: Array.from(new Set(tAllocs.map((a) => a.className))).length,
        activeExceptions: tExceptions.length,
      };
    });
  }, [teachers, allocations, exceptions]);

  return (
    <div className="space-y-6">
      {/* Top Global Schedule & Constraint Bar */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <SlidersHorizontal className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">
                Timetable Constraint &amp; Time-Grid Studio
              </h2>
              <p className="text-xs text-muted-foreground">
                Fast matrix time-off editing, subject policies, and teacher load guardrails in one workspace.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["matrix", "Time-Off Matrix", Clock],
                ["subjects", "Subjects & Rules", BookOpen],
                ["teachers", "Teachers & Load", Users],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSection(key)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                  section === key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Global Rules Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-xs cursor-pointer">
            <span className="font-medium">No back-to-back sciences</span>
            <input
              type="checkbox"
              checked={rules.noBackToBackSciences}
              onChange={(e) =>
                onUpdateRules({ noBackToBackSciences: e.target.checked })
              }
              className="size-4 accent-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-xs cursor-pointer">
            <span className="font-medium">PE / Games afternoon only</span>
            <input
              type="checkbox"
              checked={rules.peAfternoonOnly}
              onChange={(e) =>
                onUpdateRules({ peAfternoonOnly: e.target.checked })
              }
              className="size-4 accent-primary"
            />
          </label>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-xs">
            <label htmlFor="studio-max-per-day" className="font-medium">
              Max lessons / teacher / day
            </label>
            <input
              id="studio-max-per-day"
              type="number"
              min={1}
              max={lessonSlots.length || 9}
              value={rules.maxPerDay}
              onChange={(e) =>
                onUpdateRules({
                  maxPerDay: Math.max(
                    1,
                    Number(e.target.value) || DEFAULT_MAX_PER_DAY,
                  ),
                })
              }
              className="h-7 w-16 rounded-lg border border-input bg-background px-2 text-right font-mono text-xs"
            />
          </div>
        </div>
      </div>

      {/* Section 1: Interactive Day x Period Matrix (aSc-inspired Time-Off Grid) */}
      {section === "matrix" && (
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor="matrix-teacher-select"
                className="text-xs font-semibold"
              >
                Teacher Grid:
              </label>
              <select
                id="matrix-teacher-select"
                value={currentTeacher}
                onChange={(e) => setActiveTeacher(e.target.value)}
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium"
              >
                {teachers.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                {!teachers.length && (
                  <option value="">No teachers in allocations</option>
                )}
              </select>
              <span className="text-xs text-muted-foreground font-mono">
                {blockedCellSet.size} blocked slot(s)
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="size-3.5" /> Available
              </span>
              <span className="inline-flex items-center gap-1.5 text-destructive">
                <Ban className="size-3.5" /> Unavailable
              </span>
              {currentTeacher && (
                <button
                  type="button"
                  onClick={clearTeacherMatrix}
                  className="rounded-lg border border-border px-2.5 py-1 font-semibold hover:bg-muted/50"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Click any period cell to toggle availability. Click a{" "}
            <strong>day name</strong> to toggle the whole day, or a{" "}
            <strong>period header (P1–P9)</strong> to toggle that period across the week.
          </p>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="p-2.5 text-left font-semibold sticky left-0 bg-muted z-10 border-r border-border">
                    Day
                  </th>
                  {lessonSlots.map((slot) => (
                    <th
                      key={slot.id}
                      className="p-2 text-center border-l border-border/60 min-w-[84px]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleWholePeriod(slot.id)}
                        disabled={!currentTeacher}
                        title={`Toggle P${slot.label} across all days`}
                        className="w-full rounded-lg py-1 hover:bg-background/80 transition-colors"
                      >
                        <div className="font-semibold">P{slot.label}</div>
                        <div className="text-[10px] font-normal text-muted-foreground">
                          {slot.start}
                        </div>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((dayName, dayIdx) => (
                  <tr key={dayName} className="border-t border-border/70">
                    <th className="p-2.5 text-left font-semibold sticky left-0 bg-card z-10 border-r border-border whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleWholeDay(dayIdx)}
                        disabled={!currentTeacher}
                        title={`Toggle all periods on ${dayName}`}
                        className="text-left hover:text-primary transition-colors"
                      >
                        {dayName}
                      </button>
                    </th>
                    {lessonSlots.map((slot) => {
                      const blocked = blockedCellSet.has(`${dayIdx}|${slot.id}`);
                      return (
                        <td
                          key={slot.id}
                          className="p-1.5 text-center border-l border-border/50"
                        >
                          <button
                            type="button"
                            disabled={!currentTeacher}
                            onClick={() => toggleCell(dayIdx, slot.id)}
                            aria-label={`${dayName} P${slot.label} ${blocked ? "unavailable" : "available"}`}
                            className={`h-9 w-full rounded-lg text-[11px] font-semibold transition-colors ${
                              blocked
                                ? "bg-destructive/15 text-destructive border border-destructive/40"
                                : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/20"
                            }`}
                          >
                            {blocked ? "OFF" : "OK"}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Section 2: Subject-Level Constraint Profiles */}
      {section === "subjects" && (
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold">Subject Constraint Profiles</h3>
            <p className="text-xs text-muted-foreground">
              Configure per-subject daily caps, double-period eligibility, room/lab requirements, and afternoon preference.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Subjects used by allocations stay listed after their saved rules are removed and use defaults.
            </p>
          </div>

          <form
            onSubmit={handleAddSubject}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="New subject name"
              aria-label="New subject name"
              className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-xs"
            />
            <button
              type="submit"
              disabled={
                !newSubject.trim() ||
                subjects.some(
                  (subject) =>
                    subject.toLowerCase() === newSubject.trim().toLowerCase(),
                )
              }
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              <Plus className="size-4" /> Add Subject
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full border-collapse text-xs min-w-[740px]">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-muted-foreground">
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3 text-center">Max / Day</th>
                  <th className="py-2.5 px-3 text-center">Doubles</th>
                  <th className="py-2.5 px-3 text-center">Lab / Room</th>
                  <th className="py-2.5 px-3 text-center">Afternoon Bias</th>
                  <th className="py-2.5 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {subjects.map((subj) => {
                  const prof = getSubjectProfile(subj);
                  const hasSavedProfile = Object.entries(subjectProfiles).some(
                    ([key, profile]) =>
                      key.trim().toLowerCase() === subj.toLowerCase() ||
                      profile.subject.trim().toLowerCase() === subj.toLowerCase(),
                  );
                  return (
                    <tr key={subj} className="hover:bg-muted/25">
                      <td className="py-2.5 px-3 font-semibold">{subj}</td>
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={prof.maxPerDay}
                          onChange={(e) =>
                            upsertSubjectProfile(subj, {
                              maxPerDay: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="h-8 w-16 rounded-lg border border-input bg-background px-2 text-center font-mono"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={prof.allowDoubles}
                          onChange={(e) =>
                            upsertSubjectProfile(subj, {
                              allowDoubles: e.target.checked,
                            })
                          }
                          className="size-4 accent-primary"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={prof.requiresLabOrRoom}
                          onChange={(e) =>
                            upsertSubjectProfile(subj, {
                              requiresLabOrRoom: e.target.checked,
                            })
                          }
                          className="size-4 accent-primary"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={prof.preferAfternoon}
                          onChange={(e) =>
                            upsertSubjectProfile(subj, {
                              preferAfternoon: e.target.checked,
                            })
                          }
                          className="size-4 accent-primary"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => removeSubjectRules(subj)}
                          disabled={!hasSavedProfile}
                          aria-label={`Remove saved rules for ${subj}`}
                          title={
                            hasSavedProfile
                              ? "Remove saved rules; allocations are kept and use default settings."
                              : "No saved rules to remove."
                          }
                          className="rounded-lg p-1.5 text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {!subjects.length && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No subjects yet. Add a subject or import allocations first.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Section 3: Teacher Load & Exception Summary */}
      {section === "teachers" && (
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold">
              Teacher Load &amp; Exception Overview
            </h3>
            <p className="text-xs text-muted-foreground">
              Select a teacher to jump directly into their interactive Day × Period time-off matrix.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {teacherStats.map((item) => (
              <div
                key={item.teacher}
                className="rounded-xl border border-border bg-background p-4 flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-xs font-bold">{item.teacher}</div>
                  <div className="text-[11px] font-mono text-muted-foreground">
                    {item.totalLessons} lessons/wk · {item.totalDoubles} doubles ·{" "}
                    {item.classes} classes
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {item.activeExceptions} active exception rule(s)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTeacher(item.teacher);
                    setSection("matrix");
                  }}
                  className="rounded-xl border border-border bg-muted/50 hover:bg-muted px-3 py-1.5 text-xs font-semibold shrink-0"
                >
                  Edit Grid
                </button>
              </div>
            ))}
            {!teacherStats.length && (
              <p className="col-span-full py-8 text-center text-xs text-muted-foreground">
                No teachers found in current allocations.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}