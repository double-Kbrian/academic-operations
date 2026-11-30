import type { Allocation } from "../timetable";
import type {
  AssessmentDefinition,
  AssessmentStoreState,
  CompetencyHierarchyNode,
  GradingScaleVersion,
  LearnerEvidenceRecord,
  LearnerRecord,
  MarkEntry,
  TeacherAssessmentAssignment,
} from "./types";

export const ILLUSTRATIVE_CBC_GRADING_2026_T1: GradingScaleVersion = {
  id: "gs-2026-t1-v1",
  name: "Greenfield 2026 Term 1 CBC Scale (Illustrative Sample Boundaries)",
  academicYear: "2026",
  term: "Term 1",
  isIllustrativeDefault: true,
  publishedAt: "2026-01-12T08:00:00Z",
  publishedBy: "Exam Officer — Mr. Peter Odhiambo",
  bands: [
    { code: "EE1", minScore: 90, maxScore: 100, description: "Exceeding Expectations — Level 1", reportingOrder: 1 },
    { code: "EE2", minScore: 80, maxScore: 89.99, description: "Exceeding Expectations — Level 2", reportingOrder: 2 },
    { code: "ME1", minScore: 70, maxScore: 79.99, description: "Meeting Expectations — Level 1", reportingOrder: 3 },
    { code: "ME2", minScore: 60, maxScore: 69.99, description: "Meeting Expectations — Level 2", reportingOrder: 4 },
    { code: "AE1", minScore: 50, maxScore: 59.99, description: "Approaching Expectations — Level 1", reportingOrder: 5 },
    { code: "AE2", minScore: 40, maxScore: 49.99, description: "Approaching Expectations — Level 2", reportingOrder: 6 },
    { code: "BE1", minScore: 25, maxScore: 39.99, description: "Below Expectations — Level 1", reportingOrder: 7 },
    { code: "BE2", minScore: 0, maxScore: 24.99, description: "Below Expectations — Level 2", reportingOrder: 8 },
  ],
  specialCodes: [
    {
      code: "X",
      label: "Code X — Missed / Absent With Official Cause",
      meaning: "Learner missed one or more required assessment components due to verified medical or official absence.",
      excludeFromMean: true,
    },
    {
      code: "Y",
      label: "Code Y — Incomplete / Irregularity Under Review",
      meaning: "Assessment record incomplete or flagged for Exam Officer verification; not evaluated as a numerical grade.",
      excludeFromMean: true,
    },
  ],
};

export const SAMPLE_LEARNERS: LearnerRecord[] = [
  // Grade 10 East
  { id: "lrn-001", admissionNo: "GSS/2026/001", fullName: "Brian Kiprop", gender: "M", grade: "Grade 10", className: "Grade 10", stream: "East", portfolioId: "port-001" },
  { id: "lrn-002", admissionNo: "GSS/2026/002", fullName: "Mary Wanjiku", gender: "F", grade: "Grade 10", className: "Grade 10", stream: "East", portfolioId: "port-002" },
  { id: "lrn-003", admissionNo: "GSS/2026/003", fullName: "Peter Otieno", gender: "M", grade: "Grade 10", className: "Grade 10", stream: "East", portfolioId: "port-003" },
  { id: "lrn-004", admissionNo: "GSS/2026/004", fullName: "Jane Mutua", gender: "F", grade: "Grade 10", className: "Grade 10", stream: "East", portfolioId: "port-004" },
  { id: "lrn-005", admissionNo: "GSS/2026/005", fullName: "Kevin Chebet", gender: "M", grade: "Grade 10", className: "Grade 10", stream: "East", portfolioId: "port-005" },
  // Grade 10 West
  { id: "lrn-006", admissionNo: "GSS/2026/006", fullName: "Faith Achieng", gender: "F", grade: "Grade 10", className: "Grade 10", stream: "West", portfolioId: "port-006" },
  { id: "lrn-007", admissionNo: "GSS/2026/007", fullName: "Samuel Njoroge", gender: "M", grade: "Grade 10", className: "Grade 10", stream: "West", portfolioId: "port-007" },
  { id: "lrn-008", admissionNo: "GSS/2026/008", fullName: "Esther Nyambura", gender: "F", grade: "Grade 10", className: "Grade 10", stream: "West", portfolioId: "port-008" },
  { id: "lrn-009", admissionNo: "GSS/2026/009", fullName: "David Ouma", gender: "M", grade: "Grade 10", className: "Grade 10", stream: "West", portfolioId: "port-009" },
  // Grade 10 North
  { id: "lrn-010", admissionNo: "GSS/2026/010", fullName: "Mercy Jepchirchir", gender: "F", grade: "Grade 10", className: "Grade 10", stream: "North", portfolioId: "port-010" },
  { id: "lrn-011", admissionNo: "GSS/2026/011", fullName: "Dennis Kariuki", gender: "M", grade: "Grade 10", className: "Grade 10", stream: "North", portfolioId: "port-011" },
  { id: "lrn-012", admissionNo: "GSS/2026/012", fullName: "Lydia Moraa", gender: "F", grade: "Grade 10", className: "Grade 10", stream: "North", portfolioId: "port-012" },
  // Grade 9 South
  { id: "lrn-013", admissionNo: "GSS/2025/101", fullName: "Caleb Barasa", gender: "M", grade: "Grade 9", className: "Grade 9", stream: "South", portfolioId: "port-101" },
  { id: "lrn-014", admissionNo: "GSS/2025/102", fullName: "Ruth Nekesa", gender: "F", grade: "Grade 9", className: "Grade 9", stream: "South", portfolioId: "port-102" },
  // Grade 8 East & Grade 7 West
  { id: "lrn-015", admissionNo: "GSS/2025/201", fullName: "Allan Mwenda", gender: "M", grade: "Grade 8", className: "Grade 8", stream: "East", portfolioId: "port-201" },
  { id: "lrn-016", admissionNo: "GSS/2026/301", fullName: "Cynthia Makena", gender: "F", grade: "Grade 7", className: "Grade 7", stream: "West", portfolioId: "port-301" },
  // Grade 11 North & Grade 12 East
  { id: "lrn-017", admissionNo: "GSS/2024/401", fullName: "Victor Kipchoge", gender: "M", grade: "Grade 11", className: "Grade 11", stream: "North", portfolioId: "port-401" },
  { id: "lrn-018", admissionNo: "GSS/2023/501", fullName: "Grace Mwikali", gender: "F", grade: "Grade 12", className: "Grade 12", stream: "East", portfolioId: "port-501" },
];

export const BASE_TEACHER_ASSIGNMENTS: TeacherAssessmentAssignment[] = [
  {
    id: "asg-1",
    teacherId: "tch-kamau",
    teacherName: "Mr. Kamau Mwangi",
    tscNo: "TSC-41029",
    department: "Mathematics & ICT",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "East",
    subject: "Computer Studies",
  },
  {
    id: "asg-2",
    teacherId: "tch-kamau",
    teacherName: "Mr. Kamau Mwangi",
    tscNo: "TSC-41029",
    department: "Mathematics & ICT",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "West",
    subject: "Mathematics",
  },
  {
    id: "asg-3",
    teacherId: "tch-otieno",
    teacherName: "Ms. Otieno Auma",
    tscNo: "TSC-51882",
    department: "Sciences",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "East",
    subject: "Integrated Science",
  },
  {
    id: "asg-4",
    teacherId: "tch-otieno",
    teacherName: "Ms. Otieno Auma",
    tscNo: "TSC-51882",
    department: "Sciences",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "North",
    subject: "Integrated Science",
  },
  {
    id: "asg-5",
    teacherId: "tch-wanjiku",
    teacherName: "Mrs. Wanjiku Njoroge",
    tscNo: "TSC-38910",
    department: "Languages",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "East",
    subject: "English",
  },
  {
    id: "asg-6",
    teacherId: "tch-wanjiku",
    teacherName: "Mrs. Wanjiku Njoroge",
    tscNo: "TSC-38910",
    department: "Languages",
    grade: "Grade 9",
    className: "Grade 9",
    stream: "South",
    subject: "Kiswahili",
  },
  {
    id: "asg-7",
    teacherId: "tch-mutiso",
    teacherName: "Mr. Daniel Mutiso",
    tscNo: "TSC-60214",
    department: "Humanities & Business",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "North",
    subject: "Business Studies",
  },
  {
    id: "asg-8",
    teacherId: "tch-mutiso",
    teacherName: "Mr. Daniel Mutiso",
    tscNo: "TSC-60214",
    department: "Humanities & Business",
    grade: "Grade 8",
    className: "Grade 8",
    stream: "East",
    subject: "Social Studies",
  },
];

export const SAMPLE_COMPETENCY_NODES: CompetencyHierarchyNode[] = [
  {
    subject: "Computer Studies",
    strandId: "str-cs-3",
    strandName: "Strand 3: Software & System Development",
    subStrandId: "sub-cs-3-1",
    subStrandName: "3.1 Problem Decomposition & Structured Algorithms",
    sloId: "slo-cs-3-1-a",
    sloCode: "CS.10.3.1.a",
    sloDescription: "Design modular Python algorithms using selection, iteration, and input validation.",
  },
  {
    subject: "Computer Studies",
    strandId: "str-cs-3",
    strandName: "Strand 3: Software & System Development",
    subStrandId: "sub-cs-3-2",
    subStrandName: "3.2 Data Structures & File Handling",
    sloId: "slo-cs-3-2-a",
    sloCode: "CS.10.3.2.a",
    sloDescription: "Persist and query structured tabular records cleanly using lists and dictionaries.",
  },
  {
    subject: "Mathematics",
    strandId: "str-math-2",
    strandName: "Strand 2: Algebra & Functions",
    subStrandId: "sub-math-2-1",
    subStrandName: "2.1 Linear & Quadratic Modeling",
    sloId: "slo-math-2-1-a",
    sloCode: "MA.10.2.1.a",
    sloDescription: "Formulate and solve real-world optimization models using algebraic equations.",
  },
  {
    subject: "Integrated Science",
    strandId: "str-sci-1",
    strandName: "Strand 1: Scientific Investigation & Lab Safety",
    subStrandId: "sub-sci-1-2",
    subStrandName: "1.2 Quantitative Titration & Measurement",
    sloId: "slo-sci-1-2-a",
    sloCode: "SC.10.1.2.a",
    sloDescription: "Execute controlled laboratory procedures and record accurate empirical observations.",
  },
];

export const SAMPLE_ASSESSMENTS: AssessmentDefinition[] = [
  {
    id: "asm-cs-10e-1",
    title: "Term 1 Continuous Assessment — System Development & Python Lab",
    academicYear: "2026",
    term: "Term 1",
    periodId: "per-2026-t1-mid",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "East",
    subject: "Computer Studies",
    teacherId: "tch-kamau",
    teacherName: "Mr. Kamau Mwangi",
    dueDate: "2026-03-14",
    submissionStatus: "submitted",
    submittedAt: "2026-03-12T15:30:00Z",
    activities: [
      {
        id: "act-cs-proj",
        name: "Project",
        approach: "project",
        maxScore: 100,
        weight: 40,
        criteria: "Problem decomposition, modular code structure, and documentation",
        sloIds: ["slo-cs-3-1-a", "slo-cs-3-2-a"],
      },
      {
        id: "act-cs-prac",
        name: "Practical",
        approach: "practical",
        maxScore: 100,
        weight: 35,
        criteria: "Live Python debugging, edge-case handling, and file I/O execution",
        sloIds: ["slo-cs-3-2-a"],
      },
      {
        id: "act-cs-writ",
        name: "Written",
        approach: "written",
        maxScore: 100,
        weight: 25,
        criteria: "Algorithm tracing and complexity reasoning",
        sloIds: ["slo-cs-3-1-a"],
      },
    ],
  },
  {
    id: "asm-math-10w-1",
    title: "Term 1 Mid-Term — Algebra & Applied Modeling",
    academicYear: "2026",
    term: "Term 1",
    periodId: "per-2026-t1-mid",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "West",
    subject: "Mathematics",
    teacherId: "tch-kamau",
    teacherName: "Mr. Kamau Mwangi",
    dueDate: "2026-03-18",
    submissionStatus: "draft",
    activities: [
      {
        id: "act-math-cat",
        name: "Continuous Activity",
        approach: "continuous_activity",
        maxScore: 100,
        weight: 30,
        criteria: "Weekly structured problem-solving exercises",
        sloIds: ["slo-math-2-1-a"],
      },
      {
        id: "act-math-writ",
        name: "Written",
        approach: "written",
        maxScore: 100,
        weight: 70,
        criteria: "Mid-term structured examination",
        sloIds: ["slo-math-2-1-a"],
      },
    ],
  },
  {
    id: "asm-sci-10e-1",
    title: "Term 1 Laboratory Investigation & Portfolio",
    academicYear: "2026",
    term: "Term 1",
    periodId: "per-2026-t1-mid",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "East",
    subject: "Integrated Science",
    teacherId: "tch-otieno",
    teacherName: "Ms. Otieno Auma",
    dueDate: "2026-03-10",
    submissionStatus: "approved",
    submittedAt: "2026-03-09T11:20:00Z",
    reviewedBy: "Exam Officer — Mr. Peter Odhiambo",
    reviewedAt: "2026-03-10T09:15:00Z",
    activities: [
      {
        id: "act-sci-prac",
        name: "Practical",
        approach: "practical",
        maxScore: 100,
        weight: 50,
        criteria: "Apparatus handling, measurement precision, and safety adherence",
        sloIds: ["slo-sci-1-2-a"],
      },
      {
        id: "act-sci-port",
        name: "Portfolio",
        approach: "portfolio",
        maxScore: 100,
        weight: 50,
        criteria: "Lab observation logs and reflective analysis",
        sloIds: ["slo-sci-1-2-a"],
      },
    ],
  },
  {
    id: "asm-sci-10n-1",
    title: "Term 1 Laboratory Investigation & Oral Defense",
    academicYear: "2026",
    term: "Term 1",
    periodId: "per-2026-t1-mid",
    grade: "Grade 10",
    className: "Grade 10",
    stream: "North",
    subject: "Integrated Science",
    teacherId: "tch-otieno",
    teacherName: "Ms. Otieno Auma",
    dueDate: "2026-03-15",
    submissionStatus: "submitted",
    submittedAt: "2026-03-14T14:10:00Z",
    activities: [
      {
        id: "act-sci-10n-prac",
        name: "Practical",
        approach: "practical",
        maxScore: 100,
        weight: 60,
        criteria: "Experimental setup and data recording",
        sloIds: ["slo-sci-1-2-a"],
      },
      {
        id: "act-sci-10n-oral",
        name: "Oral Defense",
        approach: "oral",
        maxScore: 100,
        weight: 40,
        criteria: "Verbal explanation of experimental variables",
        sloIds: ["slo-sci-1-2-a"],
      },
    ],
  },
];

export const SAMPLE_MARKS: MarkEntry[] = [
  // Grade 10 East — Computer Studies (includes illustrative records 001–004 + special status / missing on 005)
  { id: "mk-1", assessmentId: "asm-cs-10e-1", activityId: "act-cs-proj", learnerId: "lrn-001", rawScore: 85, status: "valid", updatedAt: "2026-03-12T15:00:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-2", assessmentId: "asm-cs-10e-1", activityId: "act-cs-prac", learnerId: "lrn-001", rawScore: 90, status: "valid", updatedAt: "2026-03-12T15:00:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-3", assessmentId: "asm-cs-10e-1", activityId: "act-cs-writ", learnerId: "lrn-001", rawScore: 78, status: "valid", updatedAt: "2026-03-12T15:00:00Z", updatedBy: "Mr. Kamau Mwangi" },

  { id: "mk-4", assessmentId: "asm-cs-10e-1", activityId: "act-cs-proj", learnerId: "lrn-002", rawScore: 72, status: "valid", updatedAt: "2026-03-12T15:05:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-5", assessmentId: "asm-cs-10e-1", activityId: "act-cs-prac", learnerId: "lrn-002", rawScore: 80, status: "valid", updatedAt: "2026-03-12T15:05:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-6", assessmentId: "asm-cs-10e-1", activityId: "act-cs-writ", learnerId: "lrn-002", rawScore: 69, status: "valid", updatedAt: "2026-03-12T15:05:00Z", updatedBy: "Mr. Kamau Mwangi" },

  { id: "mk-7", assessmentId: "asm-cs-10e-1", activityId: "act-cs-proj", learnerId: "lrn-003", rawScore: 65, status: "valid", updatedAt: "2026-03-12T15:10:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-8", assessmentId: "asm-cs-10e-1", activityId: "act-cs-prac", learnerId: "lrn-003", rawScore: 70, status: "valid", updatedAt: "2026-03-12T15:10:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-9", assessmentId: "asm-cs-10e-1", activityId: "act-cs-writ", learnerId: "lrn-003", rawScore: 74, status: "valid", updatedAt: "2026-03-12T15:10:00Z", updatedBy: "Mr. Kamau Mwangi" },

  { id: "mk-10", assessmentId: "asm-cs-10e-1", activityId: "act-cs-proj", learnerId: "lrn-004", rawScore: 92, status: "valid", updatedAt: "2026-03-12T15:15:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-11", assessmentId: "asm-cs-10e-1", activityId: "act-cs-prac", learnerId: "lrn-004", rawScore: 88, status: "valid", updatedAt: "2026-03-12T15:15:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-12", assessmentId: "asm-cs-10e-1", activityId: "act-cs-writ", learnerId: "lrn-004", rawScore: 95, status: "valid", updatedAt: "2026-03-12T15:15:00Z", updatedBy: "Mr. Kamau Mwangi" },

  // Learner 005 has medical absence (Code X) on Practical
  { id: "mk-13", assessmentId: "asm-cs-10e-1", activityId: "act-cs-proj", learnerId: "lrn-005", rawScore: 46, status: "valid", updatedAt: "2026-03-12T15:20:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-14", assessmentId: "asm-cs-10e-1", activityId: "act-cs-prac", learnerId: "lrn-005", rawScore: null, status: "special_status", specialCode: "X", teacherRemark: "Hospitalized during practical week", updatedAt: "2026-03-12T15:20:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-15", assessmentId: "asm-cs-10e-1", activityId: "act-cs-writ", learnerId: "lrn-005", rawScore: 42, status: "valid", updatedAt: "2026-03-12T15:20:00Z", updatedBy: "Mr. Kamau Mwangi" },

  // Grade 10 West — Mathematics (draft with one pending/not_assessed learner)
  { id: "mk-16", assessmentId: "asm-math-10w-1", activityId: "act-math-cat", learnerId: "lrn-006", rawScore: 84, status: "valid", updatedAt: "2026-03-15T10:00:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-17", assessmentId: "asm-math-10w-1", activityId: "act-math-writ", learnerId: "lrn-006", rawScore: 81, status: "valid", updatedAt: "2026-03-15T10:00:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-18", assessmentId: "asm-math-10w-1", activityId: "act-math-cat", learnerId: "lrn-007", rawScore: 44, status: "valid", updatedAt: "2026-03-15T10:05:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-19", assessmentId: "asm-math-10w-1", activityId: "act-math-writ", learnerId: "lrn-007", rawScore: 38, status: "valid", updatedAt: "2026-03-15T10:05:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-20", assessmentId: "asm-math-10w-1", activityId: "act-math-cat", learnerId: "lrn-008", rawScore: 76, status: "valid", updatedAt: "2026-03-15T10:10:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-21", assessmentId: "asm-math-10w-1", activityId: "act-math-writ", learnerId: "lrn-008", rawScore: null, status: "pending", updatedAt: "2026-03-15T10:10:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-22", assessmentId: "asm-math-10w-1", activityId: "act-math-cat", learnerId: "lrn-009", rawScore: 63, status: "valid", updatedAt: "2026-03-15T10:12:00Z", updatedBy: "Mr. Kamau Mwangi" },
  { id: "mk-23", assessmentId: "asm-math-10w-1", activityId: "act-math-writ", learnerId: "lrn-009", rawScore: 67, status: "valid", updatedAt: "2026-03-15T10:12:00Z", updatedBy: "Mr. Kamau Mwangi" },

  // Grade 10 East — Integrated Science (approved)
  { id: "mk-24", assessmentId: "asm-sci-10e-1", activityId: "act-sci-prac", learnerId: "lrn-001", rawScore: 82, status: "valid", updatedAt: "2026-03-09T11:00:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-25", assessmentId: "asm-sci-10e-1", activityId: "act-sci-port", learnerId: "lrn-001", rawScore: 86, status: "valid", updatedAt: "2026-03-09T11:00:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-26", assessmentId: "asm-sci-10e-1", activityId: "act-sci-prac", learnerId: "lrn-002", rawScore: 75, status: "valid", updatedAt: "2026-03-09T11:05:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-27", assessmentId: "asm-sci-10e-1", activityId: "act-sci-port", learnerId: "lrn-002", rawScore: 79, status: "valid", updatedAt: "2026-03-09T11:05:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-28", assessmentId: "asm-sci-10e-1", activityId: "act-sci-prac", learnerId: "lrn-003", rawScore: 54, status: "valid", updatedAt: "2026-03-09T11:10:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-29", assessmentId: "asm-sci-10e-1", activityId: "act-sci-port", learnerId: "lrn-003", rawScore: 58, status: "valid", updatedAt: "2026-03-09T11:10:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-30", assessmentId: "asm-sci-10e-1", activityId: "act-sci-prac", learnerId: "lrn-004", rawScore: 91, status: "valid", updatedAt: "2026-03-09T11:12:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-31", assessmentId: "asm-sci-10e-1", activityId: "act-sci-port", learnerId: "lrn-004", rawScore: 94, status: "valid", updatedAt: "2026-03-09T11:12:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-32", assessmentId: "asm-sci-10e-1", activityId: "act-sci-prac", learnerId: "lrn-005", rawScore: 41, status: "valid", updatedAt: "2026-03-09T11:15:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-33", assessmentId: "asm-sci-10e-1", activityId: "act-sci-port", learnerId: "lrn-005", rawScore: 45, status: "valid", updatedAt: "2026-03-09T11:15:00Z", updatedBy: "Ms. Otieno Auma" },

  // Grade 10 North — Integrated Science (submitted)
  { id: "mk-34", assessmentId: "asm-sci-10n-1", activityId: "act-sci-10n-prac", learnerId: "lrn-010", rawScore: 88, status: "valid", updatedAt: "2026-03-14T14:00:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-35", assessmentId: "asm-sci-10n-1", activityId: "act-sci-10n-oral", learnerId: "lrn-010", rawScore: 85, status: "valid", updatedAt: "2026-03-14T14:00:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-36", assessmentId: "asm-sci-10n-1", activityId: "act-sci-10n-prac", learnerId: "lrn-011", rawScore: 62, status: "valid", updatedAt: "2026-03-14T14:05:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-37", assessmentId: "asm-sci-10n-1", activityId: "act-sci-10n-oral", learnerId: "lrn-011", rawScore: 66, status: "valid", updatedAt: "2026-03-14T14:05:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-38", assessmentId: "asm-sci-10n-1", activityId: "act-sci-10n-prac", learnerId: "lrn-012", rawScore: 73, status: "valid", updatedAt: "2026-03-14T14:08:00Z", updatedBy: "Ms. Otieno Auma" },
  { id: "mk-39", assessmentId: "asm-sci-10n-1", activityId: "act-sci-10n-oral", learnerId: "lrn-012", rawScore: 77, status: "valid", updatedAt: "2026-03-14T14:08:00Z", updatedBy: "Ms. Otieno Auma" },
];

export const SAMPLE_EVIDENCE_RECORDS: LearnerEvidenceRecord[] = [
  {
    id: "ev-1",
    learnerId: "lrn-001",
    subject: "Computer Studies",
    sloId: "slo-cs-3-1-a",
    activityId: "act-cs-proj",
    assessmentId: "asm-cs-10e-1",
    attainment: "exceeding",
    rubricDescriptor: "Independently decomposes problems into clean functions with thorough validation.",
    teacherObservation: "Brian demonstrated strong algorithmic structuring and mentored peers during lab.",
    portfolioArtifactRef: "port-001/python-inventory-system",
    recordedAt: "2026-03-12T15:00:00Z",
    recordedBy: "Mr. Kamau Mwangi",
  },
  {
    id: "ev-2",
    learnerId: "lrn-003",
    subject: "Computer Studies",
    sloId: "slo-cs-3-2-a",
    activityId: "act-cs-prac",
    assessmentId: "asm-cs-10e-1",
    attainment: "approaching",
    rubricDescriptor: "Implements basic list operations but struggles with nested file error handling.",
    teacherObservation: "Needs targeted guided practice on file exception handling.",
    portfolioArtifactRef: "port-003/csv-parser-draft",
    recordedAt: "2026-03-12T15:10:00Z",
    recordedBy: "Mr. Kamau Mwangi",
  },
  {
    id: "ev-3",
    learnerId: "lrn-004",
    subject: "Computer Studies",
    sloId: "slo-cs-3-2-a",
    activityId: "act-cs-prac",
    assessmentId: "asm-cs-10e-1",
    attainment: "exceeding",
    rubricDescriptor: "Designs resilient file-backed data models with zero unhandled edge cases.",
    teacherObservation: "Exceptional mastery across practical and written tasks.",
    portfolioArtifactRef: "port-004/school-clinic-tracker",
    recordedAt: "2026-03-12T15:15:00Z",
    recordedBy: "Mr. Kamau Mwangi",
  },
];

function parseClassAndStream(rawClassName: string): {
  grade: string;
  className: string;
  stream: string;
} {
  const clean = rawClassName.trim();
  const streamMatch = clean.match(/\b(East|West|North|South|[A-Z])$/i);
  if (streamMatch) {
    const stream = streamMatch[1];
    const base = clean.slice(0, -stream.length).trim();
    return { grade: base || clean, className: base || clean, stream };
  }
  return { grade: clean, className: clean, stream: "East" };
}

export function buildInitialAssessmentStore(
  timetableAllocations: Allocation[] = [],
  schoolName = "Greenfield Secondary School",
): AssessmentStoreState {
  const mergedAssignments: TeacherAssessmentAssignment[] = [...BASE_TEACHER_ASSIGNMENTS];
  const existingKeys = new Set(
    mergedAssignments.map(
      (a) => `${a.teacherName.toLowerCase()}|${a.className.toLowerCase()}|${a.stream.toLowerCase()}|${a.subject.toLowerCase()}`,
    ),
  );

  for (const alloc of timetableAllocations) {
    const { grade, className, stream } = parseClassAndStream(alloc.className);
    const key = `${alloc.teacher.trim().toLowerCase()}|${className.toLowerCase()}|${stream.toLowerCase()}|${alloc.subject.trim().toLowerCase()}`;
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);

    const slug = alloc.teacher
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    mergedAssignments.push({
      id: `asg-alloc-${alloc.id}`,
      teacherId: `tch-${slug}`,
      teacherName: alloc.teacher.trim(),
      tscNo: alloc.tscNo,
      department: alloc.department ?? "Unassigned",
      grade,
      className,
      stream,
      subject: alloc.subject.trim(),
      sourceAllocationId: alloc.id,
    });
  }

  return {
    schoolName: schoolName.trim() || "Greenfield Secondary School",
    activeAcademicYear: "2026",
    activeTerm: "Term 1",
    periods: [
      {
        id: "per-2026-t1-opener",
        academicYear: "2026",
        term: "Term 1",
        name: "Opener Continuous Assessment",
        startDate: "2026-01-19",
        endDate: "2026-02-06",
        isActive: false,
      },
      {
        id: "per-2026-t1-mid",
        academicYear: "2026",
        term: "Term 1",
        name: "Mid-Term Competency & Practical Window",
        startDate: "2026-02-23",
        endDate: "2026-03-20",
        isActive: true,
      },
      {
        id: "per-2026-t1-end",
        academicYear: "2026",
        term: "Term 1",
        name: "End-Term Summative & Portfolio Review",
        startDate: "2026-03-30",
        endDate: "2026-04-10",
        isActive: false,
      },
    ],
    learners: SAMPLE_LEARNERS,
    assignments: mergedAssignments,
    assessments: SAMPLE_ASSESSMENTS,
    marks: SAMPLE_MARKS,
    gradingVersions: [ILLUSTRATIVE_CBC_GRADING_2026_T1],
    activeGradingVersionId: ILLUSTRATIVE_CBC_GRADING_2026_T1.id,
    competencyNodes: SAMPLE_COMPETENCY_NODES,
    evidenceRecords: SAMPLE_EVIDENCE_RECORDS,
  };
}