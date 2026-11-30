import { useState } from "react";
import { CalendarOff, Plus, ShieldCheck, Trash2 } from "lucide-react";
import type { BellSlot, Rules, TeacherException } from "../types/workload";
import { DAYS, DEFAULT_MAX_PER_DAY } from "../storage";

export const EXCEPTION_REASONS = [
  "Admin / HOD duties",
  "Off-duty day",
  "TPD / Workshop",
  "Medical",
  "Other",
] as const;

interface RulesAndExceptionsPanelProps {
  teachers: string[];
  bell: BellSlot[];
  rules: Rules;
  exceptions: TeacherException[];
  onUpdateRules: (patch: Partial<Rules>) => void;
  onUpdateExceptions: (next: TeacherException[]) => void;
}

export function RulesAndExceptionsPanel({
  teachers,
  bell,
  rules,
  exceptions,
  onUpdateRules,
  onUpdateExceptions,
}: RulesAndExceptionsPanelProps) {
  const [selectedTeacher, setSelectedTeacher] = useState<string>(teachers[0] ?? "");
  const [selectedDays, setSelectedDays] = useState<number[]>([0]);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]); // empty => whole day
  const [reason, setReason] = useState<string>(EXCEPTION_REASONS[0]);

  const lessonSlots = bell.filter((s) => s.kind === "lesson");
  const lunchIdx = bell.findIndex((s) => /lunch/i.test(s.label));

  const presets: Array<{ label: string; slots: string[] }> = [
    { label: "Whole day", slots: [] },
    { label: "Morning (P1–P3)", slots: ["p1", "p2", "p3"] },
    {
      label: "Mid-day",
      slots: lessonSlots
        .filter((s) => {
          const idx = bell.indexOf(s);
          return idx > 3 && (lunchIdx < 0 || idx < lunchIdx);
        })
        .map((s) => s.id),
    },
    {
      label: "Afternoon",
      slots: lessonSlots.filter((s) => lunchIdx >= 0 && bell.indexOf(s) > lunchIdx).map((s) => s.id),
    },
  ];

  function toggleDay(dayIdx: number) {
    setSelectedDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort((a, b) => a - b),
    );
  }

  function handleAddException(e: React.FormEvent) {
    e.preventDefault();
    const teacherName = (selectedTeacher || teachers[0] || "").trim();
    if (!teacherName || selectedDays.length === 0) return;

    const entry: TeacherException = {
      id: `ex-${crypto.randomUUID()}`,
      teacher: teacherName,
      days: selectedDays,
      slots: selectedSlots,
      reason,
      active: true,
    };

    onUpdateExceptions([...exceptions, entry]);
    setSelectedSlots([]);
  }

  function toggleExceptionActive(id: string) {
    onUpdateExceptions(
      exceptions.map((ex) => (ex.id === id ? { ...ex, active: !ex.active } : ex)),
    );
  }

  function removeException(id: string) {
    onUpdateExceptions(exceptions.filter((ex) => ex.id !== id));
  }

  function formatDays(days: number[]) {
    return days.map((d) => DAYS[d]?.slice(0, 3) ?? String(d)).join(", ");
  }

  function formatSlots(slots: string[]) {
    return slots.length ? slots.map((s) => s.toUpperCase()).join(", ") : "Whole day";
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: School Scheduling Rules */}
      <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <ShieldCheck className="size-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold">Scheduling Rules</h2>
            <p className="text-xs text-muted-foreground">
              Guardrails applied whenever the timetable generator runs.
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <label className="flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 p-3 cursor-pointer">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold">Avoid back-to-back different sciences</div>
              <p className="text-[11px] text-muted-foreground">
                Prevents a class from taking two separate science subjects consecutively without a break.
              </p>
            </div>
            <input
              type="checkbox"
              checked={rules.noBackToBackSciences}
              onChange={(e) => onUpdateRules({ noBackToBackSciences: e.target.checked })}
              className="mt-0.5 size-4 accent-primary"
            />
          </label>

          <label className="flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 p-3 cursor-pointer">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold">Schedule PE / Games in afternoon slots</div>
              <p className="text-[11px] text-muted-foreground">
                Restricts Physical Education and games allocations to post-lunch lesson periods.
              </p>
            </div>
            <input
              type="checkbox"
              checked={rules.peAfternoonOnly}
              onChange={(e) => onUpdateRules({ peAfternoonOnly: e.target.checked })}
              className="mt-0.5 size-4 accent-primary"
            />
          </label>

          <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1.5">
            <label htmlFor="max-per-day-input" className="block text-xs font-semibold">
              Max Daily Lessons per Teacher
            </label>
            <p className="text-[11px] text-muted-foreground">
              Caps the maximum number of periods any teacher can be assigned in a single day.
            </p>
            <input
              id="max-per-day-input"
              type="number"
              min={1}
              max={lessonSlots.length || 9}
              value={rules.maxPerDay}
              onChange={(e) =>
                onUpdateRules({
                  maxPerDay: Math.max(1, Number(e.target.value) || DEFAULT_MAX_PER_DAY),
                })
              }
              className="h-9 w-28 rounded-xl border border-input bg-background px-3 text-xs font-mono"
            />
          </div>
        </div>
      </div>

      {/* Right: Teacher Availability Exceptions */}
      <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <CalendarOff className="size-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold">Teacher Availability Exceptions</h2>
            <p className="text-xs text-muted-foreground">
              Block specific days or period windows for HOD duties, workshops, or leave.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddException} className="space-y-3 rounded-xl border border-border/80 bg-muted/15 p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Teacher</label>
              <select
                value={selectedTeacher || teachers[0] || ""}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
              >
                {teachers.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                {!teachers.length && <option value="">No teachers yet</option>}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Reason</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
              >
                {EXCEPTION_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold mb-1.5">Days</span>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((day, idx) => {
                const active = selectedDays.includes(idx);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold mb-1.5">Window Preset</span>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => {
                const isSame =
                  preset.slots.length === selectedSlots.length &&
                  preset.slots.every((s) => selectedSlots.includes(s));
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setSelectedSlots(preset.slots)}
                    className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                      isSame
                        ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border-amber-500/50"
                        : "bg-background text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={!(selectedTeacher || teachers[0]) || selectedDays.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              <Plus className="size-4" /> Add Exception
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {exceptions.map((ex) => (
            <div
              key={ex.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs"
            >
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {ex.teacher}{" "}
                  <span className="text-muted-foreground font-normal">· {ex.reason}</span>
                </div>
                <div className="text-[11px] font-mono text-muted-foreground">
                  {formatDays(ex.days)} · {formatSlots(ex.slots)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleExceptionActive(ex.id)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                    ex.active
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                      : "bg-muted text-muted-foreground border-border"
                  }`}
                >
                  {ex.active ? "Active" : "Paused"}
                </button>
                <button
                  type="button"
                  onClick={() => removeException(ex.id)}
                  aria-label={`Remove exception for ${ex.teacher}`}
                  className="rounded-lg p-1.5 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
          {!exceptions.length && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No teacher availability exceptions configured.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}