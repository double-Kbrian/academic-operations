import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  GraduationCap,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { BellSlot, Rules } from "../timetable";
import {
  INSTITUTION_PRESET_LIST,
  INSTITUTION_PRESETS,
  type InstitutionPresetId,
} from "./institution-presets";
import type { SchoolNonFormalConfig } from "../timetable";

export interface SchoolOnboardingProfile {
  presetId: InstitutionPresetId;
  schoolName: string;
  schoolCode: string;
  regionOrCounty: string;
  institutionTier: string;
  scheduleMode: "Boarding" | "Mixed / Hybrid" | "Day / Non-Boarding";
  streams: string[];
  bell: BellSlot[];
  rules: Rules;
  roleCapPresets: Array<{
    id: string;
    label: string;
    override: {
      targetLessons: number;
      maxLessons: number;
    };
  }>;
  nonFormalConfig: SchoolNonFormalConfig;
}

interface SchoolOnboardingPanelProps {
  currentSchoolName: string;
  currentBell: BellSlot[];
  onCompleteOnboarding: (
    profile: SchoolOnboardingProfile,
  ) => void;
}

const DEFAULT_STREAMS_BY_PRESET: Record<InstitutionPresetId, string[]> = {
  "kenya-cbe-tsc": ["Grade 10A", "Grade 10B", "Grade 11A", "Grade 12A"],
  "cambridge-igcse": ["Year 7A", "Year 8A", "IGCSE 10A", "AS/A Level"],
  "general-custom": ["Section A", "Section B", "Section C"],
};

const TIER_OPTIONS_BY_PRESET: Record<InstitutionPresetId, string[]> = {
  "kenya-cbe-tsc": [
    "Senior School / CBE",
    "National School",
    "Extra-County School",
    "County / Sub-County School",
  ],
  "cambridge-igcse": [
    "Lower Secondary (Checkpoint)",
    "IGCSE / Upper Secondary",
    "AS & A Level Sixth Form",
  ],
  "general-custom": [
    "Secondary / High School",
    "Technical / Vocational College",
    "Academy / Institute",
  ],
};

export function SchoolOnboardingPanel({
  currentSchoolName,
  currentBell,
  onCompleteOnboarding,
}: SchoolOnboardingPanelProps) {
  const [presetId, setPresetId] = useState<InstitutionPresetId>("kenya-cbe-tsc");
  const [schoolName, setSchoolName] = useState(
    currentSchoolName || "Utawala Senior School",
  );
  const [schoolCode, setSchoolCode] = useState("KE-SS-042");
  const [regionOrCounty, setRegionOrCounty] = useState("Nairobi");
  const [institutionTier, setInstitutionTier] = useState<string>(
    TIER_OPTIONS_BY_PRESET["kenya-cbe-tsc"][0],
  );
  const [scheduleMode, setScheduleMode] =
    useState<SchoolOnboardingProfile["scheduleMode"]>("Mixed / Hybrid");
  const [streams, setStreams] = useState<string[]>(
    DEFAULT_STREAMS_BY_PRESET["kenya-cbe-tsc"],
  );
  const [newStream, setNewStream] = useState("");
  const [syncBellFromPreset, setSyncBellFromPreset] = useState(true);
  const [enablePrepWindows, setEnablePrepWindows] = useState(true);
  const [enableWeekendRemedial, setEnableWeekendRemedial] = useState(true);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const activePreset = INSTITUTION_PRESETS[presetId];
  const tierOptions = TIER_OPTIONS_BY_PRESET[presetId];

  function handleSelectPreset(nextPresetId: InstitutionPresetId) {
    const preset = INSTITUTION_PRESETS[nextPresetId];
    const presetDefaultNf = preset.nonFormalConfig(
      schoolName.trim() || "Institution",
    );

    setPresetId(nextPresetId);
    setStreams(DEFAULT_STREAMS_BY_PRESET[nextPresetId]);
    setInstitutionTier(TIER_OPTIONS_BY_PRESET[nextPresetId][0]);
    setEnablePrepWindows(
      presetDefaultNf.includeMorningPrep || presetDefaultNf.includeEveningPrep,
    );
    setEnableWeekendRemedial(presetDefaultNf.includeWeekendRemedial);
  }

  function handleAddStream() {
    const clean = newStream.trim();
    if (!clean) return;
    if (!streams.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setStreams((prev) => [...prev, clean]);
    }
    setNewStream("");
  }

  function handleRemoveStream(streamName: string) {
    setStreams((prev) => prev.filter((s) => s !== streamName));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = schoolName.trim() || "Unnamed Institution";
    const preset = INSTITUTION_PRESETS[presetId];

    const chosenBell = syncBellFromPreset
      ? preset.bell
      : currentBell.length
        ? currentBell
        : preset.bell;

    const baseNonFormal = preset.nonFormalConfig(cleanName);
    const nonFormalConfig: SchoolNonFormalConfig = {
      ...baseNonFormal,
      includeMorningPrep:
        enablePrepWindows &&
        scheduleMode !== "Day / Non-Boarding" &&
        baseNonFormal.includeMorningPrep,
      includeEveningPrep: enablePrepWindows,
      includeWeekendRemedial: enableWeekendRemedial,
    };

    const roleCapPresets = preset.rolePresets.map((rp) => ({
      id: rp.id,
      label: rp.label,
      override: {
        targetLessons: rp.targetLessons,
        maxLessons: rp.maxLessons,
      },
    }));

    const profile: SchoolOnboardingProfile = {
      presetId,
      schoolName: cleanName,
      schoolCode: schoolCode.trim(),
      regionOrCounty: regionOrCounty.trim(),
      institutionTier,
      scheduleMode,
      streams,
      bell: chosenBell,
      rules: preset.rules,
      roleCapPresets,
      nonFormalConfig,
    };

    onCompleteOnboarding(profile);

    setSavedBanner(
      `Activated "${cleanName}" using ${preset.name} (${institutionTier} · ${scheduleMode}) with ${streams.length} stream(s).`,
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Building2 className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Institution Onboarding Setup</h2>
              <p className="text-xs text-muted-foreground">
                Start with Kenyan CBE / TSC defaults or switch to Cambridge or General / Custom templates for any institution.
              </p>
            </div>
          </div>
        </div>

        {/* Institution Preset Selector Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {INSTITUTION_PRESET_LIST.map((preset) => {
            const selected = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`text-left rounded-xl border p-3.5 transition-all space-y-1.5 ${
                  selected
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border bg-muted/20 hover:bg-muted/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{preset.name}</span>
                  {selected && (
                    <span className="rounded-full bg-primary text-primary-foreground px-2 py-0.5 text-[10px] font-semibold">
                      Active
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-mono text-primary tabular-nums">
                  Default Load: {preset.defaultTargetLessons} target /{" "}
                  {preset.defaultMaxLessons} max
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>

        {savedBanner && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{savedBanner}</span>
          </div>
        )}

        {/* Institution Identity & Classification */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="onboard-school-name" className="text-xs font-semibold">
              Institution Name
            </label>
            <input
              id="onboard-school-name"
              required
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="e.g. Utawala Senior School or Greenvale Academy"
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="onboard-school-code" className="text-xs font-semibold">
              Institution / Exam Code
            </label>
            <input
              id="onboard-school-code"
              value={schoolCode}
              onChange={(e) => setSchoolCode(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-mono"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="onboard-region" className="text-xs font-semibold">
              County / Region / City
            </label>
            <input
              id="onboard-region"
              value={regionOrCounty}
              onChange={(e) => setRegionOrCounty(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="onboard-tier" className="text-xs font-semibold">
              Institution Level / Track
            </label>
            <select
              id="onboard-tier"
              value={institutionTier}
              onChange={(e) => setInstitutionTier(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              {tierOptions.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="onboard-mode" className="text-xs font-semibold">
              Attendance / Boarding Mode
            </label>
            <select
              id="onboard-mode"
              value={scheduleMode}
              onChange={(e) =>
                setScheduleMode(
                  e.target.value as SchoolOnboardingProfile["scheduleMode"],
                )
              }
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              <option value="Boarding">Boarding</option>
              <option value="Mixed / Hybrid">Mixed / Hybrid</option>
              <option value="Day / Non-Boarding">Day / Non-Boarding</option>
            </select>
          </div>
        </div>

        {/* Streams / Classes Configuration */}
        <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold inline-flex items-center gap-1.5">
              <Layers className="size-4 text-primary" /> Initial Classes / Streams (
              {streams.length})
            </span>
            <span className="text-[11px] text-muted-foreground">
              Preset: {activePreset.name}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {streams.map((st) => (
              <span
                key={st}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold"
              >
                <GraduationCap className="size-3.5 text-primary" />
                {st}
                <button
                  type="button"
                  onClick={() => handleRemoveStream(st)}
                  aria-label={`Remove ${st}`}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2 max-w-md">
            <input
              value={newStream}
              onChange={(e) => setNewStream(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddStream();
                }
              }}
              placeholder="Add class, form, grade, or cohort..."
              className="h-8 flex-1 rounded-lg border border-input bg-background px-3 text-xs"
            />
            <button
              type="button"
              onClick={handleAddStream}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background hover:bg-muted px-3 text-xs font-semibold"
            >
              <Plus className="size-3.5" /> Add
            </button>
          </div>
        </div>

        {/* Schedule & Non-Formal Defaults */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-xs cursor-pointer">
            <span className="font-medium">
              Apply preset bell ({activePreset.bell.filter((s) => s.kind === "lesson").length} periods)
            </span>
            <input
              type="checkbox"
              checked={syncBellFromPreset}
              onChange={(e) => setSyncBellFromPreset(e.target.checked)}
              className="size-4 accent-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-xs cursor-pointer">
            <span className="font-medium">Enable prep / study windows</span>
            <input
              type="checkbox"
              checked={enablePrepWindows}
              onChange={(e) => setEnablePrepWindows(e.target.checked)}
              className="size-4 accent-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-xs cursor-pointer">
            <span className="font-medium">Enable weekend remedial sessions</span>
            <input
              type="checkbox"
              checked={enableWeekendRemedial}
              onChange={(e) => setEnableWeekendRemedial(e.target.checked)}
              className="size-4 accent-primary"
            />
          </label>
        </div>

        <div className="flex justify-end pt-2 border-t border-border/70">
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Sparkles className="size-4" /> Save &amp; Activate Institution Profile
          </button>
        </div>
      </div>
    </form>
  );
}