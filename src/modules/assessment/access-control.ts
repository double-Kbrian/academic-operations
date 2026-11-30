/**
 * Demo-only presentation filtering. Callers provide the session and data, so
 * these checks must never be treated as production authorization.
 */
import type {
  AssessmentDefinition,
  AssessmentStoreState,
  AssessmentUserRole,
  LearnerRecord,
  MarkEntry,
  TeacherAssessmentAssignment,
} from "./types";

export interface AssessmentSessionContext {
  role: AssessmentUserRole;
  teacherId: string;
  userName: string;
}

export function canConfigureGrading(role: AssessmentUserRole): boolean {
  return role === "exam_officer";
}

export function canApproveOrReturnSubmissions(role: AssessmentUserRole): boolean {
  return role === "exam_officer";
}

export function canGenerateInstitutionalReports(role: AssessmentUserRole): boolean {
  return role === "exam_officer" || role === "school_admin";
}

export function canApproveSpecificSubmission(
  session: AssessmentSessionContext,
  assessment: AssessmentDefinition,
): boolean {
  if (session.role !== "exam_officer") return false;
  // An Exam Officer who also teaches cannot approve their own submission
  return assessment.teacherId !== session.teacherId;
}

export function getPermittedAssignments(
  store: AssessmentStoreState,
  session: AssessmentSessionContext,
): TeacherAssessmentAssignment[] {
  if (session.role === "exam_officer" || session.role === "school_admin") {
    return store.assignments;
  }
  return store.assignments.filter((a) => a.teacherId === session.teacherId);
}

export function isScopePermitted(
  store: AssessmentStoreState,
  session: AssessmentSessionContext,
  scope: { className?: string; stream?: string; subject?: string },
): boolean {
  if (session.role === "exam_officer" || session.role === "school_admin") {
    return true;
  }
  return store.assignments.some((a) => {
    if (a.teacherId !== session.teacherId) return false;
    if (scope.className && a.className !== scope.className) return false;
    if (scope.stream && a.stream !== scope.stream) return false;
    if (scope.subject && a.subject !== scope.subject) return false;
    return true;
  });
}

export function getPermittedAssessments(
  store: AssessmentStoreState,
  session: AssessmentSessionContext,
): AssessmentDefinition[] {
  if (session.role === "exam_officer" || session.role === "school_admin") {
    return store.assessments;
  }
  const permittedKeys = new Set(
    getPermittedAssignments(store, session).map(
      (a) => `${a.className}|${a.stream}|${a.subject}`,
    ),
  );
  return store.assessments.filter(
    (item) =>
      item.teacherId === session.teacherId &&
      permittedKeys.has(`${item.className}|${item.stream}|${item.subject}`),
  );
}

export function getPermittedLearners(
  store: AssessmentStoreState,
  session: AssessmentSessionContext,
): LearnerRecord[] {
  if (session.role === "exam_officer" || session.role === "school_admin") {
    return store.learners;
  }
  const permittedClasses = new Set(
    getPermittedAssignments(store, session).map((a) => `${a.className}|${a.stream}`),
  );
  return store.learners.filter((l) =>
    permittedClasses.has(`${l.className}|${l.stream}`),
  );
}

export function canMutateMarks(
  store: AssessmentStoreState,
  session: AssessmentSessionContext,
  assessmentId: string,
): { allowed: boolean; reason?: string } {
  const assessment = store.assessments.find((a) => a.id === assessmentId);
  if (!assessment) {
    return { allowed: false, reason: "Assessment not found." };
  }
  if (assessment.submissionStatus === "approved") {
    return {
      allowed: false,
      reason: "Approved submissions are locked unless returned by the Exam Officer.",
    };
  }
  if (session.role === "school_admin") {
    return {
      allowed: false,
      reason: "School Administrators have read-only analytics access.",
    };
  }
  if (session.role === "exam_officer") {
    return { allowed: true };
  }
  if (assessment.teacherId !== session.teacherId) {
    return {
      allowed: false,
      reason: "Unauthorized: assessment belongs to another teacher.",
    };
  }
  if (
    !isScopePermitted(store, session, {
      className: assessment.className,
      stream: assessment.stream,
      subject: assessment.subject,
    })
  ) {
    return {
      allowed: false,
      reason: "Unauthorized: class, stream, or subject is not assigned to you.",
    };
  }
  return { allowed: true };
}

export function filterPermittedMarks(
  store: AssessmentStoreState,
  session: AssessmentSessionContext,
): MarkEntry[] {
  const allowedIds = new Set(
    getPermittedAssessments(store, session).map((a) => a.id),
  );
  return store.marks.filter((m) => allowedIds.has(m.assessmentId));
}