// These role-to-tab mappings shape the local demo experience; they are not access control.
export type AppModuleId =
  | "workload"
  | "timetable"
  | "remedial"
  | "institution"
  | "assessment"
  | "portfolio";

export type AppSubTab =
  | "workload"
  | "roles"
  | "onboarding"
  | "master"
  | "classes"
  | "teachers"
  | "studio"
  | "bell"
  | "rules"
  | "remedial"
  | "school-onboard"
  | "setup"
  | "assessment-results"
  | "assessment-home"
  | "assessment-teacher"
  | "assessment-marks"
  | "assessment-review"
  | "assessment-learner-analytics"
  | "assessment-competency-analytics"
  | "assessment-class-analytics"
  | "assessment-examiner-analytics"
  | "learner-portfolio";

export type AppRole =
  | "timetabler"
  | "subject_teacher"
  | "exam_officer"
  | "school_admin";

export const DEFAULT_MODULE: AppModuleId = "timetable";

export const ROLE_DEFAULT_TAB: Record<AppRole, AppSubTab> = {
  timetabler: "master",
  subject_teacher: "assessment-teacher",
  exam_officer: "assessment-home",
  school_admin: "assessment-results",
};

const ROLE_TABS: Record<AppRole, readonly AppSubTab[]> = {
  timetabler: [
    "workload",
    "roles",
    "onboarding",
    "master",
    "classes",
    "teachers",
    "studio",
    "bell",
    "rules",
    "remedial",
    "school-onboard",
    "setup",
  ],
  subject_teacher: [
    "assessment-teacher",
    "assessment-marks",
    "assessment-competency-analytics",
    "learner-portfolio",
  ],
  exam_officer: [
    "assessment-home",
    "assessment-marks",
    "assessment-review",
    "assessment-results",
    "assessment-learner-analytics",
    "assessment-competency-analytics",
    "assessment-class-analytics",
    "assessment-examiner-analytics",
    "learner-portfolio",
  ],
  school_admin: [
    "assessment-results",
    "assessment-learner-analytics",
    "assessment-competency-analytics",
    "assessment-class-analytics",
    "assessment-examiner-analytics",
    "learner-portfolio",
  ],
};

export function canRoleAccessTab(role: AppRole, tab: AppSubTab): boolean {
  return ROLE_TABS[role].includes(tab);
}

export const MODULE_DEFAULT_TAB: Record<AppModuleId, AppSubTab> = {
  workload: "workload",
  timetable: "master",
  remedial: "remedial",
  institution: "school-onboard",
  assessment: "assessment-home",
  portfolio: "learner-portfolio",
};

export const TAB_TO_MODULE: Record<AppSubTab, AppModuleId> = {
  workload: "workload",
  roles: "workload",
  onboarding: "workload",
  master: "timetable",
  classes: "timetable",
  teachers: "timetable",
  studio: "timetable",
  bell: "timetable",
  rules: "timetable",
  remedial: "remedial",
  "school-onboard": "institution",
  setup: "institution",
  "assessment-results": "assessment",
  "assessment-home": "assessment",
  "assessment-teacher": "assessment",
  "assessment-marks": "assessment",
  "assessment-review": "assessment",
  "assessment-learner-analytics": "assessment",
  "assessment-competency-analytics": "assessment",
  "assessment-class-analytics": "assessment",
  "assessment-examiner-analytics": "assessment",
  "learner-portfolio": "portfolio",
};

export function readModuleFromHash(): AppModuleId {
  if (typeof window === "undefined") return DEFAULT_MODULE;
  const raw = window.location.hash.replace(/^#\/?/, "").toLowerCase();
  if (raw.startsWith("modules/")) {
    const seg = raw.split("/")[1] as AppModuleId;
    if (seg && seg in MODULE_DEFAULT_TAB) return seg;
  }
  if (raw in MODULE_DEFAULT_TAB) {
    return raw as AppModuleId;
  }
  return DEFAULT_MODULE;
}

export function writeModuleToHash(mod: AppModuleId): void {
  if (typeof window === "undefined") return;
  const target = `#/modules/${mod}`;
  if (window.location.hash !== target) {
    window.history.replaceState(null, "", target);
  }
}