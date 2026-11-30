import { useState } from "react";
import { ArrowDown, ArrowUp, Clock, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { BellSlot, SlotKind } from "../types/workload";
import { KENYAN_DAY } from "../storage";

interface BellScheduleEditorProps {
  bell: BellSlot[];
  onChangeBell: (nextBell: BellSlot[]) => void;
}

export function BellScheduleEditor({ bell, onChangeBell }: BellScheduleEditorProps) {
  const [label, setLabel] = useState("");
  const [start, setStart] = useState("15:20");
  const [end, setEnd] = useState("16:00");
  const [kind, setKind] = useState<SlotKind>("lesson");

  const lessonCount = bell.filter((s) => s.kind === "lesson").length;
  const breakCount = bell.filter((s) => s.kind === "break").length;

  function handleAddSlot(e: React.FormEvent) {
    e.preventDefault();
    const trimmedLabel = label.trim();
    if (!trimmedLabel || !start.trim() || !end.trim()) return;

    const nextNumber = lessonCount + 1;
    const newSlot: BellSlot = {
      id:
        kind === "lesson"
          ? `p${nextNumber}-${crypto.randomUUID().slice(0, 4)}`
          : `b-${crypto.randomUUID().slice(0, 6)}`,
      label: kind === "lesson" ? trimmedLabel.replace(/^p/i, "") : trimmedLabel,
      start: start.trim(),
      end: end.trim(),
      kind,
    };

    onChangeBell([...bell, newSlot]);
    setLabel("");
  }

  function updateSlot(id: string, patch: Partial<BellSlot>) {
    onChangeBell(bell.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot)));
  }

  function moveSlot(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= bell.length) return;
    const copy = [...bell];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChangeBell(copy);
  }

  function removeSlot(id: string) {
    onChangeBell(bell.filter((slot) => slot.id !== id));
  }

  function handleResetDefault() {
    onChangeBell(KENYAN_DAY.map((slot) => ({ ...slot })));
  }

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="rounded-2xl border border-border bg-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Clock className="size-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold">School Bell Schedule</h2>
            <p className="text-xs text-muted-foreground">
              {lessonCount} lesson periods · {breakCount} breaks / activities per day
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetDefault}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-background hover:bg-muted/50 px-3 text-xs font-semibold self-start sm:self-auto"
        >
          <RotateCcw className="size-3.5" />
          Reset to Kenyan Default
        </button>
      </div>

      {/* Add New Slot Form */}
      <form
        onSubmit={handleAddSlot}
        className="rounded-2xl border border-border bg-card p-5 space-y-3"
      >
        <h3 className="text-sm font-bold">Add Period or Break Slot</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
          <div>
            <label className="block text-xs font-semibold mb-1">Type</label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as SlotKind)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              <option value="lesson">Lesson Period</option>
              <option value="break">Break / Activity</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {kind === "lesson" ? "Period Label" : "Break Name"}
            </label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={kind === "lesson" ? "e.g. 10" : "e.g. Games"}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Start Time</label>
            <input
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">End Time</label>
            <input
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={!label.trim()}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <Plus className="size-4" /> Add Slot
          </button>
        </div>
      </form>

      {/* Slot Sequence List */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="divide-y divide-border/70">
          {bell.map((slot, index) => (
            <div
              key={slot.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 text-xs ${
                slot.kind === "break" ? "bg-muted/25" : "bg-background"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[11px] text-muted-foreground w-6">
                  #{index + 1}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    slot.kind === "lesson"
                      ? "bg-primary/10 text-primary"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                  }`}
                >
                  {slot.kind === "lesson" ? `Period ${slot.label}` : slot.label}
                </span>

                <input
                  value={slot.label}
                  onChange={(e) => updateSlot(slot.id, { label: e.target.value })}
                  aria-label={`Label for slot ${index + 1}`}
                  className="h-8 w-36 rounded-lg border border-input bg-background px-2.5 text-xs"
                />

                <div className="flex items-center gap-1.5 font-mono">
                  <input
                    type="time"
                    value={slot.start}
                    onChange={(e) => updateSlot(slot.id, { start: e.target.value })}
                    aria-label={`Start time for ${slot.label}`}
                    className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                  />
                  <span className="text-muted-foreground">–</span>
                  <input
                    type="time"
                    value={slot.end}
                    onChange={(e) => updateSlot(slot.id, { end: e.target.value })}
                    aria-label={`End time for ${slot.label}`}
                    className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => moveSlot(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${slot.label} up`}
                  className="rounded-lg p-1.5 hover:bg-muted disabled:opacity-30"
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSlot(index, 1)}
                  disabled={index === bell.length - 1}
                  aria-label={`Move ${slot.label} down`}
                  className="rounded-lg p-1.5 hover:bg-muted disabled:opacity-30"
                >
                  <ArrowDown className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeSlot(slot.id)}
                  aria-label={`Delete ${slot.label}`}
                  className="rounded-lg p-1.5 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}