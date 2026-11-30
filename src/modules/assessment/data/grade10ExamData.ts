export type CbePerformanceLevel =
  | 'Exceeding Expectations'
  | 'Meeting Expectations'
  | 'Approaching Expectations'
  | 'Below Expectations';

export interface SubjectPerformanceRow {
  name: string;
  points: number;
  change: number;
  performanceLevel: CbePerformanceLevel;
}

export interface StreamGradeBreakdownRow {
  id: string;
  streamName: string;
  ee1: number;
  ee2: number;
  me1: number;
  me2: number;
  ae1: number;
  ae2: number;
  be1: number;
  be2: number;
  xy: number;
  entries: number;
  satCount?: number;
  totalStudents?: number;
  meanMarks: number;
  mmDev: number;
  meanPoints: number;
  mpDev: number;
  performanceLevel: CbePerformanceLevel;
  classTeacherOrNote: string;
  tscNoOrSubNote?: string;
}

export interface ExamTrendPoint {
  examLabel: string;
  meanPoints: number;
  meanMarks: number;
}

export interface StreamExamProfile {
  streamName: string;
  termLabel: string;
  satCount: number;
  totalStudents: number;
  curriculumLabel: string;
  meanMarks: number;
  mmDev: number;
  meanPoints: number;
  mpDev: number;
  performanceLevel: CbePerformanceLevel;
  subjects: SubjectPerformanceRow[];
  trendHistory: ExamTrendPoint[];
}

export const COMPARISON_EXAM_OPTIONS = [
  'Opener Exam (2026 Term 1)',
  'Mid-Term Exam (2026 Term 1)',
  'Baseline Assessment (Grade 10)',
];

export const CHANGE_EXAM_OPTIONS = [
  'End Term (2026 Term 1)',
  'Mid-Term Exam (2026 Term 1)',
  'Opener Exam (2026 Term 1)',
];

export const SUBJECT_FILTER_OPTIONS = [
  'Overall (All Curriculum Subjects)',
  'Chemistry',
  'Physics',
  'Kiswahili',
  'English',
  'Biology',
  'Computer Studies',
  'Agriculture',
  'Community Service Learning',
  'Home Science',
  'Core Mathematics',
];

export const GRADE_10_SUBJECT_PERFORMANCE: SubjectPerformanceRow[] = [
  {
    name: 'Chemistry',
    points: 6.8824,
    change: 0.0,
    performanceLevel: 'Exceeding Expectations',
  },
  {
    name: 'Physics',
    points: 5.8182,
    change: 0.0,
    performanceLevel: 'Meeting Expectations',
  },
  {
    name: 'Kiswahili',
    points: 5.7551,
    change: 0.0,
    performanceLevel: 'Meeting Expectations',
  },
  {
    name: 'English',
    points: 5.74,
    change: 0.0,
    performanceLevel: 'Meeting Expectations',
  },
  {
    name: 'Biology',
    points: 5.7143,
    change: 0.0,
    performanceLevel: 'Meeting Expectations',
  },
  {
    name: 'Computer Studies',
    points: 5.6667,
    change: 0.0,
    performanceLevel: 'Meeting Expectations',
  },
  {
    name: 'Agriculture',
    points: 5.3235,
    change: 0.0,
    performanceLevel: 'Meeting Expectations',
  },
  {
    name: 'Community Service Learning',
    points: 5.2449,
    change: 0.0,
    performanceLevel: 'Meeting Expectations',
  },
  {
    name: 'Home Science',
    points: 5.1538,
    change: 0.0,
    performanceLevel: 'Meeting Expectations',
  },
  {
    name: 'Core Mathematics',
    points: 4.52,
    change: 0.0,
    performanceLevel: 'Meeting Expectations',
  },
];

export const GRADE_10_GRADE_BREAKDOWN: StreamGradeBreakdownRow[] = [
  {
    id: 'g10-victors',
    streamName: 'Grade 10 Victors',
    ee1: 0,
    ee2: 13,
    me1: 4,
    me2: 12,
    ae1: 4,
    ae2: 3,
    be1: 0,
    be2: 0,
    xy: 0,
    entries: 54,
    meanMarks: 58.5,
    mmDev: 0,
    meanPoints: 5.4815,
    mpDev: 0,
    performanceLevel: 'Meeting Expectations',
    classTeacherOrNote: 'Class Teacher',
    tscNoOrSubNote: 'TSC No',
  },
  {
    id: 'g10-winners',
    streamName: 'Grade 10 Winners',
    ee1: 0,
    ee2: 3,
    me1: 26,
    me2: 15,
    ae1: 4,
    ae2: 0,
    be1: 0,
    be2: 2,
    xy: 0,
    entries: 50,
    satCount: 50,
    totalStudents: 52,
    meanMarks: 59.1,
    mmDev: 0,
    meanPoints: 5.4,
    mpDev: 0,
    performanceLevel: 'Meeting Expectations',
    classTeacherOrNote: 'SubjectTeacher',
  },
  {
    id: 'g10-achievers',
    streamName: 'Grade 10 Achievers',
    ee1: 0,
    ee2: 3,
    me1: 20,
    me2: 14,
    ae1: 8,
    ae2: 0,
    be1: 0,
    be2: 1,
    xy: 0,
    entries: 46,
    meanMarks: 57.0,
    mmDev: 0,
    meanPoints: 5.3043,
    mpDev: 0,
    performanceLevel: 'Meeting Expectations',
    classTeacherOrNote: 'SubjectTeacher',
  },
  {
    id: 'g10-leaders',
    streamName: 'Grade 10 Leaders',
    ee1: 0,
    ee2: 4,
    me1: 18,
    me2: 17,
    ae1: 3,
    ae2: 0,
    be1: 1,
    be2: 2,
    xy: 0,
    entries: 45,
    meanMarks: 57.1,
    mmDev: 0,
    meanPoints: 5.2667,
    mpDev: 0,
    performanceLevel: 'Meeting Expectations',
    classTeacherOrNote: 'SubjectTeacher',
  },
  {
    id: 'g10-conquerors',
    streamName: 'Grade 10 Conquerors',
    ee1: 0,
    ee2: 4,
    me1: 26,
    me2: 15,
    ae1: 1,
    ae2: 0,
    be1: 0,
    be2: 5,
    xy: 0,
    entries: 51,
    meanMarks: 60.6,
    mmDev: 0,
    meanPoints: 5.2549,
    mpDev: 0,
    performanceLevel: 'Meeting Expectations',
    classTeacherOrNote: 'SubjectTeacher',
  },
  {
    id: 'g10-heroines',
    streamName: 'Grade 10 Heroines',
    ee1: 0,
    ee2: 0,
    me1: 28,
    me2: 14,
    ae1: 6,
    ae2: 0,
    be1: 0,
    be2: 3,
    xy: 0,
    entries: 51,
    meanMarks: 57.5,
    mmDev: 0,
    meanPoints: 5.1961,
    mpDev: 0,
    performanceLevel: 'Meeting Expectations',
    classTeacherOrNote: 'SubjectTeacher',
  },
  {
    id: 'g10-brilliants',
    streamName: 'Grade 10 Brilliants',
    ee1: 0,
    ee2: 2,
    me1: 24,
    me2: 12,
    ae1: 9,
    ae2: 0,
    be1: 1,
    be2: 2,
    xy: 0,
    entries: 50,
    meanMarks: 56.2,
    mmDev: 0,
    meanPoints: 5.16,
    mpDev: 0,
    performanceLevel: 'Meeting Expectations',
    classTeacherOrNote: 'SubjectTeacher',
  },
  {
    id: 'g10-champions',
    streamName: 'Grade 10 Champions',
    ee1: 0,
    ee2: 2,
    me1: 11,
    me2: 15,
    ae1: 7,
    ae2: 1,
    be1: 0,
    be2: 7,
    xy: 0,
    entries: 43,
    meanMarks: 51.3,
    mmDev: 0,
    meanPoints: 4.4884,
    mpDev: 0,
    performanceLevel: 'Approaching Expectations',
    classTeacherOrNote: 'SubjectTeacher',
  },
  {
    id: 'g10-cohort',
    streamName: 'Grade 10',
    ee1: 0,
    ee2: 19,
    me1: 18,
    me2: 71,
    ae1: 14,
    ae2: 4,
    be1: 2,
    be2: 42,
    xy: 2,
    entries: 200,
    meanMarks: 57.3,
    mmDev: 0,
    meanPoints: 5.2077,
    mpDev: 0,
    performanceLevel: 'Meeting Expectations',
    classTeacherOrNote: 'SubjectTeacher',
  },
];

export const STREAM_EXAM_PROFILES: Record<string, StreamExamProfile> =
  Object.fromEntries(
    GRADE_10_GRADE_BREAKDOWN.map((row) => {
      const streamFactor =
        row.streamName === 'Grade 10 Winners'
          ? 1
          : row.meanPoints / 5.4;

      const adjustedSubjects: SubjectPerformanceRow[] =
        row.streamName === 'Grade 10 Winners'
          ? GRADE_10_SUBJECT_PERFORMANCE
          : GRADE_10_SUBJECT_PERFORMANCE.map((sub) => {
              const scaledPoints = Number(
                Math.min(8, Math.max(1, sub.points * streamFactor)).toFixed(4)
              );
              const level: CbePerformanceLevel =
                scaledPoints >= 6.5
                  ? 'Exceeding Expectations'
                  : scaledPoints >= 4.25
                  ? 'Meeting Expectations'
                  : scaledPoints >= 2.5
                  ? 'Approaching Expectations'
                  : 'Below Expectations';
              return {
                ...sub,
                points: scaledPoints,
                change: 0.0,
                performanceLevel: level,
              };
            });

      return [
        row.streamName,
        {
          streamName: row.streamName,
          termLabel: 'End Term - (2026 Term 1)',
          satCount: row.satCount ?? row.entries,
          totalStudents: row.totalStudents ?? row.entries,
          curriculumLabel: 'Curriculum Subjects',
          meanMarks: row.meanMarks,
          mmDev: row.mmDev,
          meanPoints: Number(row.meanPoints.toFixed(2)),
          mpDev: row.mpDev,
          performanceLevel: row.performanceLevel,
          subjects: adjustedSubjects,
          trendHistory: [
            {
              examLabel: 'Opener (T1 26)',
              meanPoints: Number((row.meanPoints - 0.35).toFixed(2)),
              meanMarks: Number((row.meanMarks - 2.4).toFixed(1)),
            },
            {
              examLabel: 'Mid-Term (T1 26)',
              meanPoints: Number((row.meanPoints - 0.12).toFixed(2)),
              meanMarks: Number((row.meanMarks - 0.9).toFixed(1)),
            },
            {
              examLabel: 'End Term (T1 26)',
              meanPoints: Number(row.meanPoints.toFixed(2)),
              meanMarks: Number(row.meanMarks.toFixed(1)),
            },
          ],
        },
      ];
    })
  );