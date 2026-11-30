import type {
  AchievementLevelCode,
  AssessmentDefinition,
  AssessmentStoreState,
  CompetencyAttainmentLevel,
  GradingScaleVersion,
  LearnerRecord,
  MarkEntry,
  ReportingCode,
  SpecialStatusCode,
} from "./types";

export interface ValidatedMarkInput {
  rawScore: number | null;
  status: MarkEntry["status"];
  specialCode?: SpecialStatusCode;
}

export interface LearnerAssessmentSummary<
  TLearner extends Pick<LearnerRecord, "id"> = LearnerRecord,
> {
  learner: TLearner;
  assessmentId: string;
  weightedScore: number | null;
  isComplete: boolean;
  missingActivities: string[];
  specialCode: SpecialStatusCode | null;
  reportingCode: ReportingCode;
}

export function validateRawMarkInput(rawText: string): {
  valid: boolean;
  parsed?: ValidatedMarkInput;
  error?: string;
} {
  const trimmed = rawText.trim().toUpperCase();
  if (!trimmed || trimmed === "-" || trimmed === "NA") {
    return {
      valid: true,
      parsed: { rawScore: null, status: "not_assessed" },
    };
  }
  if (trimmed === "PENDING" || trimmed === "P") {
    return {
      valid: true,
      parsed: { rawScore: null, status: "pending" },
    };
  }
  if (trimmed === "ABS" || trimmed === "ABSENT") {
    return {
      valid: true,
      parsed: { rawScore: null, status: "absent" },
    };
  }
  if (trimmed === "EX" || trimmed === "EXEMPT" || trimmed === "EXEMPTED") {
    return {
      valid: true,
      parsed: { rawScore: null, status: "exempted" },
    };
  }
  if (trimmed === "X" || trimmed === "Y") {
    return {
      valid: true,
      parsed: {
        rawScore: null,
        status: "special_status",
        specialCode: trimmed as SpecialStatusCode,
      },
    };
  }

  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return {
      valid: false,
      error: `Invalid entry "${rawText}". Enter 0–100, X, Y, ABS, EX, or leave blank.`,
    };
  }
  if (num < 0 || num > 100) {
    return {
      valid: false,
      error: `Mark ${num} is out of bounds (must be between 0 and 100).`,
    };
  }

  return {
    valid: true,
    parsed: {
      rawScore: Math.round(num * 100) / 100,
      status: "valid",
    },
  };
}

export function resolveAchievementCode(
  score: number | null,
  scale: GradingScaleVersion,
): AchievementLevelCode | "INC" {
  if (score === null || !Number.isFinite(score)) return "INC";
  const clamped = Math.max(0, Math.min(100, score));
  const sorted = [...scale.bands].sort((a, b) => a.reportingOrder - b.reportingOrder);
  for (const band of sorted) {
    if (clamped >= band.minScore && clamped <= band.maxScore) {
      return band.code;
    }
  }
  return "BE2";
}

export function getActiveGradingScale(
  store: Pick<AssessmentStoreState, "gradingVersions" | "activeGradingVersionId">,
  academicYear?: string,
  term?: string,
): GradingScaleVersion {
  if (academicYear && term) {
    const exact = store.gradingVersions.find(
      (v) => v.academicYear === academicYear && v.term === term,
    );
    if (exact) return exact;
  }
  return (
    store.gradingVersions.find((v) => v.id === store.activeGradingVersionId) ??
    store.gradingVersions[0]
  );
}

export function evaluateLearnerAssessment<
  TLearner extends Pick<LearnerRecord, "id">,
>(
  learner: TLearner,
  assessment: AssessmentDefinition,
  marks: MarkEntry[],
  scale: GradingScaleVersion,
): LearnerAssessmentSummary<TLearner> {
  const learnerMarks = marks.filter(
    (m) => m.assessmentId === assessment.id && m.learnerId === learner.id,
  );
  const byActivity = new Map(learnerMarks.map((m) => [m.activityId, m]));

  // Check if a special institutional code (X or Y) applies
  const specialEntry = learnerMarks.find(
    (m) => m.status === "special_status" && m.specialCode,
  );
  if (specialEntry?.specialCode) {
    return {
      learner,
      assessmentId: assessment.id,
      weightedScore: null,
      isComplete: false,
      missingActivities: [],
      specialCode: specialEntry.specialCode,
      reportingCode: specialEntry.specialCode,
    };
  }

  const missingActivities: string[] = [];
  let weightedNumerator = 0;
  let totalActiveWeight = 0;

  for (const activity of assessment.activities) {
    const entry = byActivity.get(activity.id);
    if (!entry || entry.status === "not_assessed" || entry.status === "pending") {
      missingActivities.push(activity.name);
      continue;
    }
    if (entry.status === "absent") {
      missingActivities.push(`${activity.name} (Absent)`);
      continue;
    }
    if (entry.status === "exempted") {
      // Exempted activities do not penalize the learner or count as missing
      continue;
    }
    if (entry.status === "valid" && entry.rawScore !== null) {
      const normalizedPercent =
        activity.maxScore > 0 ? (entry.rawScore / activity.maxScore) * 100 : 0;
      weightedNumerator += normalizedPercent * activity.weight;
      totalActiveWeight += activity.weight;
    }
  }

  const isComplete =
    missingActivities.length === 0 &&
    assessment.activities.length > 0 &&
    totalActiveWeight > 0;

  const weightedScore =
    totalActiveWeight > 0
      ? Math.round((weightedNumerator / totalActiveWeight) * 10) / 10
      : null;

  const reportingCode: ReportingCode = !isComplete
    ? "INC"
    : resolveAchievementCode(weightedScore, scale);

  return {
    learner,
    assessmentId: assessment.id,
    weightedScore,
    isComplete,
    missingActivities,
    specialCode: null,
    reportingCode,
  };
}

export function requiresAcademicIntervention(
  reportingCode: ReportingCode,
  competencyLevels: CompetencyAttainmentLevel[],
): boolean {
  if (reportingCode === "AE2" || reportingCode === "BE1" || reportingCode === "BE2") {
    return true;
  }
  return competencyLevels.some((lvl) => lvl === "below" || lvl === "approaching");
}