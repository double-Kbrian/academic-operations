# School data access and offline architecture

## Current state and boundaries

The application is a React, TypeScript, and Vite client with local demo data. It has no application API, database schema, authentication provider, or trusted authorization service. Assessment and portfolio snapshots are held in React state; timetable planner data and several preferences use browser storage. The service worker caches the application shell and same-origin GET responses.

The role selector in `src/App.tsx`, tab visibility in `src/modules/navigation.ts`, and record filtering in `src/modules/assessment/access-control.ts` are demo presentation behavior only. The session values and records are supplied by the browser. They do not prove identity, protect data, or replace server-side authorization. `ExaminerAnalyticsSuite` now receives a reporting projection rather than the complete store; the projection omits unrelated assignment/competency data, guardian contacts, and unused learner fields. Its stakeholder selector is also a presentation lens, not an access boundary.

The assessment and portfolio demo models contain learner names, admission numbers, marks, guardian contact fields, teacher observations, and evidence metadata. `ExaminerAnalyticsSuite` can create identifiable CSV exports. Export presentation now varies by audience, suppresses aggregate groups smaller than five, and neutralizes spreadsheet formula-like text; these are data-minimization safeguards in the demo, not authorization. Any data delivered to this client remains inspectable by the user.

## Target application structure

Keep the existing module views and offline demo. Add a narrow boundary between UI and data implementations:

```text
src/
  data/
    contracts/       # AssessmentRepository, PortfolioRepository, timetable ports
    repositories/    # Demo repositories now; database adapter only in a later phase
    services/        # Assessment workflows, reporting, portfolio workflows
  modules/
    assessment/      # Domain types, calculations, React views
    portfolio/       # Portfolio types, evidence UX, React views
    timetable/       # Timetable domain and current local storage
  lib/               # Browser/offline utilities
  App.tsx             # Composition root: selects demo data implementations
docs/
  architecture/
    school-data-access-and-offline.md
```

Do not add an auth provider, login screen, Supabase SDK, or database dependency until a protected backend is introduced. Later, identity/session integration belongs at the application composition boundary; authorization decisions must be enforced by server/database policies, not by navigation or component props.

## Proposed relational model

Use UUID primary keys and include `school_id` on school-owned records. Use composite foreign keys such as `(school_id, learner_id)` to prevent accidental cross-school references, and index common policy and query columns.

| Entity | Core relationships and purpose |
| --- | --- |
| `schools` | Tenant root, school settings and lifecycle. |
| `profiles` | User-facing profile linked one-to-one to the future Auth user ID; do not duplicate password credentials. |
| `school_memberships` | User-to-school membership, status, and school-scoped role; a user may belong to multiple schools. |
| `classes`, `subjects`, `academic_periods` | School-scoped instructional organization and year/term boundaries. |
| `teacher_assignments` | Membership/user assigned to class, subject, and period; use for staff relationship checks. |
| `learners` | School-scoped learner record and optional linked learner account. Keep guardian contact data in linked guardian/profile records where possible. |
| `guardian_relationships` | Guardian user linked to learner, relationship type, status, and explicit permitted relationship scope. |
| `assessments`, `assessment_activities`, `marks` | School, class, subject, teacher assignment, period, activity, and learner relationships; preserve status and review metadata. |
| `competency_evidence`, `portfolio_projects`, `portfolio_evidence` | Learner-linked academic evidence and verification lifecycle; evidence metadata references private object storage. |
| `audit_events` | Append-only record of consequential actions such as mark changes, approvals, exports, and evidence verification. |

Roles should be school-scoped memberships, not a global client enum. Some permissions require both a role and a relationship: teachers need an active assignment; guardians need an active link to the specific learner; learners see their own records; school administrators are scoped to their school. Exam officers may review assigned school records but should not approve their own submissions. Board/community reports should be aggregate-only with small-group suppression. These rules must be verified in database policies and trusted server workflows.

## Sensitive-data and export rules

Treat names, admission numbers, guardian contact details, marks, observations, portfolio evidence, and identifiable analytics as sensitive. Backend policies must scope every read/write to the active school membership and the relevant teacher assignment, learner ownership, or guardian relationship. Prevent role escalation, cross-school joins, and unauthorized mark approval in the data layer.

CSV generation must use server-authorized rows/columns in a production deployment, with export actions audited. Board/community outputs should contain aggregates only and suppress small groups; never let a presentation selector decide authorization. The current demo CSV safeguards only reduce accidental disclosure and spreadsheet formula execution.

Evidence objects should live in private Storage buckets. Store metadata and school/learner relationships in Postgres; authorize uploads/downloads through policies or short-lived signed URLs. Do not expose service-role credentials in browser code.

## Offline and synchronization policy

Keep app-shell/static asset caching for the existing offline experience. Do not cache authenticated API responses in the service worker or add authenticated API caching without an explicit reviewed policy. The present browser storage is demo timetable/configuration state, not an account-isolated production data store.

Before offline authenticated records are introduced:

1. Partition local records and queued operations by both authenticated user ID and school ID; never reuse one account's cache for another.
2. Clear account-scoped cached data and pending credentials on logout/account switch. Do not treat clearing browser storage as a substitute for server authorization.
3. Use durable operation IDs, base record versions, idempotent retries, and server-side authorization on every sync.
4. Resolve concurrent marks, approvals, and verification changes with explicit conflict review and an audit trail. Do not silently use last-write-wins for consequential academic records. Last-write-wins may be suitable only for low-risk preferences.
5. Keep sensitive data out of generic caches and avoid storing long-lived access tokens in local storage.

## Incremental implementation status

The initial refactor introduces repository ports for demo assessment/portfolio loading and browser-backed timetable persistence, moves assessment and portfolio state transitions into testable services, and separates report CSV generation from the UI. The UI continues to receive the same domain snapshots, and no authentication or remote persistence is implied. Service-worker behavior remains unchanged in this phase. A future backend phase must separately add schema migrations, Auth/session handling, Row Level Security tests, private Storage policies, and sync behavior.
