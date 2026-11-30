import { useMemo, useState } from "react";
import { Award, BookOpenCheck, Plus, Sparkles } from "lucide-react";
import type {
  AssessmentStoreState,
  CompetencyAttainmentLevel,
  LearnerEvidenceRecord,
} from "../types";
import type { AssessmentSessionContext } from "../access-control";

interface CompetencyAnalyticsViewProps {
  store: AssessmentStoreState;
  session: AssessmentSessionContext;
  onAddEvidence: (record: LearnerEvidenceRecord) => void;
}

const ATTAINMENT_LABELS: Record<CompetencyAttainmentLevel, string> = {
  exceeding: "Exceeding Competency Evidence",
  meeting: "Meeting Competency Evidence",
  approaching: "Approaching (Needs Guided Practice)",
  below: "Below (Intervention Priority)",
  not_evidenced: "Not Yet Evidenced",
};

export function CompetencyAnalyticsView({
  store,
  session,
  onAddEvidence,
}: CompetencyAnalyticsViewProps) {
  const subjects = useMemo(
    () => Array.from(new Set(store.competencyNodes.map((n) => n.subject))),
    [store.competencyNodes],
  );
  const [subjectFilter, setSubjectFilter] = useState<string>(subjects[0] ?? "ALL");
  const [selectedLearnerId, setSelectedLearnerId] = useState<string>(
    store.learners[0]?.id ?? "",
  );
  const [selectedSloId, setSelectedSloId] = useState<string>(
    store.competencyNodes[0]?.sloId ?? "",
  );
  const [attainment, setAttainment] =
    useState<CompetencyAttainmentLevel>("meeting");
  const [observation, setObservation] = useState<string>("");
  const [rubricNote, setRubricNote] = useState<string>("");

  const visibleNodes = useMemo(() => {
    return store.competencyNodes.filter((n) =>
      subjectFilter === "ALL" ? true : n.subject === subjectFilter,
    );
  }, [store.competencyNodes, subjectFilter]);

  function handleLogEvidence(e: React.FormEvent) {
    e.preventDefault();
    const node =
      store.competencyNodes.find((n) => n.sloId === selectedSloId) ?? visibleNodes[0];
    if (!node || !selectedLearnerId) return;

    const matchingAssessment =
      store.assessments.find((a) => a.subject === node.subject) ?? store.assessments[0];
    const firstActivity = matchingAssessment?.activities[0];

    const record: LearnerEvidenceRecord = {
      id: `ev-${crypto.randomUUID()}`,
      learnerId: selectedLearnerId,
      subject: node.subject,
      sloId: node.sloId,
      activityId: firstActivity?.id ?? "act-general",
      assessmentId: matchingAssessment?.id ?? "asm-general",
      attainment,
      rubricDescriptor:
        rubricNote.trim() || ATTAINMENT_LABELS[attainment],
      teacherObservation:
        observation.trim() ||
        "Observed learner demonstration during continuous assessment task.",
      recordedAt: new Date().toISOString(),
      recordedBy: session.userName,
    };

    onAddEvidence(record);
    setObservation("");
    setRubricNote("");
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BookOpenCheck className="size-5 text-primary shrink-0" />
          <div>
            <h2 className="text-sm font-bold">
              Competency Hierarchy &amp; Evidence Attainment
            </h2>
            <p className="text-xs text-muted-foreground">
              Subject → Strand → Sub-strand → Specific Learning Outcome → Evidence. Competency attainment is tracked independently from raw numerical averages.
            </p>
          </div>
        </div>

        <select
          aria-label="Filter Competency Subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
        >
          <option value="ALL">All Subjects</option>
          {subjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Hierarchy & Outcome Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleNodes.map((node) => {
          const nodeEvidence = store.evidenceRecords.filter(
            (ev) => ev.sloId === node.sloId,
          );
          const supportNeededCount = nodeEvidence.filter(
            (ev) => ev.attainment === "approaching" || ev.attainment === "below",
          ).length;

          return (
            <div
              key={node.sloId}
              className="rounded-2xl border border-border bg-card p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-primary">
                <span>
                  {node.subject} · {node.sloCode}
                </span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-foreground">
                  {nodeEvidence.length} evidence item(s)
                </span>
              </div>

              <div className="text-xs font-bold">{node.strandName}</div>
              <div className="text-[11px] font-semibold text-muted-foreground">
                Sub-strand: {node.subStrandName}
              </div>
              <p className="text-xs">{node.sloDescription}</p>

              <div className="pt-2 border-t border-border/70 flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">
                  Support needed:{" "}
                  <strong className="font-mono text-amber-600 dark:text-amber-400">
                    {supportNeededCount}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 font-medium">
                  <Award className="size-3.5 text-primary" /> Rubric &amp; Observation Linked
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Record New Competency Evidence & Observation */}
      <form
        onSubmit={handleLogEvidence}
        className="rounded-2xl border border-border bg-card p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Sparkles className="size-4 text-primary" />
          <span>Log Competency Evidence &amp; Teacher Observation</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label htmlFor="ev-learner" className="text-xs font-semibold">
              Learner
            </label>
            <select
              id="ev-learner"
              value={selectedLearnerId}
              onChange={(e) => setSelectedLearnerId(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              {store.learners.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.admissionNo} — {l.fullName} ({l.className} {l.stream})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="ev-slo" className="text-xs font-semibold">
              Specific Learning Outcome (SLO)
            </label>
            <select
              id="ev-slo"
              value={selectedSloId}
              onChange={(e) => setSelectedSloId(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              {store.competencyNodes.map((n) => (
                <option key={n.sloId} value={n.sloId}>
                  {n.sloCode} — {n.subject}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="ev-attainment" className="text-xs font-semibold">
              Demonstrated Attainment
            </label>
            <select
              id="ev-attainment"
              value={attainment}
              onChange={(e) =>
                setAttainment(e.target.value as CompetencyAttainmentLevel)
              }
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              {Object.entries(ATTAINMENT_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="ev-rubric" className="text-xs font-semibold">
              Rubric Criterion Evidence
            </label>
            <input
              id="ev-rubric"
              value={rubricNote}
              onChange={(e) => setRubricNote(e.target.value)}
              placeholder="e.g. Demonstrates accurate modular design with minor syntax guidance"
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ev-obs" className="text-xs font-semibold">
              Teacher Observation Note
            </label>
            <input
              id="ev-obs"
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="e.g. Collaborated effectively in practical task"
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 text-xs font-semibold hover:bg-primary/90"
          >
            <Plus className="size-4" /> Save Evidence Record
          </button>
        </div>
      </form>
    </div>
  );
}