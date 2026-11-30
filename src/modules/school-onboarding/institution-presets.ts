import type { BellSlot, Rules } from "../timetable";
import { DEFAULT_RULES, KENYAN_DAY } from "../timetable";
import { TSC_MAX, TSC_TARGET } from "../role-capacity";
import {
  createDefaultSchoolNonFormalConfig,
  type SchoolNonFormalConfig,
} from "../timetable";

export type InstitutionPresetId =
  | "kenya-cbe-tsc"
  | "cambridge-igcse"
  | "general-custom";

export interface SubjectLoadPreset {
  subject: string;
  department: string;
  perWeek: number;
  doubles: number;
  room?: string;
}

export interface RoleCapPreset {
  id: string;
  label: string;
  targetLessons: number;
  maxLessons: number;
}

export interface InstitutionPreset {
  id: InstitutionPresetId;
  name: string;
  description: string;
  defaultTargetLessons: number;
  defaultMaxLessons: number;
  bell: BellSlot[];
  rules: Rules;
  rolePresets: RoleCapPreset[];
  subjectPresets: SubjectLoadPreset[];
  nonFormalConfig: (schoolName: string) => SchoolNonFormalConfig;
}

const INTERNATIONAL_DAY: BellSlot[] = [
  { id: "p1", label: "1", start: "08:00", end: "08:50", kind: "lesson" },
  { id: "p2", label: "2", start: "08:50", end: "09:40", kind: "lesson" },
  { id: "b1", label: "Break", start: "09:40", end: "10:00", kind: "break" },
  { id: "p3", label: "3", start: "10:00", end: "10:50", kind: "lesson" },
  { id: "p4", label: "4", start: "10:50", end: "11:40", kind: "lesson" },
  { id: "p5", label: "5", start: "11:40", end: "12:30", kind: "lesson" },
  { id: "l1", label: "Lunch", start: "12:30", end: "13:20", kind: "break" },
  { id: "p6", label: "6", start: "13:20", end: "14:10", kind: "lesson" },
  { id: "p7", label: "7", start: "14:10", end: "15:00", kind: "lesson" },
  { id: "p8", label: "8", start: "15:00", end: "15:50", kind: "lesson" },
];

const GENERAL_DAY: BellSlot[] = [
  { id: "p1", label: "1", start: "08:00", end: "08:45", kind: "lesson" },
  { id: "p2", label: "2", start: "08:45", end: "09:30", kind: "lesson" },
  { id: "p3", label: "3", start: "09:30", end: "10:15", kind: "lesson" },
  { id: "b1", label: "Break", start: "10:15", end: "10:35", kind: "break" },
  { id: "p4", label: "4", start: "10:35", end: "11:20", kind: "lesson" },
  { id: "p5", label: "5", start: "11:20", end: "12:05", kind: "lesson" },
  { id: "p6", label: "6", start: "12:05", end: "12:50", kind: "lesson" },
  { id: "l1", label: "Lunch", start: "12:50", end: "13:40", kind: "break" },
  { id: "p7", label: "7", start: "13:40", end: "14:25", kind: "lesson" },
  { id: "p8", label: "8", start: "14:25", end: "15:10", kind: "lesson" },
];

export const INSTITUTION_PRESETS: Record<InstitutionPresetId, InstitutionPreset> = {
  "kenya-cbe-tsc": {
    id: "kenya-cbe-tsc",
    name: "Kenyan CBE / TSC (Default)",
    description:
      "9-period school day, TSC target/max load caps, Senior School / CBE subjects, and morning/evening prep + weekend remedial support.",
    defaultTargetLessons: TSC_TARGET,
    defaultMaxLessons: TSC_MAX,
    bell: KENYAN_DAY,
    rules: DEFAULT_RULES,
    rolePresets: [
      { id: "principal", label: "Chief Principal / Head", targetLessons: 6, maxLessons: 10 },
      { id: "deputy", label: "Deputy Principal", targetLessons: 12, maxLessons: 16 },
      { id: "hod", label: "Head of Department (HOD)", targetLessons: 18, maxLessons: 22 },
      { id: "senior", label: "Senior Teacher / Coordinator", targetLessons: 22, maxLessons: 26 },
      { id: "teacher", label: "Classroom Teacher", targetLessons: TSC_TARGET, maxLessons: TSC_MAX },
    ],
    subjectPresets: [
      { subject: "Mathematics", department: "Mathematics & ICT", perWeek: 6, doubles: 1 },
      { subject: "English", department: "Languages", perWeek: 6, doubles: 1 },
      { subject: "Kiswahili", department: "Languages", perWeek: 5, doubles: 1 },
      { subject: "Biology", department: "Sciences", perWeek: 5, doubles: 1, room: "Bio Lab" },
      { subject: "Chemistry", department: "Sciences", perWeek: 5, doubles: 1, room: "Chem Lab" },
      { subject: "Physics", department: "Sciences", perWeek: 5, doubles: 1, room: "Phy Lab" },
      { subject: "Computer Studies", department: "Mathematics & ICT", perWeek: 5, doubles: 1, room: "ICT Lab" },
      { subject: "Business Studies", department: "Humanities", perWeek: 4, doubles: 0 },
    ],
    nonFormalConfig: (schoolName) => createDefaultSchoolNonFormalConfig(schoolName),
  },

  "cambridge-igcse": {
    id: "cambridge-igcse",
    name: "Cambridge / International School",
    description:
      "8-period day with break and lunch, flexible faculty target/max caps, practical lab blocks, and optional prep/study sessions.",
    defaultTargetLessons: 20,
    defaultMaxLessons: 24,
    bell: INTERNATIONAL_DAY,
    rules: { ...DEFAULT_RULES, maxPerDay: 5 },
    rolePresets: [
      { id: "head_of_school", label: "Head of School / Principal", targetLessons: 4, maxLessons: 8 },
      { id: "vice_principal", label: "Academic / Pastoral Lead", targetLessons: 10, maxLessons: 14 },
      { id: "faculty_head", label: "Head of Faculty / Dept", targetLessons: 16, maxLessons: 20 },
      { id: "teacher", label: "Subject Teacher", targetLessons: 20, maxLessons: 24 },
    ],
    subjectPresets: [
      { subject: "Mathematics", department: "Mathematics", perWeek: 5, doubles: 1 },
      { subject: "English First Language", department: "English & Humanities", perWeek: 5, doubles: 1 },
      { subject: "Computer Science", department: "Computing & ICT", perWeek: 4, doubles: 1, room: "ICT Suite" },
      { subject: "Physics", department: "Sciences", perWeek: 4, doubles: 1, room: "Science Lab 1" },
      { subject: "Chemistry", department: "Sciences", perWeek: 4, doubles: 1, room: "Science Lab 2" },
      { subject: "Economics", department: "Humanities", perWeek: 4, doubles: 0 },
    ],
    nonFormalConfig: (schoolName) => ({
      ...createDefaultSchoolNonFormalConfig(schoolName),
      includeMorningPrep: false,
      includeEveningPrep: true,
      eveningPrepStart: "15:30",
      eveningPrepEnd: "16:30",
      includeWeekendRemedial: false,
      weekendDays: [],
    }),
  },

  "general-custom": {
    id: "general-custom",
    name: "General / Custom Institution",
    description:
      "Neutral starting template for any secondary school, college, or academy—customize periods, weekly caps, and extra study blocks freely.",
    defaultTargetLessons: 18,
    defaultMaxLessons: 24,
    bell: GENERAL_DAY,
    rules: { ...DEFAULT_RULES, maxPerDay: 5 },
    rolePresets: [
      { id: "director", label: "Director / Principal", targetLessons: 6, maxLessons: 10 },
      { id: "coordinator", label: "Program / Dept Coordinator", targetLessons: 14, maxLessons: 18 },
      { id: "instructor", label: "Faculty / Instructor", targetLessons: 18, maxLessons: 24 },
    ],
    subjectPresets: [
      { subject: "Core Quantitative / Math", department: "Core", perWeek: 5, doubles: 1 },
      { subject: "Core Communication / Writing", department: "Core", perWeek: 4, doubles: 0 },
      { subject: "Applied / Lab Module", department: "Applied", perWeek: 4, doubles: 1 },
      { subject: "Elective Seminar", department: "Electives", perWeek: 3, doubles: 0 },
    ],
    nonFormalConfig: (schoolName) => ({
      ...createDefaultSchoolNonFormalConfig(schoolName),
      includeMorningPrep: false,
      includeEveningPrep: false,
      includeWeekendRemedial: false,
      weekendDays: [],
    }),
  },
};

export const INSTITUTION_PRESET_LIST: InstitutionPreset[] = [
  INSTITUTION_PRESETS["kenya-cbe-tsc"],
  INSTITUTION_PRESETS["cambridge-igcse"],
  INSTITUTION_PRESETS["general-custom"],
];