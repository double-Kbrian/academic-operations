import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FolderCog,
  GraduationCap,
  Grid,
  HardDrive,
  Layers,
  RefreshCw,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  DAYS,
  DEFAULT_RULES,
  KENYAN_DAY,
  findConflicts,
  generateTimetable,
  applyConflictSuggestion,
  type ConflictResolutionSuggestion,
  type Allocation,
  type BellSlot,
  type PlannerState,
  type Rules,
  type SubjectSchedulingConstraints,
  type TeacherException,
} from "./modules/timetable";
import {
  computeWorkloadMetrics,
  canonicalTeacherKey,
  simulateNewTeacherRebalance,
  type RoleCapacityOverride,
  buildRebalancingSimulation,
  type RebalancingSimulationResult,
  type WorkloadInput,
  TSC_MAX,
  TSC_TARGET,
  RoleCapacityPanel,
  RebalancePreviewPanel,
  WorkloadOverview,
  type TeacherLoadRow,
  RebalancingPreviewModal,
} from "./modules/role-capacity";
import { useOnlineStatus } from "./lib/offline-sync";
import { downloadAllocationTemplate, parseRosterFile } from "./modules/roster-import";
import {
  AllocationSetupPanel,
  type DraftAllocation,
  AllocationRegisterTable,
  BellScheduleEditor,
  RulesAndExceptionsPanel,
  ConflictResolutionPanel,
  TimetableMatrix,
  type ScheduledLessonItem,
  PrintableTimetableSheets,
  NonFormalTimetablePanel,
} from "./modules/timetable";
import { SchoolOnboardingPanel } from "./modules/school-onboarding";
import {
  AscStyleConstraintStudio,
  type SubjectConstraintProfile,
} from "./modules/constraint-studio";
import {
  normalizeSchoolName,
  type NonFormalScheduleResult,
  type SchoolNonFormalConfig,
} from "./modules/timetable";
import {
  DEFAULT_MODULE,
  MODULE_DEFAULT_TAB,
  canRoleAccessTab,
  ROLE_DEFAULT_TAB,
  readModuleFromHash,
  TAB_TO_MODULE,
  writeModuleToHash,
  type AppRole,
  type AppModuleId,
  type AppSubTab,
} from "./modules/navigation";
import { ResultsGenerationCentre } from "./modules/assessment/components/ResultsGenerationCentre";
import { AssessmentLandingDashboard } from "./modules/assessment/components/AssessmentLandingDashboard";
import { TeacherAssessmentDashboard } from "./modules/assessment/components/TeacherAssessmentDashboard";
import { MarksEntrySheet } from "./modules/assessment/components/MarksEntrySheet";
import { ExamOfficerDashboard } from "./modules/assessment/components/ExamOfficerDashboard";
import { LearnerProfileAnalytics } from "./modules/assessment/components/LearnerProfileAnalytics";
import { CompetencyAnalyticsView } from "./modules/assessment/components/CompetencyAnalyticsView";
import { ClassStreamAnalytics } from "./modules/assessment/components/ClassStreamAnalytics";
import { ExaminerAnalyticsSuite } from "./modules/assessment/components/ExaminerAnalyticsSuite";
import { browserTimetableRepository } from "./data/repositories/browser-timetable-repository";
import { demoAssessmentRepository } from "./data/repositories/demo-assessment-repository";
import { demoPortfolioRepository } from "./data/repositories/demo-portfolio-repository";
import {
  appendAssessmentEvidence,
  replaceAssessmentMarks,
  reviewAssessmentSubmission,
  setAssessmentSubmissionStatus,
} from "./data/services/assessment-workflows";
import { selectExaminerAnalyticsData } from "./data/services/assessment-reporting";
import {
  appendPortfolioEvidence,
  updatePortfolioProjectVerificationState,
} from "./data/services/portfolio-workflows";
import type { AssessmentSessionContext } from "./modules/assessment/access-control";
import type {
  AssessmentStoreState,
  LearnerEvidenceRecord,
  MarkEntry,
  SubmissionStatus,
} from "./modules/assessment/types";
import {
  formatFileSize,
  validateEvidenceFiles,
} from "./modules/portfolio/evidence-utils";
import { PresetSelector, type CbeSubjectPreset } from "./modules/presets";
import type {
  EvidenceVerificationState,
  PortfolioEvidenceItem,
  LearnerPortfolioData,
} from "./modules/portfolio/types";

const LearnerPortfolioView = lazy(() =>
  import("./modules/portfolio/LearnerPortfolioView").then((module) => ({
    default: module.LearnerPortfolioView,
  })),
);

type AppTab = AppSubTab;
const ROLE_CAPS_KEY = "twms-role-caps-v1";
const SUBJECT_PROFILES_KEY = "twms-subject-profiles-v1";
const NON_FORMAL_CONFIGS_KEY = "twms-non-formal-configs-v1";
const NON_FORMAL_SCHEDULES_KEY = "twms-non-formal-schedules-v1";
const SIDEBAR_COLLAPSED_KEY = "twms-sidebar-collapsed-v1";
const ACTIVE_CBE_PRESET_KEY = "twms-active-cbe-preset-v1";
const ASSESSMENT_TEACHER_SESSION: AssessmentSessionContext = {
  role: "subject_teacher",
  teacherId: "tch-kamau",
  userName: "Mr. Kamau Mwangi",
};
const ASSESSMENT_OFFICER_SESSION: AssessmentSessionContext = {
  role: "exam_officer",
  teacherId: "tch-exam-officer",
  userName: "Exam Officer",
};
const ASSESSMENT_ADMIN_SESSION: AssessmentSessionContext = {
  role: "school_admin",
  teacherId: "",
  userName: "School Administrator",
};

interface PendingWorkloadChange {
  roleCaps: Record<string, RoleCapacityOverride>;
  subjectProfiles: Record<string, SubjectConstraintProfile>;
  activePresetId: string | null;
  appliedPresetLabel: string | null;
  simulation: RebalancingSimulationResult;
  changeSummary: string[];
  discardRoleCapsDraftOnCancel: boolean;
}

function applyPresetSubjectProfiles(
  currentProfiles: Record<string, SubjectConstraintProfile>,
  preset: CbeSubjectPreset,
): Record<string, SubjectConstraintProfile> {
  const presetSubjectNames = new Set(
    preset.subjects.map((subject) => subject.name.trim().toLowerCase()),
  );
  const profiles = Object.fromEntries(
    Object.entries(currentProfiles).filter(
      ([key, profile]) =>
        !presetSubjectNames.has(key.trim().toLowerCase()) &&
        !presetSubjectNames.has(profile.subject.trim().toLowerCase()),
    ),
  );

  for (const subject of preset.subjects) {
    profiles[subject.name] = {
      subject: subject.name,
      requiresLabOrRoom: subject.constraints.facility !== "STANDARD_CLASSROOM",
      preferAfternoon:
        subject.constraints.preferredWindow === "AFTERNOON_PREFERRED",
      maxPerDay: 2,
      allowDoubles: true,
      requiredDoubleLessons: subject.constraints.requiredDoubleLessons,
      facility: subject.constraints.facility,
      exclusiveFacilityLock: subject.constraints.exclusiveFacilityLock,
      prepLoadMultiplier: subject.constraints.prepLoadMultiplier,
    };
  }

  return profiles;
}

function mapSubjectConstraintsForScheduling(
  profiles: Record<string, SubjectConstraintProfile>,
): SubjectSchedulingConstraints {
  return Object.fromEntries(
    Object.entries(profiles).map(([name, profile]) => [
      name.trim().toLowerCase(),
      {
        requiresLabOrRoom: profile.requiresLabOrRoom,
        preferAfternoon: profile.preferAfternoon,
        maxPerDay: profile.maxPerDay,
        allowDoubles: profile.allowDoubles,
        requiredDoubleLessons: profile.requiredDoubleLessons,
        facility: profile.facility,
        exclusiveFacilityLock: profile.exclusiveFacilityLock,
      },
    ]),
  );
}

function areRoleCapsEqual(
  left: Record<string, RoleCapacityOverride>,
  right: Record<string, RoleCapacityOverride>,
): boolean {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  return (
    leftKeys.length === rightKeys.length &&
    leftKeys.every(
      (key) =>
        right[key] !== undefined &&
        left[key].targetLessons === right[key].targetLessons &&
        left[key].maxLessons === right[key].maxLessons,
    )
  );
}

function mapPlannerWorkloadInput(
  allocations: Allocation[],
  timetable: PlannerState["timetable"],
  bell: BellSlot[],
): WorkloadInput {
  return {
    roster: allocations.map((allocation) => ({
      id: allocation.id,
      teacher: allocation.teacher,
      tscNo: allocation.tscNo,
      department: allocation.department,
      subject: allocation.subject,
      className: allocation.className,
      weeklyLessons: allocation.perWeek,
    })),
    placements:
      timetable?.placed.map((placement) => ({
        allocationId: placement.allocId,
        day: placement.day,
        slotId: placement.slot,
      })) ?? [],
    unplaced:
      timetable?.unplaced.map((item) => ({
        allocationId: item.allocId,
        missing: item.missing,
      })) ?? [],
    periods: bell.map((slot) => ({ id: slot.id })),
  };
}

function applyRosterTransfers(
  allocations: Allocation[],
  transfers: ReturnType<typeof simulateNewTeacherRebalance>["transfers"],
): Allocation[] {
  const transfersById = new Map(
    transfers.map((transfer) => [transfer.allocationId, transfer]),
  );
  return allocations.map((allocation) => {
    const transfer = transfersById.get(allocation.id);
    if (!transfer) return allocation;
    return {
      ...allocation,
      teacher: transfer.toTeacher,
      tscNo: transfer.toTscNo,
      department: transfer.toDepartment,
    };
  });
}

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function upsertSchoolRecord<T>(
  records: Record<string, T>,
  schoolName: string,
  value: T,
): Record<string, T> {
  const cleanName = schoolName.trim() || "Default School";
  const normalizedName = normalizeSchoolName(cleanName);
  const next: Record<string, T> = {};
  for (const [name, record] of Object.entries(records)) {
    if (normalizeSchoolName(name) !== normalizedName) {
      next[name] = record;
    }
  }
  next[cleanName] = value;
  return next;
}

function getInitialModule(role: AppRole): AppModuleId {
  const requestedTab = getRequestedTab();
  if (requestedTab) {
    return canRoleAccessTab(role, requestedTab)
      ? TAB_TO_MODULE[requestedTab]
      : TAB_TO_MODULE[ROLE_DEFAULT_TAB[role]];
  }
  const requestedModule = readModuleFromHash() || DEFAULT_MODULE;
  return canRoleAccessTab(role, MODULE_DEFAULT_TAB[requestedModule])
    ? requestedModule
    : TAB_TO_MODULE[ROLE_DEFAULT_TAB[role]];
}

function getRequestedTab(): AppTab | null {
  if (typeof window === "undefined") return null;
  const requestedTab = new URLSearchParams(window.location.search).get("tab");
  return requestedTab && Object.prototype.hasOwnProperty.call(TAB_TO_MODULE, requestedTab)
    ? (requestedTab as AppTab)
    : null;
}

function getInitialTab(role: AppRole): AppTab {
  const requestedTab = getRequestedTab();
  if (requestedTab && canRoleAccessTab(role, requestedTab)) return requestedTab;
  const initialModule = getInitialModule(role);
  const moduleTab = MODULE_DEFAULT_TAB[initialModule];
  return canRoleAccessTab(role, moduleTab) ? moduleTab : ROLE_DEFAULT_TAB[role];
}

export function App() {
  const isOnline = useOnlineStatus();
  const [state, setState] = useState<PlannerState>(() =>
    browserTimetableRepository.load(),
  );
  const [assessmentStore, setAssessmentStore] = useState<AssessmentStoreState>(() =>
    demoAssessmentRepository.load({
      timetableAllocations: state.allocs,
      schoolName: state.schoolName,
    }),
  );
  const [activeAssessmentId, setActiveAssessmentId] = useState<string | null>(null);
  const [portfolioData, setPortfolioData] = useState<LearnerPortfolioData>(() => ({
    ...demoPortfolioRepository.load(state.schoolName),
  }));
  const [roleCaps, setRoleCaps] = useState<Record<string, RoleCapacityOverride>>(() =>
    loadJsonStorage(ROLE_CAPS_KEY, {}),
  );
  const [roleCapsDraft, setRoleCapsDraft] = useState(roleCaps);
  const [subjectProfiles, setSubjectProfiles] = useState<
    Record<string, SubjectConstraintProfile>
  >(() => loadJsonStorage(SUBJECT_PROFILES_KEY, {}));
  const [activeCbePresetId, setActiveCbePresetId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ACTIVE_CBE_PRESET_KEY);
    } catch {
      return null;
    }
  });
  const [pendingWorkloadChange, setPendingWorkloadChange] =
    useState<PendingWorkloadChange | null>(null);
  const [nonFormalConfigs, setNonFormalConfigs] = useState<
    Record<string, SchoolNonFormalConfig>
  >(() => loadJsonStorage(NON_FORMAL_CONFIGS_KEY, {}));
  const [nonFormalSchedules, setNonFormalSchedules] = useState<
    Record<string, NonFormalScheduleResult>
  >(() => loadJsonStorage(NON_FORMAL_SCHEDULES_KEY, {}));
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
    } catch {
      return false;
    }
  });

  const [demoRole, setDemoRole] = useState<AppRole>("timetabler");
  const [moduleId, setModuleId] = useState<AppModuleId>(() => getInitialModule("timetabler"));
  const [tab, setTab] = useState<AppTab>(() => getInitialTab("timetabler"));
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [selectedTeacher, setSelectedTeacher] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const assessmentSession =
    demoRole === "exam_officer"
      ? ASSESSMENT_OFFICER_SESSION
      : demoRole === "school_admin"
        ? ASSESSMENT_ADMIN_SESSION
        : ASSESSMENT_TEACHER_SESSION;

  useEffect(() => {
    browserTimetableRepository.save(state);
  }, [state]);

  useEffect(() => {
    const refreshed = demoAssessmentRepository.load({
      timetableAllocations: state.allocs,
      schoolName: state.schoolName,
    });
    setAssessmentStore((prev) => ({
      ...prev,
      schoolName: refreshed.schoolName,
      assignments: refreshed.assignments,
    }));
  }, [state.allocs, state.schoolName]);

  useEffect(() => {
    writeModuleToHash(moduleId);
  }, [moduleId]);

  useEffect(() => {
    try {
      localStorage.setItem(ROLE_CAPS_KEY, JSON.stringify(roleCaps));
    } catch {
      /* ignore storage quota errors */
    }
  }, [roleCaps]);

  useEffect(() => {
    setRoleCapsDraft(roleCaps);
  }, [roleCaps]);

  useEffect(() => {
    try {
      localStorage.setItem(SUBJECT_PROFILES_KEY, JSON.stringify(subjectProfiles));
    } catch {
      /* ignore storage quota errors */
    }
  }, [subjectProfiles]);

  useEffect(() => {
    try {
      if (activeCbePresetId) {
        localStorage.setItem(ACTIVE_CBE_PRESET_KEY, activeCbePresetId);
      } else {
        localStorage.removeItem(ACTIVE_CBE_PRESET_KEY);
      }
    } catch {
      /* ignore storage quota errors */
    }
  }, [activeCbePresetId]);

  useEffect(() => {
    try {
      localStorage.setItem(NON_FORMAL_CONFIGS_KEY, JSON.stringify(nonFormalConfigs));
    } catch {
      /* ignore storage quota errors */
    }
  }, [nonFormalConfigs]);

  useEffect(() => {
    try {
      localStorage.setItem(NON_FORMAL_SCHEDULES_KEY, JSON.stringify(nonFormalSchedules));
    } catch {
      /* ignore storage quota errors */
    }
  }, [nonFormalSchedules]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(sidebarCollapsed));
    } catch {
      /* ignore storage quota errors */
    }
  }, [sidebarCollapsed]);

  const allocMap = useMemo(
    () => new Map(state.allocs.map((a) => [a.id, a])),
    [state.allocs],
  );

  const examinerAnalyticsData = useMemo(
    () => selectExaminerAnalyticsData(assessmentStore),
    [assessmentStore],
  );

  const workloadInput = useMemo(
    () => mapPlannerWorkloadInput(state.allocs, state.timetable, state.bell),
    [state.allocs, state.timetable, state.bell],
  );

  const metrics = useMemo(
    () => computeWorkloadMetrics(workloadInput, roleCaps),
    [workloadInput, roleCaps],
  );

  const conflicts = useMemo(
    () => (state.timetable ? findConflicts(state.timetable, state.allocs) : []),
    [state.timetable, state.allocs],
  );

  const unplacedCount = useMemo(
    () => state.timetable?.unplaced.reduce((sum, u) => sum + u.missing, 0) ?? 0,
    [state.timetable],
  );

  const totalWeeklyLessons = useMemo(
    () => state.allocs.reduce((sum, a) => sum + a.perWeek, 0),
    [state.allocs],
  );

  const classList = useMemo(
    () => Array.from(new Set(state.allocs.map((a) => a.className.trim()).filter(Boolean))).sort(),
    [state.allocs],
  );

  const teacherList = useMemo(
    () => Array.from(new Set(state.allocs.map((a) => a.teacher.trim()).filter(Boolean))).sort(),
    [state.allocs],
  );

  const loadRows: TeacherLoadRow[] = useMemo(
    () =>
      metrics.map((m) => ({
        id: m.key,
        name: m.teacher,
        tscNo: m.tscNo,
        department: m.department,
        primarySubject: `${m.distinctSubjects} subj · ${m.distinctClasses} cls · peak ${m.peakDailyLessons}/d`,
        assignedLessons: m.plannedLessons,
        targetLessons: m.targetLessons,
        maxLessons: m.maxLessons,
      })),
    [metrics],
  );

  const scheduledItems: ScheduledLessonItem[] = useMemo(() => {
    if (!state.timetable) return [];
    const clashSlots = new Set<string>();
    const seen = new Set<string>();
    for (const p of state.timetable.placed) {
      const a = allocMap.get(p.allocId);
      if (!a) continue;
      for (const k of [
        `t|${a.teacher.trim().toLowerCase()}|${p.day}|${p.slot}`,
        `c|${a.className.trim().toLowerCase()}|${p.day}|${p.slot}`,
        ...(a.room?.trim() ? [`r|${a.room.trim().toLowerCase()}|${p.day}|${p.slot}`] : []),
      ]) {
        if (seen.has(k)) clashSlots.add(`${p.day}|${p.slot}`);
        seen.add(k);
      }
    }

    return state.timetable.placed.flatMap((p) => {
      const a = allocMap.get(p.allocId);
      if (!a) return [];
      return [
        {
          id: `${p.allocId}-${p.day}-${p.slot}`,
          day: p.day,
          slotId: p.slot,
          subject: a.subject,
          teacher: a.teacher,
          className: a.className,
          room: a.room,
          hasConflict: clashSlots.has(`${p.day}|${p.slot}`),
        },
      ];
    });
  }, [state.timetable, allocMap]);

  function mutateInputs(updater: (prev: PlannerState) => PlannerState) {
    setState((prev) => {
      const next = updater(prev);
      return {
        ...next,
        needsRegeneration: next.timetable !== null,
      };
    });
  }

  function openWorkloadPreview(
    triggerLabel: string,
    nextRoleCaps: Record<string, RoleCapacityOverride>,
    nextSubjectProfiles: Record<string, SubjectConstraintProfile>,
    nextPresetId: string | null,
    discardRoleCapsDraftOnCancel: boolean,
    appliedPresetLabel: string | null = null,
    changeSummary: string[] = [],
  ) {
    setPendingWorkloadChange({
      roleCaps: nextRoleCaps,
      subjectProfiles: nextSubjectProfiles,
      activePresetId: nextPresetId,
      appliedPresetLabel,
      changeSummary,
      simulation: buildRebalancingSimulation(
        triggerLabel,
        workloadInput,
        workloadInput,
        roleCaps,
        nextRoleCaps,
      ),
      discardRoleCapsDraftOnCancel,
    });
  }

  function handlePreviewRoleCaps() {
    const changedTeacherCount = Array.from(new Set([
      ...Object.keys(roleCaps),
      ...Object.keys(roleCapsDraft),
    ])).filter((key) => {
      const current = roleCaps[key];
      const proposed = roleCapsDraft[key];
      return (
        current?.targetLessons !== proposed?.targetLessons ||
        current?.maxLessons !== proposed?.maxLessons
      );
    }).length;
    openWorkloadPreview(
      "Role-cap changes",
      roleCapsDraft,
      subjectProfiles,
      activeCbePresetId,
      true,
      null,
      [`Role-cap configuration for ${changedTeacherCount} teacher(s) will be updated.`],
    );
  }

  function handleApplyCbePreset(preset: CbeSubjectPreset) {
    const regularTeacherCap = preset.roleCaps.find(
      (cap) => cap.role === "REGULAR_TEACHER",
    );
    const nextRoleCaps = { ...roleCaps };
    if (regularTeacherCap) {
      for (const allocation of state.allocs) {
        const key = canonicalTeacherKey(allocation.teacher, allocation.tscNo);
        if (!nextRoleCaps[key]) {
          nextRoleCaps[key] = {
            targetLessons: regularTeacherCap.minWeeklyLessons,
            maxLessons: regularTeacherCap.maxWeeklyLessons,
          };
        }
      }
    }

    openWorkloadPreview(
      preset.label,
      nextRoleCaps,
      applyPresetSubjectProfiles(subjectProfiles, preset),
      preset.id,
      false,
      preset.label,
      [
        `${preset.subjects.length} CBE subject constraint profiles will be loaded.`,
        `${preset.subjects.filter((subject) => subject.constraints.facility !== "STANDARD_CLASSROOM").length} subjects require a specialized facility.`,
        ...(regularTeacherCap
          ? [
              `Unconfigured teachers will use a regular-teacher target/cap of ${regularTeacherCap.minWeeklyLessons}/${regularTeacherCap.maxWeeklyLessons} lessons per week.`,
            ]
          : []),
      ],
    );
  }

  function handleConfirmWorkloadChange(
    simulation: RebalancingSimulationResult,
  ) {
    if (!pendingWorkloadChange || pendingWorkloadChange.simulation !== simulation) {
      return;
    }
    const subjectProfilesChanged =
      pendingWorkloadChange.subjectProfiles !== subjectProfiles;
    setRoleCaps(pendingWorkloadChange.roleCaps);
    setRoleCapsDraft(pendingWorkloadChange.roleCaps);
    setSubjectProfiles(pendingWorkloadChange.subjectProfiles);
    setActiveCbePresetId(pendingWorkloadChange.activePresetId);
    if (subjectProfilesChanged) {
      mutateInputs((prev) => prev);
    }
    setNotice(
      pendingWorkloadChange.appliedPresetLabel
        ? `Applied the ${pendingWorkloadChange.appliedPresetLabel} CBE preset.`
        : "Applied the reviewed role-cap changes.",
    );
    setPendingWorkloadChange(null);
  }

  function handleCancelWorkloadChange() {
    if (pendingWorkloadChange?.discardRoleCapsDraftOnCancel) {
      setRoleCapsDraft(roleCaps);
    }
    setPendingWorkloadChange(null);
  }

  function handleRegenerate(nextAllocs?: Allocation[], nextBell?: BellSlot[]) {
    setState((prev) => {
      const targetAllocs = nextAllocs ?? prev.allocs;
      const targetBell = nextBell ?? prev.bell;
      const built = generateTimetable(
        targetAllocs,
        targetBell,
        prev.rules,
        prev.exceptions,
        30,
        mapSubjectConstraintsForScheduling(subjectProfiles),
      );
      const missing = built.unplaced.reduce((sum, u) => sum + u.missing, 0);
      setNotice(
        missing > 0
          ? `Timetable generated with ${missing} unplaced lesson(s) — check daily caps, rooms, or exceptions.`
          : `Timetable generated (${built.placed.length} lessons scheduled).`,
      );
      return {
        ...prev,
        allocs: targetAllocs,
        bell: targetBell,
        timetable: built,
        needsRegeneration: false,
      };
    });
  }

  function handleApplySuggestion(suggestion: ConflictResolutionSuggestion) {
    setState((prev) => {
      if (!prev.timetable) return prev;
      const updatedTimetable = applyConflictSuggestion(prev.timetable, suggestion);
      const remaining = findConflicts(updatedTimetable, prev.allocs).length;
      setNotice(
        `Moved ${suggestion.moveLabel} to ${suggestion.toDayName} ${suggestion.toSlotLabel} (${remaining} clash(es) remaining).`,
      );
      return {
        ...prev,
        timetable: updatedTimetable,
      };
    });
  }

  function handleAddAllocation(draft: DraftAllocation) {
    const item: Allocation = {
      id: `alloc-${crypto.randomUUID()}`,
      ...draft,
    };
    mutateInputs((prev) => ({ ...prev, allocs: [...prev.allocs, item] }));
    setNotice(`Added ${item.subject} for ${item.className} (${item.teacher}).`);
  }

  function handleUpdateAllocation(id: string, patch: Partial<Allocation>) {
    mutateInputs((prev) => ({
      ...prev,
      allocs: prev.allocs.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }

  function handleRemoveAllocation(id: string) {
    mutateInputs((prev) => ({
      ...prev,
      allocs: prev.allocs.filter((a) => a.id !== id),
    }));
  }

  function handleTabChange(nextTab: AppTab) {
    if (!canRoleAccessTab(demoRole, nextTab)) {
      setNotice("That dashboard is not available for the selected demo role.");
      return;
    }
    setTab(nextTab);
    setModuleId(TAB_TO_MODULE[nextTab]);
  }

  function handleRoleChange(nextRole: AppRole) {
    const nextTab = ROLE_DEFAULT_TAB[nextRole];
    setDemoRole(nextRole);
    setTab(nextTab);
    setModuleId(TAB_TO_MODULE[nextTab]);
    setActiveAssessmentId(null);
    setNotice(null);
  }

  function handleOpenAssessmentMarks(assessmentId: string) {
    setActiveAssessmentId(assessmentId);
    handleTabChange("assessment-marks");
  }

  function handleSaveAssessmentMarks(assessmentId: string, nextMarks: MarkEntry[]) {
    setAssessmentStore((prev) =>
      replaceAssessmentMarks(prev, assessmentId, nextMarks),
    );
  }

  function handleSubmitAssessment(assessmentId: string, status: SubmissionStatus) {
    setAssessmentStore((prev) =>
      setAssessmentSubmissionStatus(prev, assessmentId, status),
    );
  }

  function handleApproveAssessment(assessmentId: string) {
    setAssessmentStore((prev) =>
      reviewAssessmentSubmission(prev, assessmentId, {
        status: "approved",
        reviewedBy: ASSESSMENT_OFFICER_SESSION.userName,
        reviewedAt: new Date().toISOString(),
      }),
    );
  }

  function handleReturnAssessment(assessmentId: string, reason: string) {
    setAssessmentStore((prev) =>
      reviewAssessmentSubmission(prev, assessmentId, {
        status: "returned",
        reviewedBy: ASSESSMENT_OFFICER_SESSION.userName,
        reviewedAt: new Date().toISOString(),
        returnReason: reason,
      }),
    );
  }

  function handleAddAssessmentEvidence(record: LearnerEvidenceRecord) {
    setAssessmentStore((prev) => appendAssessmentEvidence(prev, record));
  }

  function handleUpdatePortfolioProjectState(
    projectId: string,
    nextState: EvidenceVerificationState,
  ) {
    if (
      demoRole !== "subject_teacher" ||
      (nextState !== "verified" && nextState !== "returned") ||
      !portfolioData.projects.some((project) => project.id === projectId)
    ) {
      setNotice("This portfolio action is not available for the current role.");
      return;
    }

    setPortfolioData((prev) =>
      updatePortfolioProjectVerificationState(prev, projectId, nextState),
    );
  }

  function handleAddPortfolioEvidence(
    projectId: string,
    evidenceItems: PortfolioEvidenceItem[],
  ) {
    const files = evidenceItems.flatMap((item) =>
      item.file ? [item.file] : [],
    );
    const validation = validateEvidenceFiles(files);
    const existingEvidenceIds = new Set(
      portfolioData.projects.flatMap((project) =>
        project.evidenceItems.flatMap((item) => (item.id ? [item.id] : [])),
      ),
    );
    const incomingEvidenceIds = evidenceItems.flatMap((item) =>
      item.id ? [item.id] : [],
    );
    const hasUniqueIds =
      incomingEvidenceIds.length === evidenceItems.length &&
      new Set(incomingEvidenceIds).size === incomingEvidenceIds.length &&
      incomingEvidenceIds.every((id) => !existingEvidenceIds.has(id));
    const projectExists = portfolioData.projects.some(
      (project) => project.id === projectId,
    );

    if (
      demoRole !== "subject_teacher" ||
      evidenceItems.length === 0 ||
      !projectExists ||
      files.length !== evidenceItems.length ||
      validation.rejected.length > 0 ||
      validation.accepted.length !== evidenceItems.length ||
      !hasUniqueIds
    ) {
      setNotice("Evidence could not be added: the role, project, or files are invalid.");
      return;
    }

    const verifiedEvidence = evidenceItems.map((item, index) => {
      const { file, type } = validation.accepted[index];
      return {
        ...item,
        id: `evidence-${crypto.randomUUID()}`,
        type,
        label: file.name,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        detail: `Uploaded ${new Date().toLocaleDateString()} · ${formatFileSize(file.size)}`,
        fileUrl: undefined,
        file,
      };
    });

    setPortfolioData((prev) =>
      appendPortfolioEvidence(prev, projectId, verifiedEvidence),
    );
  }

  async function handleUploadFile(file: File) {
    try {
      const { entries, errors } = await parseRosterFile(file);
      const allocations = entries.map((entry): Allocation => ({
        id: entry.id,
        teacher: entry.teacher,
        tscNo: entry.tscNo,
        department: entry.department,
        subject: entry.subject,
        className: entry.className,
        perWeek: entry.perWeek,
        doubles: entry.doubles,
        room: entry.room,
        periods: entry.periods,
        unavailable: entry.unavailable,
        prefer: entry.prefer,
      }));
      if (!allocations.length) {
        setNotice(errors[0] ?? "No valid allocations found in file.");
        return;
      }
      handleRegenerate(allocations);
      setNotice(
        errors.length
          ? `Imported ${allocations.length} rows (${errors.length} skipped: ${errors[0]}).`
          : `Imported ${allocations.length} allocations and generated timetable.`,
      );
      handleTabChange("workload");
    } catch (err) {
      setNotice((err as Error).message || "Failed to parse spreadsheet.");
    }
  }

  function handleApplyPreset(presetKey: "morning-off" | "afternoon-off" | "friday-off") {
    const targetTeacher = selectedTeacher || teacherList[0];
    if (!targetTeacher) {
      setNotice("Add or import a teacher allocation first before applying an availability preset.");
      return;
    }

    const newException: TeacherException =
      presetKey === "morning-off"
        ? {
            id: `ex-${crypto.randomUUID()}`,
            teacher: targetTeacher,
            days: [0, 1, 2, 3, 4],
            slots: ["p1", "p2", "p3"],
            reason: "Morning unavailable preset",
            active: true,
          }
        : presetKey === "afternoon-off"
          ? {
              id: `ex-${crypto.randomUUID()}`,
              teacher: targetTeacher,
              days: [0, 1, 2, 3, 4],
              slots: ["p8", "p9"],
              reason: "Afternoon unavailable preset",
              active: true,
            }
          : {
              id: `ex-${crypto.randomUUID()}`,
              teacher: targetTeacher,
              days: [4],
              slots: [],
              reason: "Friday off-duty preset",
              active: true,
            };

    mutateInputs((prev) => ({
      ...prev,
      exceptions: [...prev.exceptions, newException],
    }));
    setNotice(`Applied ${presetKey} exception for ${targetTeacher}.`);
  }

  function handleChangeBell(nextBell: BellSlot[]) {
    const validBell = nextBell.length ? nextBell : KENYAN_DAY;
    mutateInputs((prev) => ({ ...prev, bell: validBell }));
  }

  function handleUpdateRules(patch: Partial<Rules>) {
    mutateInputs((prev) => ({
      ...prev,
      rules: { ...DEFAULT_RULES, ...prev.rules, ...patch },
    }));
  }

  function handleUpdateExceptions(next: TeacherException[]) {
    mutateInputs((prev) => ({ ...prev, exceptions: next }));
  }

  function handleExportBackup() {
    const payload = {
      plannerState: state,
      roleCaps,
      subjectProfiles,
      activeCbePresetId,
      nonFormalConfigs,
      nonFormalSchedules,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "teacher-workload-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleRestoreBackup(file: File) {
    try {
      const parsed = JSON.parse(await file.text()) as {
        plannerState?: Partial<PlannerState>;
        allocs?: Allocation[];
        roleCaps?: Record<string, RoleCapacityOverride>;
        subjectProfiles?: Record<string, SubjectConstraintProfile>;
        activeCbePresetId?: string | null;
        nonFormalConfigs?: Record<string, SchoolNonFormalConfig>;
        nonFormalSchedules?: Record<string, NonFormalScheduleResult>;
      };
      const source = parsed.plannerState ?? (parsed as Partial<PlannerState>);
      if (!Array.isArray(source.allocs)) {
        setNotice("Backup JSON did not contain a valid allocations array.");
        return;
      }
      setState((prev) => ({
        ...prev,
        schoolName: source.schoolName || prev.schoolName,
        allocs: source.allocs!,
        bell: Array.isArray(source.bell) && source.bell.length ? source.bell : prev.bell,
        rules: { ...DEFAULT_RULES, ...(source.rules ?? {}) },
        exceptions: Array.isArray(source.exceptions) ? source.exceptions : [],
        timetable: source.timetable ?? null,
        needsRegeneration: Boolean(source.needsRegeneration),
        updatedAt: new Date().toISOString(),
      }));
      if (parsed.roleCaps && typeof parsed.roleCaps === "object") {
        setRoleCaps(parsed.roleCaps);
      }
      if (parsed.subjectProfiles && typeof parsed.subjectProfiles === "object") {
        setSubjectProfiles(parsed.subjectProfiles);
      }
      if (
        parsed.activeCbePresetId === null ||
        typeof parsed.activeCbePresetId === "string"
      ) {
        setActiveCbePresetId(parsed.activeCbePresetId);
      }
      if (parsed.nonFormalConfigs && typeof parsed.nonFormalConfigs === "object") {
        setNonFormalConfigs(parsed.nonFormalConfigs);
      }
      if (parsed.nonFormalSchedules && typeof parsed.nonFormalSchedules === "object") {
        setNonFormalSchedules(parsed.nonFormalSchedules);
      }
      setNotice(`Restored ${source.allocs.length} allocations from backup.`);
    } catch {
      setNotice("Could not parse backup JSON file.");
    }
  }

  function handleOnboardDemo() {
    const plan = simulateNewTeacherRebalance(
      workloadInput.roster,
        { name: "New ICT Teacher", subjects: ["Computer Studies", "Mathematics"] },
        TSC_TARGET,
        TSC_MAX,
      );
    mutateInputs((prev) => ({
      ...prev,
      allocs: applyRosterTransfers(prev.allocs, plan.transfers),
    }));
    setNotice(
      `Transferred ${plan.transfers.length} allocation(s) to New ICT Teacher.`,
    );
  }

  const timetableNavItems: Array<{
    key: AppTab;
    label: string;
    icon: typeof BarChart3;
    badge?: number;
  }> = [
    { key: "workload", label: "Workload", icon: BarChart3 },
    { key: "school-onboard", label: "School Setup", icon: Building2 },
    { key: "roles", label: "Role Caps", icon: Shield },
    { key: "studio", label: "Constraint Studio", icon: SlidersHorizontal },
    { key: "remedial", label: "Remedial", icon: CalendarClock },
    { key: "setup", label: "Setup & Import", icon: FolderCog },
    { key: "bell", label: "Bell Schedule", icon: Bell },
    { key: "rules", label: "Rules & Exceptions", icon: UserCheck },
    { key: "onboarding", label: "New Teacher", icon: Users },
    {
      key: "master",
      label: "Master Grid",
      icon: Grid,
      badge: conflicts.length > 0 ? conflicts.length : undefined,
    },
    { key: "classes", label: "By Class", icon: GraduationCap },
    { key: "teachers", label: "By Teacher", icon: Calendar },
  ];
  const academicsNavItems: Array<{
    key: AppTab;
    label: string;
    icon: typeof BarChart3;
    badge?: number;
  }> = [
    { key: "assessment-home", label: "Assessment Dashboard", icon: ClipboardList },
    { key: "assessment-teacher", label: "Teacher Assessments", icon: BookOpen },
    { key: "assessment-marks", label: "Marks Entry", icon: FileSpreadsheet },
    { key: "assessment-review", label: "Exam Officer Review", icon: ShieldCheck },
    { key: "assessment-learner-analytics", label: "Learner Analytics", icon: UserCheck },
    { key: "assessment-competency-analytics", label: "Competency Analytics", icon: Sparkles },
    { key: "assessment-class-analytics", label: "Class & Stream Analytics", icon: BarChart3 },
    { key: "assessment-examiner-analytics", label: "Examiner Analytics", icon: SlidersHorizontal },
    { key: "assessment-results", label: "Assessment Results", icon: ClipboardList },
    { key: "learner-portfolio", label: "Learner Portfolio", icon: GraduationCap },
  ];
  const navGroups = [
    {
      label: "Timetable",
      items: demoRole === "timetabler" ? timetableNavItems : [],
    },
    {
      label: "Academics",
      items: academicsNavItems.filter(({ key }) => canRoleAccessTab(demoRole, key)),
    },
  ];

  const activeClass = selectedClass || classList[0] || "";
  const activeTeacher = selectedTeacher || teacherList[0] || "";

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-6">
      <div className="mx-auto max-w-[1600px] flex flex-col md:flex-row gap-6 items-start">
        {/* Collapsible Sidebar with Sticky Icons */}
        <aside
          className={`w-full md:sticky md:top-6 shrink-0 rounded-2xl border border-border bg-card p-2.5 transition-all duration-200 ${
            sidebarCollapsed ? "md:w-16" : "md:w-60"
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-border/70 px-1">
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Active School
                </span>
                <p
                  title={state.schoolName}
                  className="mt-0.5 truncate px-1 py-0.5 text-xs font-bold text-primary"
                >
                  {state.schoolName}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="ml-auto inline-flex size-8 items-center justify-center rounded-xl border border-border/80 bg-muted/40 hover:bg-muted text-foreground shrink-0"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="size-4" />
              ) : (
                <ChevronLeft className="size-4" />
              )}
            </button>
          </div>

          {!sidebarCollapsed && (
            <div className="mb-3 space-y-1 px-1">
              <label
                htmlFor="demo-role"
                className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
              >
                Demo role
              </label>
              <select
                id="demo-role"
                value={demoRole}
                onChange={(event) => {
                  const role = event.target.value;
                  if (
                    role === "timetabler" ||
                    role === "subject_teacher" ||
                    role === "exam_officer" ||
                    role === "school_admin"
                  ) {
                    handleRoleChange(role);
                  }
                }}
                className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-xs font-semibold"
              >
                <option value="timetabler">Timetabler</option>
                <option value="subject_teacher">Subject Teacher</option>
                <option value="exam_officer">Exam Officer</option>
                <option value="school_admin">School Administrator</option>
              </select>
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                Demo navigation only; this does not authenticate users or secure data.
              </p>
            </div>
          )}

          <nav className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible">
            {navGroups.map(({ label: groupLabel, items }) =>
              items.length ? (
                <div key={groupLabel} className="flex shrink-0 flex-col gap-1">
                  {!sidebarCollapsed && (
                    <p className="px-2.5 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {groupLabel}
                    </p>
                  )}
                  {items.map(({ key, label, icon: Icon, badge }) => {
                    const active = tab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleTabChange(key)}
                        title={sidebarCollapsed ? label : undefined}
                        aria-label={label}
                        className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
                          sidebarCollapsed ? "md:justify-center md:px-0" : "w-full justify-between text-left"
                        } ${
                          active
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="size-4 shrink-0" />
                          {!sidebarCollapsed && <span className="truncate">{label}</span>}
                        </span>
                        {!sidebarCollapsed && typeof badge === "number" && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${
                              active
                                ? "bg-primary-foreground/20 text-primary-foreground"
                                : "bg-destructive/15 text-destructive"
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : null,
            )}
          </nav>

          {!sidebarCollapsed && (
            <div className="mt-3 pt-2.5 border-t border-border/70 px-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <HardDrive className="size-3.5 text-primary shrink-0" />
                <span>LocalStorage + SW Cache</span>
              </div>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 space-y-6">
          <header className="sticky top-0 z-30 flex flex-col justify-between gap-4 border-b border-border bg-background/95 py-3 pb-4 backdrop-blur-md lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex flex-wrap items-center gap-2 text-xs font-semibold text-primary">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-4" />
                  <span>{state.schoolName}</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono ${
                    isOnline
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {isOnline ? <Wifi className="size-3" /> : <WifiOff className="size-3" />}
                  {isOnline ? "Online · Offline Ready" : "Offline · Local Storage Active"}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">
                Teacher Workload &amp; Timetable System
              </h1>
            </div>
            {demoRole === "timetabler" && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void downloadAllocationTemplate()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted/50"
                >
                  <FileSpreadsheet className="size-4" /> Template .xlsx
                </button>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted/50"
                >
                  <Download className="size-4" /> Backup JSON
                </button>
                <button
                  type="button"
                  onClick={() => restoreInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted/50"
                >
                  <Upload className="size-4" /> Restore JSON
                </button>
                <input
                  ref={restoreInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleRestoreBackup(f);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={handleOnboardDemo}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold hover:bg-muted/50"
                >
                  <RotateCcw className="size-4" /> Rebalance New Teacher
                </button>
                <button
                  type="button"
                  onClick={() => handleRegenerate()}
                  disabled={state.allocs.length === 0}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`size-4 ${state.needsRegeneration ? "animate-spin" : ""}`}
                  />
                  Generate Timetable
                </button>
              </div>
            )}
          </header>

          {!isOnline && demoRole === "timetabler" && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <WifiOff className="size-4 shrink-0" />
              <span>
                You are offline. All allocations, timetable builds, remedial schedules, and JSON backups continue saving locally to your browser.
              </span>
            </div>
          )}

          {/* Quick Status Strip */}
          {demoRole === "timetabler" && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-border bg-card px-4 py-3">
                <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <Users className="size-3.5 text-primary" /> Teachers
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums">
                  {metrics.length}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card px-4 py-3">
                <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <Layers className="size-3.5 text-primary" /> Weekly Lessons
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums">
                  {totalWeeklyLessons}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card px-4 py-3">
                <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <CalendarClock className="size-3.5 text-amber-500" /> Unplaced
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums">
                  {unplacedCount}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleTabChange("master")}
                className="rounded-2xl border border-border bg-card hover:bg-muted/30 px-4 py-3 text-left transition-colors"
              >
                <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <AlertTriangle
                    className={`size-3.5 ${
                      conflicts.length > 0 ? "text-destructive" : "text-emerald-600"
                    }`}
                  />
                  Clashes
                </div>
                <div
                  className={`mt-1 text-lg font-bold font-mono tabular-nums ${
                    conflicts.length > 0 ? "text-destructive" : ""
                  }`}
                >
                  {conflicts.length}
                </div>
              </button>
            </div>
          )}

          {notice && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 px-4 py-2.5 text-xs">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="font-semibold text-muted-foreground hover:text-foreground"
              >
                Dismiss
              </button>
            </div>
          )}

          {demoRole === "timetabler" && state.needsRegeneration && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs font-medium text-amber-800 dark:text-amber-300">
              Allocations, rules, or exceptions changed since the last schedule build. Click{" "}
              <strong>Generate Timetable</strong> to sync the grid.
            </div>
          )}

          {tab === "workload" && (
            <WorkloadOverview
              rows={loadRows}
              unplacedCount={unplacedCount}
              conflictCount={conflicts.length}
            />
          )}

          {tab === "school-onboard" && (
            <SchoolOnboardingPanel
              currentSchoolName={state.schoolName}
              currentBell={state.bell}
              onCompleteOnboarding={(profile) => {
                mutateInputs((prev) => ({
                  ...prev,
                  schoolName: profile.schoolName,
                  bell: profile.bell,
                  rules: profile.rules,
                }));
                setNonFormalConfigs((prev) =>
                  upsertSchoolRecord(prev, profile.schoolName, profile.nonFormalConfig),
                );
                setNotice(`Activated school onboarding profile for ${profile.schoolName}.`);
              }}
            />
          )}

          {tab === "roles" && (
            <div className="space-y-4">
              <RoleCapacityPanel
                workloadInput={workloadInput}
                roleCaps={roleCapsDraft}
                onChangeRoleCaps={setRoleCapsDraft}
              />
              <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Role-cap edits remain a draft until you review and confirm their workload impact.
                </p>
                <button
                  type="button"
                  onClick={handlePreviewRoleCaps}
                  disabled={areRoleCapsEqual(roleCapsDraft, roleCaps)}
                  className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Preview &amp; Apply Role Caps
                </button>
              </div>
            </div>
          )}

          {tab === "studio" && (
            <AscStyleConstraintStudio
              allocations={state.allocs}
              bell={state.bell}
              rules={state.rules}
              exceptions={state.exceptions}
              subjectProfiles={subjectProfiles}
              onUpdateRules={handleUpdateRules}
              onUpdateExceptions={handleUpdateExceptions}
              onUpdateSubjectProfiles={(nextProfiles) => {
                setSubjectProfiles(nextProfiles);
                mutateInputs((prev) => prev);
              }}
            />
          )}

          {tab === "setup" && (
            <div className="space-y-6">
              <PresetSelector
                activePresetId={activeCbePresetId}
                hasUnsavedConstraintEdits={
                  Object.keys(subjectProfiles).length > 0 ||
                  !areRoleCapsEqual(roleCapsDraft, roleCaps)
                }
                onApplyPreset={handleApplyCbePreset}
              />
              <AllocationSetupPanel
                onAddAllocation={handleAddAllocation}
                onUploadFile={(file) => void handleUploadFile(file)}
                onApplyPreset={handleApplyPreset}
              />
              <AllocationRegisterTable
                allocations={state.allocs}
                timetable={state.timetable}
                onUpdateAllocation={handleUpdateAllocation}
                onRemoveAllocation={handleRemoveAllocation}
              />
            </div>
          )}

          {tab === "bell" && (
            <BellScheduleEditor bell={state.bell} onChangeBell={handleChangeBell} />
          )}

          {tab === "rules" && (
            <RulesAndExceptionsPanel
              teachers={teacherList}
              bell={state.bell}
              rules={state.rules}
              exceptions={state.exceptions}
              onUpdateRules={handleUpdateRules}
              onUpdateExceptions={handleUpdateExceptions}
            />
          )}

          {tab === "onboarding" && (
            <RebalancePreviewPanel
              roster={workloadInput.roster}
              onCommitTransfers={(transfers, summary) => {
                mutateInputs((prev) => ({
                  ...prev,
                  allocs: applyRosterTransfers(prev.allocs, transfers),
                }));
                setNotice(
                  `Committed ${summary.transferredCount} transfer(s) (${summary.totalLessons} lessons/wk) to ${summary.teacherName}.`,
                );
                handleTabChange("workload");
              }}
            />
          )}

          {tab === "remedial" && (
            <NonFormalTimetablePanel
              schoolName={state.schoolName}
              allocations={state.allocs}
              exceptions={state.exceptions}
              configsBySchool={nonFormalConfigs}
              scheduleBySchool={nonFormalSchedules}
              onSaveConfig={(school, nextConfig) =>
                setNonFormalConfigs((prev) => upsertSchoolRecord(prev, school, nextConfig))
              }
              onSaveSchedule={(school, result) =>
                setNonFormalSchedules((prev) => upsertSchoolRecord(prev, school, result))
              }
            />
          )}

          {tab === "assessment-home" && (
            <AssessmentLandingDashboard
              store={assessmentStore}
              onOpenMarksEntry={handleOpenAssessmentMarks}
              onOpenReviewQueue={() => handleTabChange("assessment-review")}
            />
          )}

          {tab === "assessment-teacher" && (
            <TeacherAssessmentDashboard
              store={assessmentStore}
              session={assessmentSession}
              onSelectAssessmentForEntry={handleOpenAssessmentMarks}
            />
          )}

          {tab === "assessment-marks" && (
            <MarksEntrySheet
              store={assessmentStore}
              session={assessmentSession}
              initialAssessmentId={activeAssessmentId}
              onSaveDraftMarks={handleSaveAssessmentMarks}
              onSubmitAssessment={handleSubmitAssessment}
            />
          )}

          {tab === "assessment-review" && (
            <ExamOfficerDashboard
              store={assessmentStore}
              session={assessmentSession}
              onApproveSubmission={handleApproveAssessment}
              onReturnSubmission={handleReturnAssessment}
              onOpenResultsCentre={() => handleTabChange("assessment-results")}
            />
          )}

          {tab === "assessment-results" && (
            <ResultsGenerationCentre
              store={assessmentStore}
              session={assessmentSession}
            />
          )}

          {tab === "assessment-learner-analytics" && (
            <LearnerProfileAnalytics
              store={assessmentStore}
              session={assessmentSession}
            />
          )}

          {tab === "assessment-competency-analytics" && (
            <CompetencyAnalyticsView
              store={assessmentStore}
              session={assessmentSession}
              onAddEvidence={handleAddAssessmentEvidence}
            />
          )}

          {tab === "assessment-class-analytics" && (
            <ClassStreamAnalytics store={assessmentStore} />
          )}

          {tab === "assessment-examiner-analytics" && (
            <ExaminerAnalyticsSuite data={examinerAnalyticsData} />
          )}

          {tab === "learner-portfolio" && (
            <Suspense
              fallback={
                <div className="p-5 text-sm text-slate-500" role="status">
                  Loading learner portfolio…
                </div>
              }
            >
              <LearnerPortfolioView
                data={portfolioData}
                permissions={{
                  canAddEvidence: demoRole === "subject_teacher",
                  canVerifyEvidence: demoRole === "subject_teacher",
                }}
                allowRolePreview
                onUpdateProjectState={handleUpdatePortfolioProjectState}
                onAddEvidence={handleAddPortfolioEvidence}
              />
            </Suspense>
          )}

          {tab === "master" && (
            <div className="space-y-6">
              <ConflictResolutionPanel
                timetable={state.timetable}
                allocations={state.allocs}
                bell={state.bell}
                rules={state.rules}
                exceptions={state.exceptions}
                onApplySuggestion={handleApplySuggestion}
              />
              <TimetableMatrix
                days={[...DAYS]}
                slots={state.bell}
                items={scheduledItems}
                showMode="class"
              />
              <PrintableTimetableSheets
                schoolName={state.schoolName}
                bell={state.bell}
                allocations={state.allocs}
                timetable={state.timetable}
                needsRegeneration={state.needsRegeneration}
              />
            </div>
          )}

          {tab === "classes" && (
            <div className="space-y-4">
              <ConflictResolutionPanel
                timetable={state.timetable}
                allocations={state.allocs}
                bell={state.bell}
                rules={state.rules}
                exceptions={state.exceptions}
                onApplySuggestion={handleApplySuggestion}
              />
              <select
                value={activeClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
              >
                {classList.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                {!classList.length && <option value="">No classes yet</option>}
              </select>
              <TimetableMatrix
                days={[...DAYS]}
                slots={state.bell}
                items={scheduledItems.filter((it) => it.className === activeClass)}
                showMode="teacher"
              />
            </div>
          )}

          {tab === "teachers" && (
            <div className="space-y-4">
              <ConflictResolutionPanel
                timetable={state.timetable}
                allocations={state.allocs}
                bell={state.bell}
                rules={state.rules}
                exceptions={state.exceptions}
                onApplySuggestion={handleApplySuggestion}
              />
              <select
                value={activeTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
              >
                {teacherList.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                {!teacherList.length && <option value="">No teachers yet</option>}
              </select>
              <TimetableMatrix
                days={[...DAYS]}
                slots={state.bell}
                items={scheduledItems.filter((it) => it.teacher === activeTeacher)}
                showMode="class"
              />
            </div>
          )}
        </main>
        <RebalancingPreviewModal
          isOpen={pendingWorkloadChange !== null}
          simulation={pendingWorkloadChange?.simulation ?? null}
          changeSummary={pendingWorkloadChange?.changeSummary}
          onConfirmApply={handleConfirmWorkloadChange}
          onCancel={handleCancelWorkloadChange}
        />
      </div>
    </div>
  );
}

export default App;