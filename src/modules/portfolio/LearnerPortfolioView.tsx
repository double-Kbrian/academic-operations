import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  FileCheck2,
  FolderKanban,
  GraduationCap,
  Layers,
  MessageSquareQuote,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import type {
  EvidenceVerificationState,
  LearnerPortfolioData,
  PortfolioEvidenceItem,
  PortfolioRoleView,
} from "./types";
import {
  ACCEPTED_EVIDENCE_FILES,
  clampPercentage,
  formatFileSize,
  isSafeEvidenceUrl,
  validateEvidenceFiles,
} from "./evidence-utils";
import { resolvePortfolioActionPermissions } from "./permissions";
import "./LearnerPortfolioView.css";

const AchievementBreakdownChart = lazy(() =>
  import("./components/PortfolioCharts").then((module) => ({
    default: module.AchievementBreakdownChart,
  })),
);
const CompetencyHeatmap = lazy(() =>
  import("./components/PortfolioCharts").then((module) => ({
    default: module.CompetencyHeatmap,
  })),
);
const CompetencyRadarChart = lazy(() =>
  import("./components/PortfolioCharts").then((module) => ({
    default: module.CompetencyRadarChart,
  })),
);
const SubjectComparisonBarChart = lazy(() =>
  import("./components/PortfolioCharts").then((module) => ({
    default: module.SubjectComparisonBarChart,
  })),
);
const TermTrajectoryChart = lazy(() =>
  import("./components/PortfolioCharts").then((module) => ({
    default: module.TermTrajectoryChart,
  })),
);

function PortfolioChartFallback() {
  return (
    <div
      className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500"
      role="status"
    >
      Loading learning analytics…
    </div>
  );
}

interface LearnerPortfolioViewProps {
  data: LearnerPortfolioData;
  permissions: {
    canAddEvidence: boolean;
    canVerifyEvidence: boolean;
  };
  allowRolePreview?: boolean;
  onUpdateProjectState?: (
    projectId: string,
    nextState: EvidenceVerificationState,
  ) => void;
  onAddEvidence: (
    projectId: string,
    evidenceItems: PortfolioEvidenceItem[],
  ) => void;
}

type PortfolioSectionId =
  | "overview"
  | "performance"
  | "competencies"
  | "skills"
  | "projects"
  | "feedback"
  | "timeline"
  | "careers"
  | "achievements";

const NAV_ITEMS: Array<{
  id: PortfolioSectionId;
  label: string;
  icon: typeof Layers;
}> = [
  { id: "overview", label: "Overview", icon: Layers },
  { id: "performance", label: "Academic Performance", icon: TrendingUp },
  { id: "competencies", label: "Competencies", icon: Sparkles },
  { id: "skills", label: "21st-Century Skills", icon: CheckCircle2 },
  { id: "projects", label: "Projects & Evidence", icon: FolderKanban },
  { id: "feedback", label: "Teacher Feedback", icon: MessageSquareQuote },
  { id: "timeline", label: "Growth Timeline", icon: GraduationCap },
  { id: "careers", label: "Career Exploration", icon: Compass },
  { id: "achievements", label: "Achievements", icon: Award },
];

const VERIFICATION_BADGE: Record<
  EvidenceVerificationState,
  { label: string; classes: string }
> = {
  draft: {
    label: "Draft",
    classes: "bg-slate-100 text-slate-700 border-slate-300",
  },
  submitted: {
    label: "Submitted",
    classes: "bg-sky-50 text-sky-700 border-sky-200",
  },
  under_review: {
    label: "Under Review",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  verified: {
    label: "Verified",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  returned: {
    label: "Returned for Improvement",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function LearnerPortfolioView({
  data,
  permissions,
  allowRolePreview = false,
  onUpdateProjectState,
  onAddEvidence,
}: LearnerPortfolioViewProps) {
  const [section, setSection] = useState<PortfolioSectionId>("overview");
  const [roleView, setRoleView] = useState<PortfolioRoleView>("learner");
  const [selectedTerm, setSelectedTerm] = useState<"term1" | "term2" | "term3">(
    "term2",
  );
  const [selectedSubjectName, setSelectedSubjectName] = useState<string>(
    data.subjects[0]?.subject ?? "",
  );
  const [selectedCompetencyId, setSelectedCompetencyId] = useState<string>(
    data.competencies[0]?.id ?? "",
  );
  const [evidenceStateFilter, setEvidenceStateFilter] = useState<
    "ALL" | EvidenceVerificationState
  >("ALL");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const projectOpenerRef = useRef<HTMLButtonElement | null>(null);
  const modalCloseRef = useRef<HTMLButtonElement | null>(null);
  const evidenceUrlsRef = useRef(new Map<string, { file: File; url: string }>());
  const [localEvidenceUrls, setLocalEvidenceUrls] = useState<
    Record<string, string>
  >({});
  const [evidenceUploadMessage, setEvidenceUploadMessage] = useState<string | null>(
    null,
  );

  const selectedSubject = useMemo(
    () =>
      data.subjects.find((s) => s.subject === selectedSubjectName) ??
      data.subjects[0],
    [data.subjects, selectedSubjectName],
  );
  const activeCompetency = useMemo(
    () =>
      data.competencies.find(
        (competency) => competency.id === selectedCompetencyId,
      ) ?? data.competencies[0],
    [data.competencies, selectedCompetencyId],
  );
  const activeProject = useMemo(
    () => data.projects.find((project) => project.id === activeProjectId),
    [data.projects, activeProjectId],
  );

  const filteredProjects = useMemo(() => {
    if (evidenceStateFilter === "ALL") return data.projects;
    return data.projects.filter(
      (p) => p.verificationState === evidenceStateFilter,
    );
  }, [data.projects, evidenceStateFilter]);

  const verifiedProjectCount = useMemo(
    () => data.projects.filter((p) => p.verificationState === "verified").length,
    [data.projects],
  );

  const totalEvidenceCount = useMemo(
    () => data.projects.reduce((acc, p) => acc + p.evidenceItems.length, 0),
    [data.projects],
  );
  const { canAddEvidence, canVerifyEvidence } =
    resolvePortfolioActionPermissions(
      roleView,
      permissions,
      allowRolePreview,
    );

  useEffect(() => {
    const filesById = new Map<string, File>();
    for (const project of data.projects) {
      for (const evidence of project.evidenceItems) {
        if (evidence.id && evidence.file) {
          filesById.set(evidence.id, evidence.file);
        }
      }
    }

    let changed = false;
    for (const [id, entry] of evidenceUrlsRef.current) {
      if (filesById.get(id) !== entry.file) {
        URL.revokeObjectURL(entry.url);
        evidenceUrlsRef.current.delete(id);
        changed = true;
      }
    }
    for (const [id, file] of filesById) {
      if (!evidenceUrlsRef.current.has(id)) {
        evidenceUrlsRef.current.set(id, {
          file,
          url: URL.createObjectURL(file),
        });
        changed = true;
      }
    }
    if (changed) {
      setLocalEvidenceUrls(
        Object.fromEntries(
          [...evidenceUrlsRef.current].map(([id, entry]) => [id, entry.url]),
        ),
      );
    }
  }, [data.projects]);

  useEffect(
    () => () => {
      for (const { url } of evidenceUrlsRef.current.values()) {
        URL.revokeObjectURL(url);
      }
      evidenceUrlsRef.current.clear();
    },
    [],
  );

  useEffect(() => {
    if (!activeProject) return;

    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modalCloseRef.current?.focus();
    function handleDialogKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveProjectId(null);
        return;
      }

      if (event.key !== "Tab") return;
      const dialog = modalCloseRef.current?.closest('[role="dialog"]');
      const focusable = dialog?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), audio[controls], video[controls], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialog?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleDialogKeyDown);
    return () => {
      document.removeEventListener("keydown", handleDialogKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      projectOpenerRef.current?.focus();
    };
  }, [activeProject]);

  function handleEvidenceUpload(projectId: string, files: FileList | null) {
    if (
      !canAddEvidence ||
      !files?.length ||
      !data.projects.some((project) => project.id === projectId)
    ) {
      return;
    }

    const { accepted: validFiles, rejected } = validateEvidenceFiles(
      Array.from(files),
    );
    const accepted: PortfolioEvidenceItem[] = validFiles.map(({ file, type }) => ({
      id: `evidence-${crypto.randomUUID()}`,
      type,
      label: file.name,
      detail: `Uploaded ${new Date().toLocaleDateString()} · ${formatFileSize(file.size)}`,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      file,
    }));

    if (accepted.length) onAddEvidence(projectId, accepted);
    setEvidenceUploadMessage(
      [
        accepted.length
          ? `Added ${accepted.length} evidence file${accepted.length === 1 ? "" : "s"}.`
          : "",
        rejected.length ? rejected.join("; ") : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  const termScoreKey =
    selectedTerm === "term1"
      ? "term1Score"
      : selectedTerm === "term2"
        ? "term2Score"
        : "term3Score";

  const termCodeKey =
    selectedTerm === "term1"
      ? "term1Code"
      : selectedTerm === "term2"
        ? "term2Code"
        : "term3Code";

  const portfolioCompletionPct = clampPercentage(
    data.learner.portfolioCompletionPct,
  );

  return (
    <div className="portfolio-dashboard min-h-screen bg-[#f4f7fb] text-[#0b192c] font-sans">
      {/* Top Demonstration Notice & Role Switcher */}
      <div className="portfolio-utility-bar border-b border-slate-200/80 bg-[#0b192c] text-white">
        <div className="mx-auto max-w-7xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/15 px-2.5 py-0.5 font-semibold text-cyan-300 border border-cyan-400/30">
              <ShieldCheck className="size-3.5" /> Academic Operations Portfolio
            </span>
            {data.isDemoData && (
              <span className="text-slate-300">
                Demonstration Data · Illustrative sample scores &amp; non-official grade boundaries
              </span>
            )}
          </div>

          {allowRolePreview && (
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Demo portfolio view"
            >
              <span className="text-slate-400 hidden sm:inline">Demo view as:</span>
              {(
                [
                  ["learner", "Learner"],
                  ["teacher", "Teacher"],
                  ["parent", "Parent / Guardian"],
                  ["exam_officer", "Exam Officer"],
                ] as Array<[PortfolioRoleView, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRoleView(key)}
                  aria-pressed={roleView === key}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    roleView === key
                      ? "bg-[#2563eb] text-white"
                      : "bg-white/10 text-slate-200 hover:bg-white/15"
                  }`}
                >
                  {label}
                </button>
              ))}
              <span className="sr-only">
                Demo view changes do not grant account permissions.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* A. Learner Identity / Profile Passport */}
      <header className="portfolio-profile-header border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="portfolio-identity flex items-start sm:items-center gap-4">
              <div className="size-16 rounded-2xl bg-gradient-to-br from-[#0b192c] via-[#1d4ed8] to-[#0891b2] text-white flex items-center justify-center text-xl font-bold shrink-0 shadow-sm">
                {data.learner.fullName
                  .split(" ")
                  .slice(0, 2)
                  .map((n) => n[0])
                  .join("")}
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563eb]">
                    {data.schoolName}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="text-xs text-slate-500">
                    {data.schoolMotto}
                  </span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-[#0b192c]">
                  {data.learner.fullName}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5">
                    Adm: {data.learner.admissionNo}
                  </span>
                  <span>
                    {data.learner.grade} · Stream {data.learner.stream}
                  </span>
                  <span>· AY {data.learner.academicYear}</span>
                  <span className="font-sans rounded-md bg-cyan-50 text-cyan-800 border border-cyan-200 px-2 py-0.5 font-medium">
                    {data.learner.pathway}
                  </span>
                </div>
              </div>
            </div>

            {/* Portfolio Completeness & Status */}
            <div className="rounded-2xl border border-slate-200 bg-[#f8fafc] p-4 min-w-[240px] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">
                  Portfolio Completeness
                </span>
                <span className="font-mono font-bold text-[#0b192c]">
                  {portfolioCompletionPct}%
                </span>
              </div>
              <div
                className="h-2 w-full rounded-full bg-slate-200 overflow-hidden"
                role="progressbar"
                aria-label="Portfolio completeness"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={portfolioCompletionPct}
              >
                <div
                  className="h-full rounded-full bg-[#2563eb] transition-all"
                  style={{ width: `${portfolioCompletionPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Status</span>
                <span className="font-semibold text-emerald-700">
                  {data.learner.portfolioStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Academic Progression Timeline: Pre-Primary -> Primary -> Junior School -> Senior School */}
          <ol
            className="portfolio-progression grid grid-cols-2 md:grid-cols-4 gap-2.5 pt-1"
            aria-label="Academic progression"
          >
            {data.progressionTimeline.map((st) => {
              const isCurrent = st.status === "current";
              const isCompleted = st.status === "completed";
              return (
                <li
                  key={st.stage}
                  className={`rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                    isCurrent
                      ? "border-[#2563eb] bg-blue-50/60"
                      : isCompleted
                        ? "border-slate-200 bg-slate-50/80"
                        : "border-dashed border-slate-200 bg-white opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[#0b192c]">{st.stage}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isCurrent
                          ? "bg-[#2563eb] text-white"
                          : isCompleted
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {isCurrent ? "Current" : isCompleted ? "Completed" : "Upcoming"}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600">
                    {st.institutionLabel}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                    {st.years}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </header>

      {/* Main Content Layout: Persistent Section Nav + Active View */}
      <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="portfolio-sidebar lg:col-span-3 space-y-2">
          <nav aria-label="Learner portfolio sections" className="portfolio-navigation rounded-2xl border border-slate-200 bg-white p-2 flex lg:flex-col overflow-x-auto gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#0b192c] text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#0b192c]"
                  }`}
                >
                  <Icon
                    className={`size-4 shrink-0 ${
                      active ? "text-cyan-300" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:block rounded-2xl border border-slate-200 bg-white p-4 text-xs space-y-1.5">
            <div className="font-bold text-[#0b192c]">
              “A learner is more than a score.”
            </div>
            <p className="text-slate-500 leading-relaxed">
              Raw marks (0–100), achievement codes (EE1–BE2, X/Y), and verified competency evidence are shown separately so missing items never become zero.
            </p>
          </div>
        </aside>

        <section
          id="portfolio-content"
          className="portfolio-content lg:col-span-9 space-y-6"
          tabIndex={-1}
          aria-label="Portfolio dashboard content"
        >
          {/* B. ACADEMIC OVERVIEW */}
          {section === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#0b192c]">
                    Academic &amp; Competency Overview
                  </h2>
                  <p className="text-xs text-slate-500">
                    Multi-dimensional view of learning areas, demonstrated competencies, and verified evidence.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="overview-term" className="text-xs font-semibold text-slate-600">
                    Term:
                  </label>
                  <select
                    id="overview-term"
                    value={selectedTerm}
                    onChange={(e) =>
                      setSelectedTerm(e.target.value as "term1" | "term2" | "term3")
                    }
                    className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                  >
                    <option value="term1">Term 1 (2026)</option>
                    <option value="term2">Term 2 (2026)</option>
                    <option value="term3">Term 3 (Pending)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium text-slate-500">
                    Subjects Assessed
                  </div>
                  <div className="mt-1 text-xl font-bold font-mono">
                    {data.subjects.length}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    {data.learner.grade} learning areas
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium text-slate-500">
                    Competency Profile
                  </div>
                  <div className="mt-1 text-xl font-bold text-[#2563eb]">
                    {data.competencies.filter((c) => c.attainment === "Exceeding").length}/
                    {data.competencies.length}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    Exceeding evidence
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium text-slate-500">
                    Projects Completed
                  </div>
                  <div className="mt-1 text-xl font-bold font-mono">
                    {data.projects.length}
                  </div>
                  <div className="mt-0.5 text-[10px] text-emerald-700 font-medium">
                    {verifiedProjectCount} verified
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium text-slate-500">
                    Evidence Items
                  </div>
                  <div className="mt-1 text-xl font-bold font-mono">
                    {totalEvidenceCount}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    Artifacts &amp; observations
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium text-slate-500">
                    Special / INC Codes
                  </div>
                  <div className="mt-1 text-xl font-bold font-mono text-amber-700">
                    {
                      data.subjects.filter((s) => {
                        const c = s[termCodeKey];
                        return c === "X" || c === "Y" || c === "INC";
                      }).length
                    }
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    Non-zero status flags
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="text-[11px] font-medium text-slate-500">
                    Support Focus
                  </div>
                  <div className="mt-1 text-xl font-bold text-[#0b192c]">
                    {data.subjects.filter((subject) => {
                      const score = subject[termScoreKey];
                      const code = subject[termCodeKey];
                      return score === null || code === "X" || code === "Y" || code === "INC";
                    }).length}{" "}
                    Areas
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    Missing numeric marks or status-coded results
                  </div>
                </div>
              </div>

              {/* Snapshot Cards: Subject Bars & Competency Highlights */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0b192c]">
                      Subject Snapshot ({selectedTerm.toUpperCase()})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection("performance")}
                      className="text-xs font-semibold text-[#2563eb] hover:underline"
                    >
                      Full analytics →
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {data.subjects.slice(0, 5).map((sub) => {
                      const val = sub[termScoreKey];
                      const code = sub[termCodeKey];
                      return (
                        <div key={sub.subject} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium">{sub.subject}</span>
                            <span className="font-mono font-semibold">
                              {val !== null ? `${val}%` : "—"} ·{" "}
                              <span className="text-[#2563eb]">{code}</span>
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#2563eb]"
                              style={{ width: `${clampPercentage(val)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0b192c]">
                      Core Competency Highlights
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection("competencies")}
                      className="text-xs font-semibold text-[#2563eb] hover:underline"
                    >
                      Explore all {data.competencies.length} →
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {data.competencies.slice(0, 4).map((cmp) => (
                      <div
                        key={cmp.id}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#0b192c]">
                            {cmp.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {cmp.latestEvidenceTitle}
                          </div>
                        </div>
                        <span className="rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                          {cmp.attainment}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* C. ACADEMIC PERFORMANCE */}
          {section === "performance" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0b192c]">
                      Subject Performance &amp; Multi-Term Progression
                    </h2>
                    <p className="text-xs text-slate-500">
                      Select a subject to inspect Term 1–3 marks, achievement codes, participation notes, and teacher remarks.
                    </p>
                  </div>
                  <select
                    aria-label="Select Subject"
                    value={selectedSubject?.subject ?? ""}
                    onChange={(e) => setSelectedSubjectName(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                  >
                    {data.subjects.map((s) => (
                      <option key={s.subject} value={s.subject}>
                        {s.subject}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Term-by-Term Visual Bar Comparison for Selected Subject */}
                {selectedSubject && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                    {(
                      [
                        ["Term 1", selectedSubject.term1Score, selectedSubject.term1Code],
                        ["Term 2", selectedSubject.term2Score, selectedSubject.term2Code],
                        ["Term 3", selectedSubject.term3Score, selectedSubject.term3Code],
                      ] as Array<[string, number | null, string]>
                    ).map(([label, score, code]) => (
                      <div
                        key={label}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-700">{label}</span>
                          <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 font-mono font-bold text-[#2563eb]">
                            {code}
                          </span>
                        </div>
                        <div className="text-2xl font-bold font-mono text-[#0b192c]">
                          {score !== null ? `${score}%` : "No Mark"}
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full bg-[#0891b2]"
                            style={{ width: `${clampPercentage(score)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedSubject && (
                  <div className="rounded-xl border border-slate-100 bg-blue-50/40 p-3.5 text-xs space-y-1">
                    <div className="font-semibold text-[#0b192c]">
                      Participation &amp; Assessment Status:{" "}
                      <span className="font-normal text-slate-700">
                        {selectedSubject.participationNote}
                      </span>
                    </div>
                    <div className="font-semibold text-[#0b192c]">
                      Teacher Remark:{" "}
                      <span className="font-normal text-slate-700">
                        “{selectedSubject.teacherRemark}”
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* All Subjects Comparison Table */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#0b192c]">
                  All Learning Areas (Term 1 – Term 3)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                        <th className="py-2.5 pr-3">Subject</th>
                        <th className="py-2.5 px-2 font-mono">Term 1</th>
                        <th className="py-2.5 px-2 font-mono">Term 2</th>
                        <th className="py-2.5 px-2 font-mono">Term 3</th>
                        <th className="py-2.5 pl-3">Teacher Remark</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.subjects.map((sub) => (
                        <tr key={sub.subject} className="hover:bg-slate-50">
                          <td className="py-2.5 pr-3 font-semibold text-[#0b192c]">
                            <button
                              type="button"
                              onClick={() => setSelectedSubjectName(sub.subject)}
                              aria-label={`View ${sub.subject} performance`}
                              className="text-left font-semibold hover:text-blue-700 hover:underline"
                            >
                              {sub.subject}
                            </button>
                          </td>
                          <td className="py-2.5 px-2 font-mono">
                            {sub.term1Score !== null ? `${sub.term1Score}%` : "—"}{" "}
                            <span className="text-[#2563eb] font-bold">
                              ({sub.term1Code})
                            </span>
                          </td>
                          <td className="py-2.5 px-2 font-mono">
                            {sub.term2Score !== null ? `${sub.term2Score}%` : "—"}{" "}
                            <span className="text-[#2563eb] font-bold">
                              ({sub.term2Code})
                            </span>
                          </td>
                          <td className="py-2.5 px-2 font-mono text-slate-500">
                            {sub.term3Score !== null ? `${sub.term3Score}%` : "—"}{" "}
                            <span className="font-bold">({sub.term3Code})</span>
                          </td>
                          <td className="py-2.5 pl-3 text-slate-600">
                            {sub.teacherRemark}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <Suspense fallback={<PortfolioChartFallback />}>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {selectedSubject && (
                    <TermTrajectoryChart subject={selectedSubject} />
                  )}
                  <SubjectComparisonBarChart
                    subjects={data.subjects}
                    term={selectedTerm}
                    selectedSubject={selectedSubject?.subject ?? ""}
                    onSelectSubject={setSelectedSubjectName}
                  />
                </div>
                <AchievementBreakdownChart
                  subjects={data.subjects}
                  term={selectedTerm}
                />
              </Suspense>
            </div>
          )}

          {/* D. COMPETENCY DEVELOPMENT DASHBOARD */}
          {section === "competencies" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-[#0b192c]">
                  CBC Core Competencies (Evidence-Backed Attainment)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Attainment reflects verified observations, practical tasks, and rubric evidence—not numerical exam averages alone.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.competencies.map((cmp) => {
                  const pct =
                    cmp.attainment === "Exceeding"
                      ? 95
                      : cmp.attainment === "Meeting"
                        ? 78
                        : cmp.attainment === "Approaching"
                          ? 58
                          : 38;
                  return (
                    <div
                      key={cmp.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#0b192c]">
                          {cmp.name}
                        </h3>
                        <span className="rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                          {cmp.attainment}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{cmp.description}</p>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-[#2563eb]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-500 space-y-1 pt-1 border-t border-slate-100">
                        <div>
                          <strong className="text-slate-700">Evidence:</strong>{" "}
                          {cmp.latestEvidenceTitle} ({cmp.evidenceCount} records)
                        </div>
                        <div>
                          <strong className="text-slate-700">Feedback:</strong>{" "}
                          {cmp.teacherFeedback}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Suspense fallback={<PortfolioChartFallback />}>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <CompetencyRadarChart competencies={data.competencies} />
                  <CompetencyHeatmap
                    competencies={data.competencies}
                    selectedCompetencyId={activeCompetency?.id ?? ""}
                    onSelectCompetency={setSelectedCompetencyId}
                  />
                </div>
              </Suspense>

              {activeCompetency && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0b192c]">
                      Selected Competency Detail: {activeCompetency.name}
                    </h3>
                    <span className="rounded-full bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-0.5 text-[10px] font-bold">
                      {activeCompetency.attainment} · {activeCompetency.evidenceCount} Evidence Items
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{activeCompetency.description}</p>
                  <div className="pt-2 border-t border-slate-100 text-xs space-y-1">
                    <div>
                      <strong className="text-slate-700">Latest Evidence:</strong>{" "}
                      {activeCompetency.latestEvidenceTitle}
                    </div>
                    <div>
                      <strong className="text-slate-700">Teacher Feedback:</strong>{" "}
                      “{activeCompetency.teacherFeedback}”
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* E. 21ST-CENTURY SKILLS */}
          {section === "skills" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#0b192c]">
                  21st-Century Skills Demonstrated Through Work
                </h2>
                <p className="text-xs text-slate-500">
                  Each skill is linked to concrete learner outputs and verification status.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {data.centurySkills.map((sk) => {
                  const badge = VERIFICATION_BADGE[sk.verificationState];
                  return (
                    <div
                      key={sk.skill}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0b192c]">
                          {sk.skill}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {sk.demonstrationSummary}
                      </p>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[#0891b2]"
                          style={{ width: `${clampPercentage(sk.progressPercent)}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Linked artifact: <strong>{sk.linkedProjectTitle}</strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* F. PROJECTS AND LEARNING EVIDENCE */}
          {section === "projects" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#0b192c]">
                    Projects &amp; Learning Evidence Gallery
                  </h2>
                  <p className="text-xs text-slate-500">
                    Add image, audio, video, or document evidence (up to 10 files and 100 MB total; 50 MB per file). New uploads require teacher/verifier review.
                  </p>
                </div>
                <select
                  aria-label="Filter Evidence State"
                  value={evidenceStateFilter}
                  onChange={(e) =>
                    setEvidenceStateFilter(
                      e.target.value as "ALL" | EvidenceVerificationState,
                    )
                  }
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
                >
                  <option value="ALL">All Verification States</option>
                  <option value="verified">Verified</option>
                  <option value="under_review">Under Review</option>
                  <option value="submitted">Submitted</option>
                  <option value="draft">Draft</option>
                  <option value="returned">Returned for Improvement</option>
                </select>
              </div>

              {evidenceUploadMessage && (
                <p className="text-xs text-slate-600" role="status" aria-live="polite">
                  {evidenceUploadMessage}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProjects.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                    {data.projects.length === 0
                      ? "No projects have been added to this portfolio yet."
                      : "No projects match this verification filter."}
                  </p>
                )}
                {filteredProjects.map((prj) => {
                  const badge = VERIFICATION_BADGE[prj.verificationState];
                  return (
                    <div
                      key={prj.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#2563eb]">
                            {prj.subject} · {prj.dateCompleted}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#0b192c]">
                          {prj.title}
                        </h3>
                        <p className="text-xs text-slate-600">{prj.summary}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {prj.skillsDemonstrated.map((s) => (
                            <span
                              key={s}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[11px] text-slate-500">
                          Verifier: <strong>{prj.verifierName}</strong>
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {canAddEvidence && (
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-800 hover:bg-blue-100">
                              <Upload className="size-3.5" /> Add Evidence
                              <input
                                type="file"
                                multiple
                                accept={ACCEPTED_EVIDENCE_FILES}
                                aria-label={`Add evidence to ${prj.title}`}
                                className="sr-only"
                                onChange={(event) => {
                                  handleEvidenceUpload(prj.id, event.currentTarget.files);
                                  event.currentTarget.value = "";
                                }}
                              />
                            </label>
                          )}
                          <button
                            type="button"
                            onClick={(event) => {
                              projectOpenerRef.current = event.currentTarget;
                              setActiveProjectId(prj.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#0b192c] text-white px-3 py-1.5 text-[11px] font-semibold hover:bg-[#162c4a]"
                          >
                            <Eye className="size-3.5" /> Inspect Evidence
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* G. TEACHER FEEDBACK AND REMARKS */}
          {section === "feedback" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <h2 className="text-base font-bold text-[#0b192c]">
                Teacher Feedback &amp; Guidance Timeline
              </h2>
              <div className="divide-y divide-slate-100">
                {data.feedback.map((fb) => (
                  <div key={fb.id} className="py-4 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-[#0b192c]">
                        {fb.teacherName}{" "}
                        <span className="ml-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {fb.scopeType}: {fb.subjectOrArea}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {fb.date}
                      </span>
                    </div>
                    <p className="text-slate-700">{fb.comment}</p>
                    <p className="text-[11px] text-[#2563eb] font-medium">
                      Next step: {fb.nextSteps}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* H. LEARNER GROWTH AND PROGRESSION */}
          {section === "timeline" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <h2 className="text-base font-bold text-[#0b192c]">
                Longitudinal Growth &amp; Progression Timeline
              </h2>
              <div className="space-y-3">
                {data.growthTimeline.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0b192c]">{ev.title}</span>
                      <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 font-mono text-[10px] text-slate-600">
                        {ev.date} · {ev.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{ev.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* I. CAREER EXPLORATION AND FUTURE READINESS */}
          {section === "careers" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-[#0b192c]">
                  Exploratory Career Pathways
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Exploratory connections based on observed strengths, subjects, and project work—not fixed predictions.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.careerClusters.map((cc) => (
                  <div
                    key={cc.cluster}
                    className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb]">
                      <BookOpen className="size-4" /> Exploratory Track
                    </div>
                    <h3 className="text-sm font-bold text-[#0b192c]">
                      {cc.cluster}
                    </h3>
                    <p className="text-xs text-slate-600">{cc.rationale}</p>
                    <div className="text-[11px] space-y-1 pt-2 border-t border-slate-100 text-slate-600">
                      <div>
                        <strong>Subjects:</strong> {cc.connectedSubjects.join(", ")}
                      </div>
                      <div>
                        <strong>Competencies:</strong>{" "}
                        {cc.connectedCompetencies.join(", ")}
                      </div>
                      <div>
                        <strong>Projects:</strong> {cc.connectedProjects.join(", ")}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* J. ACHIEVEMENTS AND RECOGNITION */}
          {section === "achievements" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.achievements
                .filter((a) => a.verified)
                .map((ach) => (
                  <div
                    key={ach.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                        <FileCheck2 className="size-4" /> Verified {ach.category}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {ach.dateAwarded}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0b192c]">
                      {ach.title}
                    </h3>
                    <p className="text-xs text-slate-600">{ach.summary}</p>
                    <div className="text-[11px] text-slate-500 pt-1">
                      Issued by: <strong>{ach.issuedBy}</strong>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>

      {/* Project & Evidence Inspection Modal */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="evidence-dialog-title"
          aria-describedby="evidence-project-summary"
        >
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold text-[#2563eb]">
                  {activeProject.subject} · Completed {activeProject.dateCompleted}
                </div>
                <h3 id="evidence-dialog-title" className="text-base font-bold text-[#0b192c]">
                  {activeProject.title}
                </h3>
              </div>
              <button
                ref={modalCloseRef}
                type="button"
                onClick={() => setActiveProjectId(null)}
                aria-label="Close evidence details"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="size-4" />
              </button>
            </div>

            <p id="evidence-project-summary" className="text-xs text-slate-600">
              {activeProject.summary}
            </p>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#0b192c]">
                Attached Evidence Items
              </div>
              {activeProject.evidenceItems.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500">
                  No evidence has been attached to this project yet.
                </p>
              )}
              {activeProject.evidenceItems.map((ev, idx) => {
                const fileUrl =
                  (ev.id ? localEvidenceUrls[ev.id] : undefined) ?? ev.fileUrl;
                const safeFileUrl =
                  fileUrl && isSafeEvidenceUrl(fileUrl) ? fileUrl : null;
                return (
                  <div
                    key={ev.id ?? `${activeProject.id}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                  >
                  <div className="font-bold text-[#0b192c]">
                    [{ev.type}] {ev.label}
                  </div>
                  <div className="text-slate-600 mt-0.5">{ev.detail}</div>
                  {safeFileUrl && ev.type === "Image" && (
                    <img
                      src={safeFileUrl}
                      alt={ev.label}
                      className="mt-2 max-h-64 max-w-full rounded-lg object-contain"
                    />
                  )}
                  {safeFileUrl && ev.type === "Audio" && (
                    <audio
                      controls
                      preload="metadata"
                      src={safeFileUrl}
                      aria-label={`Play ${ev.label}`}
                      className="mt-2 w-full"
                    >
                      Your browser does not support audio playback.
                    </audio>
                  )}
                  {safeFileUrl && ev.type === "Video" && (
                    <video
                      controls
                      preload="metadata"
                      src={safeFileUrl}
                      aria-label={`Play ${ev.label}`}
                      className="mt-2 max-h-80 w-full rounded-lg bg-slate-950"
                    >
                      Your browser does not support video playback.
                    </video>
                  )}
                  {safeFileUrl && ev.type === "Document" && (
                    <a
                      href={safeFileUrl}
                      download={ev.fileName ?? ev.label}
                      className="mt-2 inline-flex font-semibold text-blue-700 hover:underline"
                    >
                      Download {ev.fileName ?? ev.label}
                    </a>
                  )}
                  {!safeFileUrl && ev.fileUrl && (
                    <p className="mt-2 text-[11px] font-medium text-rose-700" role="status">
                      This evidence preview is unavailable because its link is not trusted.
                    </p>
                  )}
                  </div>
                );
              })}
            </div>

            {canVerifyEvidence && onUpdateProjectState && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-600">
                  Teacher Verification Action:
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProjectState(activeProject.id, "returned");
                      setActiveProjectId(null);
                    }}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700"
                  >
                    Return for Improvement
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProjectState(activeProject.id, "verified");
                      setActiveProjectId(null);
                    }}
                    className="rounded-xl bg-emerald-600 px-3 py-1.5 font-semibold text-white"
                  >
                    Verify Evidence
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}