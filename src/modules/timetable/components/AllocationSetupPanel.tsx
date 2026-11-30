import { useState } from "react";
import { CalendarOff, Plus, Upload } from "lucide-react";

export interface DraftAllocation {
  teacher: string;
  subject: string;
  className: string;
  perWeek: number;
  doubles: number;
  room?: string;
}

interface AllocationSetupPanelProps {
  onAddAllocation: (item: DraftAllocation) => void;
  onUploadFile: (file: File) => void;
  onApplyPreset: (presetKey: "morning-off" | "afternoon-off" | "friday-off") => void;
}

export function AllocationSetupPanel({
  onAddAllocation,
  onUploadFile,
  onApplyPreset,
}: AllocationSetupPanelProps) {
  const [teacher, setTeacher] = useState("");
  const [subject, setSubject] = useState("");
  const [className, setClassName] = useState("");
  const [perWeek, setPerWeek] = useState(5);
  const [doubles, setDoubles] = useState(0);
  const [room, setRoom] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!teacher.trim() || !subject.trim() || !className.trim() || perWeek < 1) return;
    onAddAllocation({
      teacher: teacher.trim(),
      subject: subject.trim(),
      className: className.trim(),
      perWeek,
      doubles: Math.max(0, doubles),
      room: room.trim() || undefined,
    });
    setSubject("");
    setClassName("");
    setRoom("");
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-bold">1. Import Allocations</h3>
        <p className="text-xs text-muted-foreground">
          Upload an <code>.xlsx</code> or <code>.csv</code> sheet with teacher, subject, class, and
          weekly lesson counts.
        </p>
        <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
          <Upload className="size-4" />
          <span>Upload .xlsx / .csv</span>
          <input
            type="file"
            accept=".xlsx,.csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadFile(f);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-card p-5 space-y-3"
      >
        <h3 className="text-sm font-bold">2. Add Manual Allocation</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            value={teacher}
            onChange={(e) => setTeacher(e.target.value)}
            placeholder="Teacher name"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
          />
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
          />
          <input
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Class (e.g. Form 3 East)"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
          />
          <input
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="Room / Lab (optional)"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
          />
          <input
            type="number"
            min={1}
            value={perWeek}
            onChange={(e) => setPerWeek(Number(e.target.value) || 1)}
            aria-label="Lessons per week"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-mono"
          />
          <input
            type="number"
            min={0}
            value={doubles}
            onChange={(e) => setDoubles(Number(e.target.value) || 0)}
            aria-label="Double periods"
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-mono"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/60 hover:bg-muted text-xs font-semibold"
        >
          <Plus className="size-4" /> Add Allocation
        </button>
      </form>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <CalendarOff className="size-4 text-primary" />
          <h3 className="text-sm font-bold">3. Availability Presets</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Apply common non-teaching windows without memorizing period codes.
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onApplyPreset("morning-off")}
            className="h-9 rounded-xl border border-border bg-background hover:bg-muted/50 px-3 text-left text-xs font-medium"
          >
            Morning unavailable (P1–P3)
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset("afternoon-off")}
            className="h-9 rounded-xl border border-border bg-background hover:bg-muted/50 px-3 text-left text-xs font-medium"
          >
            Afternoon unavailable (Post-Lunch)
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset("friday-off")}
            className="h-9 rounded-xl border border-border bg-background hover:bg-muted/50 px-3 text-left text-xs font-medium"
          >
            Friday off-duty / workshop
          </button>
        </div>
      </div>
    </div>
  );
}