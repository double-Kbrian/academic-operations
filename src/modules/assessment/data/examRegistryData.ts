export type ExamStatus = 'Published' | 'Released' | 'Draft' | 'Withdrawn';

export type ExamTerm = 'Term 3' | 'Term 2' | 'Term 1';

export interface ExamRecord {
  id: string;
  academicYear: string;
  term: ExamTerm;
  examName: string;
  className: string;
  status: ExamStatus;
  updatedBy: string;
  updatedOn: string;
  defaultStream?: string;
}

export const ACADEMIC_YEAR_OPTIONS = ['2026', '2025', '2024'];

export const INITIAL_EXAM_RECORDS: ExamRecord[] = [
  // Term 3
  {
    id: 't3-2026-end-year-sba-g10',
    academicYear: '2026',
    term: 'Term 3',
    examName: 'END YEAR SBA',
    className: 'Grade 10',
    status: 'Published',
    updatedBy: 'Incharge',
    updatedOn: '30/10/2026',
    defaultStream: 'Grade 10 Winners',
  },
  {
    id: 't3-2026-end-year-f3',
    academicYear: '2026',
    term: 'Term 3',
    examName: 'END YEAR',
    className: 'Form 3',
    status: 'Released',
    updatedBy: 'Incharge',
    updatedOn: '14/10/2026',
  },
  {
    id: 't3-2026-pre-kcse-f4',
    academicYear: '2026',
    term: 'Term 3',
    examName: 'PRE-KCSE',
    className: 'Form 4',
    status: 'Released',
    updatedBy: 'Incharge',
    updatedOn: '02/10/2026',
  },

  // Term 2
  {
    id: 't2-2026-end-term-g10',
    academicYear: '2026',
    term: 'Term 2',
    examName: 'END TERM',
    className: 'Grade 10',
    status: 'Released',
    updatedBy: 'Incharge',
    updatedOn: '27/08/2026',
    defaultStream: 'Grade 10 Winners',
  },
  {
    id: 't2-2026-end-term-f3',
    academicYear: '2026',
    term: 'Term 2',
    examName: 'END TERM',
    className: 'Form 3',
    status: 'Released',
    updatedBy: 'Incharge',
    updatedOn: '27/08/2026',
  },
  {
    id: 't2-2026-end-term-f4',
    academicYear: '2026',
    term: 'Term 2',
    examName: 'END TERM',
    className: 'Form 4',
    status: 'Released',
    updatedBy: 'Incharge',
    updatedOn: '27/08/2026',
  },
];