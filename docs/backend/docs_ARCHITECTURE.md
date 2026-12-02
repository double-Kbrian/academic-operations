# Project Architecture and Backend Design

| Field | Value |
|---|---|
| Status | Proposed MVP architecture |
| Version | 0.1 |
| Backend | NestJS + TypeScript |
| Database | PostgreSQL + Drizzle ORM |
| Validation | Zod |
| File storage | Private object storage; provider TBD |

## 1. Current system and target

### Current repository

The repository is a React 19/Vite frontend with TypeScript modules for timetabling, workload, assessments, portfolios, onboarding, and imports. It has local/demo repositories and browser persistence. The architecture note states that it has no production application API, database schema, authentication provider, or trusted authorization service.

### Target MVP

Build a **modular monolith**: one NestJS application and one PostgreSQL database with explicit domain modules. Keep the system easy to deploy and operate within the six-week MVP window. Avoid splitting modules into microservices until a demonstrated scaling or ownership need justifies it.

### Proposed stack

- NestJS for HTTP application, dependency injection, guards, and module boundaries.
- TypeScript for domain/application code.
- PostgreSQL for transactional relational data and school-scoped constraints.
- Drizzle ORM for schema definitions, queries, and migrations.
- Zod for request, query, configuration, and import validation.
- OpenAPI/Swagger for API documentation.
- Private object storage for portfolio evidence.
- A queue/worker may be introduced for long-running imports, reports, notifications, or timetable generation if synchronous processing is too slow.
- Testing: Jest or Vitest for unit/integration tests; select one standard for the backend and use it consistently.

## 2. Architectural principles

1. **Tenant isolation is foundational.** School-owned records carry `school_id`; each operation is scoped using authenticated membership context.
2. **The backend owns authorization.** UI role visibility is never security enforcement.
3. **Learner and guardian access is read-only in the MVP.** Enforce this in API authorization, not only in the frontend.
4. **Timetable generation is synchronous in the MVP.** The school initiates generation after preparing allocations; the API returns the completed result. Apply a strict timeout and computation bound.
5. **Do not partially publish a generated schedule.** Persist a completed run as a draft/result, then require an explicit authorized publication action.
6. **Domain logic is explicit.** Timetable, workload, grading, and workflow rules belong in domain/application services, not controllers.
7. **Use a modular monolith.** Modules can have clear ownership without internal network calls.
8. **Keep demo assumptions configurable.** Prototype defaults are not official policy.
9. **Protect academic records.** Audit consequential operations and preserve grading/workflow history.
10. **Build only required offline behavior.** App-shell caching may remain; authenticated record synchronization is a separate project.

## 3. Backend module boundaries

| Module | Responsibility |
|---|---|
| `auth` | Login/session/token operations, password reset, authentication guards |
| `users` | User profiles, account lifecycle, memberships, roles, permissions |
| `schools` | Tenant profile, school settings, school lifecycle |
| `academic-calendar` | Academic years, terms, assessment periods, active period |
| `academic-structure` | Departments, subjects, classes, streams, rooms, facilities |
| `staff` | Staff identity and school-specific staff profile |
| `learners` | Learner records and school-scoped identifiers |
| `guardians` | Guardian profiles and authorized learner relationships, if in scope |
| `assignments` | Teacher-to-class/subject/period assignments |
| `timetable` | Bell schedules, allocations, generation, placements, conflict reporting, publication |
| `workload` | Capacity rules, workload metrics, rebalance simulations |
| `imports` | XLSX/CSV upload parsing, validation, preview, commit |
| `assessment` | Assessments, activities, marks, submission/review workflow |
| `grading` | Versioned grading scales, bands, special codes, result calculations |
| `competency` | Curriculum hierarchy and learner competency evidence |
| `portfolio` | Projects, feedback, milestones, achievements, verification |
| `storage` | Object-storage adapter, private uploads, signed URLs |
| `reports` | Authorized reports, exports, analytics read models |
| `notifications` | Notification records and delivery adapters |
| `audit` | Append-only audit events and audit query access |
| `database` | Drizzle connection, schema registration, migrations |
| `common` | Cross-cutting errors, request context, pagination, logging, decorators |

“Database Module” is infrastructure, not a business domain. “Role Module” should generally be implemented as membership/role/permission capabilities within users/auth rather than a standalone deployment or a catch-all business module. Admin functionality should distinguish platform administration from school administration.

## 4. Suggested backend folder structure

```text
backend/
  src/
    main.ts
    app.module.ts

    config/
      env.schema.ts
      configuration.ts

    common/
      auth/
        current-user.decorator.ts
        permissions.guard.ts
        school-context.ts
      errors/
      filters/
      interceptors/
      logging/
      pagination/
      validation/
      types/

    database/
      database.module.ts
      database.provider.ts
      schema/
        index.ts
        schools.schema.ts
        identity.schema.ts
        academic.schema.ts
        timetable.schema.ts
        assessment.schema.ts
        portfolio.schema.ts
        audit.schema.ts
      migrations/

    modules/
      auth/
        auth.module.ts
        auth.controller.ts
        auth.service.ts
        schemas/
        strategies/
      users/
        users.module.ts
        users.controller.ts
        users.service.ts
        repositories/
        schemas/
      schools/
      academic-calendar/
      academic-structure/
      staff/
      learners/
      guardians/
      assignments/
      timetable/
        timetable.module.ts
        timetable.controller.ts
        timetable.service.ts
        generation/
        domain/
        repositories/
        schemas/
      workload/
      imports/
      assessment/
        assessments/
        activities/
        marks/
        submissions/
      grading/
      competency/
      portfolio/
      storage/
      reports/
      notifications/
      audit/

    jobs/
      jobs.module.ts
      processors/

  test/
    unit/
    integration/
    e2e/

  drizzle.config.ts
  package.json
  tsconfig.json
  .env.example
```

Keep each module’s controllers thin. Typical module layers:

```text
module/
  module.ts
  controller.ts       # HTTP transport and status codes
  service.ts          # application use cases
  domain/             # domain rules/value types
  repository.ts       # persistence interface where useful
  drizzle.repository.ts
  schemas/            # Zod request/query schemas
  dto/                # inferred/API response types if needed
  tests/
```

Avoid creating an abstraction layer for every simple query. Use repository interfaces where they clarify boundaries, allow meaningful testing, or isolate persistence—not by habit.

## 5. Conceptual database model

Use UUID primary keys for application entities. Every school-owned entity should contain `school_id`. Database names below are conceptual; finalize exact names and deletion rules during schema implementation.

### 5.1 Tenant and identity

| Table | Important fields and relationships |
|---|---|
| `schools` | `id`, `name`, `status`, `timezone`, `settings_json`, timestamps |
| `users` | Global login identity, email/phone, credential/identity-provider reference, status |
| `user_profiles` | User-facing names and profile fields; avoid duplicating authentication secrets |
| `school_memberships` | `school_id`, `user_id`, status, school-scoped role or role assignment, activated/deactivated timestamps |
| `roles` / `permissions` / `role_permissions` | Optional normalized permission catalog; use if role flexibility is needed |
| `sessions` or `refresh_tokens` | Hashed/revocable session credential metadata if local sessions are used |

### 5.2 Academic structure

| Table | Important fields and relationships |
|---|---|
| `academic_years` | School, label, start/end, status |
| `terms` | School, academic year, label, dates, active status |
| `departments` | School, name/code, optional head membership |
| `subjects` | School, code/name, pathway/curriculum metadata |
| `classes` | School, grade/year level, label |
| `streams` | School and class relationship, stream name |
| `rooms` | School, room name/type/capacity |
| `facilities` | School, facility category and scheduling constraints |
| `bell_schedules` | School, name, academic-period applicability, status |
| `bell_slots` | Bell schedule, ordered slot, start/end, lesson/break kind |

### 5.3 Staff, learners, and assignments

| Table | Important fields and relationships |
|---|---|
| `staff_profiles` | School membership/user, optional TSC number, department, administrative role |
| `learners` | School, admission number, name, gender if required, grade/class/stream, status |
| `guardian_relationships` | School, guardian user/profile, learner, relationship, status, scope |
| `teacher_assignments` | School, academic period, staff, subject, class/stream, status |
| `teacher_availability` | School, teacher, weekday, slot or whole-day restriction, reason |
| `role_capacity_rules` | School, role, target lessons, max lessons, effective period |
| `teacher_capacity_overrides` | School, teacher, target/max overrides, effective period |

### 5.4 Timetable and workload

| Table | Important fields and relationships |
|---|---|
| `teaching_allocations` | School, academic period, teacher assignment, subject, class/stream, lessons/week, double count, room, preferences |
| `subject_scheduling_constraints` | School, subject, facility, max/day, double rules, preferred window, exclusive lock |
| `timetable_rules` | School, schedule/academic-period scope, JSON or normalized rule values, version |
| `timetable_runs` | School, academic period, status, input/rule version, actor, start/end, generation summary |
| `timetable_placements` | School, run, allocation, day, bell slot, placement metadata |
| `timetable_unplaced_lessons` | Run, allocation, missing lesson count and reason |
| `timetable_publications` | School, run/version, publisher, timestamp, superseded state |
| `workload_rebalance_events` | School, actor, source/destination staff, affected allocation references, before/after summary |

Prefer normalized data for queryable relationships and constraints. A JSON snapshot on a generation run can preserve input parameters for reproducibility, but should not replace relational source-of-truth data.

### 5.5 Assessments, results, and competency

| Table | Important fields and relationships |
|---|---|
| `assessment_periods` | School, academic year/term, date range, active status |
| `assessments` | School, period, class/stream, subject, teacher assignment, title/due date, submission state |
| `assessment_activities` | Assessment, approach, max score, weight, criteria |
| `grading_scale_versions` | School or approved global scope, version/name, effective period, publication metadata |
| `grading_bands` | Grading scale, code, score range, reporting order |
| `special_codes` | Grading scale, code, meaning, reporting behavior |
| `marks` | School, assessment/activity, learner, raw score, status, actor/timestamps, version |
| `assessment_reviews` | Assessment/submission, reviewer, decision, reason, timestamp |
| `curriculum_nodes` | School/curriculum, subject, strand/sub-strand/SLO hierarchy |
| `competency_evidence` | School, learner, SLO, assessment/activity, attainment, observation, actor/time |

Consider a unique constraint on `(school_id, activity_id, learner_id)` for a single current mark row, with a separate immutable mark history/audit record.

### 5.6 Portfolio, storage, notifications, audit

| Table | Important fields and relationships |
|---|---|
| `portfolio_projects` | School, learner, title, subject, completion date, summary, verification state |
| `portfolio_evidence` | School, learner/project, object key, file metadata, uploader, state, verifier metadata |
| `portfolio_feedback` | School, learner, teacher, scope, comment, next steps, timestamp |
| `portfolio_milestones` | School, learner, category, title/detail, date |
| `notifications` | School, recipient, type, delivery state, reference, timestamps |
| `audit_events` | School, actor, action, entity type/id, timestamp, request ID, limited before/after metadata |

Object contents should live in private object storage. PostgreSQL stores metadata and authorization relationships; do not expose permanent public object URLs.

## 6. Tenant integrity and indexing

- Add `school_id` to every school-owned table.
- Add a unique constraint on `(school_id, id)` where required to support composite tenant-aware foreign keys.
- Where practical, use composite foreign keys such as `(school_id, learner_id)` to prevent cross-school references.
- Query through the authenticated school context; do not trust request body `schoolId` without membership verification.
- Index common access paths, including:
  - `(school_id, academic_year_id, term_id)`;
  - `(school_id, class_id, stream_id)`;
  - `(school_id, teacher_id, academic_period_id)`;
  - `(school_id, learner_id, assessment_id)`;
  - `(school_id, submission_status, due_date)`.
- Use partial or status indexes only after inspecting query patterns.
- Decide soft-delete/archive behavior per entity. Do not cascade-delete audit history or academic results.

## 7. API conventions

Use REST/JSON with a versioned prefix, for example `/api/v1`.

Example resource areas:

```text
POST   /api/v1/auth/login
GET    /api/v1/me
GET    /api/v1/schools/:schoolId/members
POST   /api/v1/schools/:schoolId/teacher-assignments
POST   /api/v1/schools/:schoolId/roster-imports
POST   /api/v1/schools/:schoolId/timetable-runs
GET    /api/v1/schools/:schoolId/timetable-runs/:runId
POST   /api/v1/schools/:schoolId/timetable-publications
GET    /api/v1/schools/:schoolId/workload
POST   /api/v1/schools/:schoolId/assessments
PUT    /api/v1/schools/:schoolId/assessments/:id/marks
POST   /api/v1/schools/:schoolId/assessments/:id/submit
POST   /api/v1/schools/:schoolId/assessments/:id/review
POST   /api/v1/schools/:schoolId/portfolio/evidence/upload-url
POST   /api/v1/schools/:schoolId/portfolio/evidence
GET    /api/v1/schools/:schoolId/reports/results
```

Conventions:

- Derive user identity and membership from authentication, not arbitrary request fields.
- Validate path/query/body data with Zod at the boundary.
- Return stable error codes and safe messages; never expose SQL, stack traces, or sensitive records.
- Use pagination for list endpoints.
- Use idempotency keys on retriable submissions/operations where duplicate execution is harmful.
- Use optimistic concurrency/version fields for high-impact records such as marks and review states.
- Document endpoints, authorization scopes, and error responses with OpenAPI.
- Audit authorized exports and consequential state transitions.

## 8. Authentication and authorization approach

- Use an established identity provider if available; otherwise implement only the agreed local-auth scope.
- Resolve active school membership on each request or from a short-lived, validated claims context.
- Use NestJS guards/policies for broad role/permission checks and service-level relationship checks for teacher assignments, learner ownership, guardian relationships, and self-approval rules.
- Learners may read only their own permitted records. Parents/guardians may read only records for learners connected through an active, authorized relationship.
- Deny learner and parent/guardian write operations in the MVP at the backend boundary.
- Define which records are visible to learners and guardians, and whether publication/approval is required before access.
- Ensure authorization tests exercise direct object-ID access, not only navigation/UI paths.
- Optional PostgreSQL row-level security can provide defense in depth, but must be configured and tested carefully; it does not replace correct service authorization.

## 9. Validation and domain logic

- Zod schemas validate request DTOs, query parameters, environment configuration, and import rows.
- Keep the canonical Zod schemas close to the module that owns the input contract.
- Convert validated input to domain commands before persistence.
- Use PostgreSQL constraints for durable invariants; do not rely on Zod alone.
- Port or adapt the frontend’s tested domain behavior for scheduling and assessment only after its assumptions are reviewed.
- Explicitly test score normalization, weighting, rounding, special codes, timetable resource clashes, double lessons, and workload caps.

## 10. Background work and object storage

Use a job queue if timetable generation, large imports, exports, notification delivery, or analytics exceed synchronous API limits.

Jobs should have:

- durable status and error summaries;
- bounded retries and timeouts;
- idempotent processors;
- correlation IDs;
- school and actor context;
- no sensitive data in logs.

Evidence upload flow:

1. API checks school, learner/project relationship, type, and size.
2. API issues a short-lived upload authorization for a private object key.
3. Client uploads directly to object storage or through a controlled upload endpoint.
4. API records metadata and validates completion.
5. Authorized download requests receive a short-lived signed URL.
6. Deletion/retention actions update metadata and remove/expire the object according to approved policy.

## 10.1 Synchronous timetable generation
For the MVP, expose a synchronous operation that accepts or references the school’s current allocation and schedule configuration and returns the completed generation result.

The operation should:

1. Verify the caller’s school membership and timetable-generation permission.
2. Validate that allocations, bell slots, rules, and constraints belong to the same school and applicable academic period.
3. Run generation with a configurable time/attempt limit.
4. Persist the completed run, placements, unplaced lessons, and relevant input/rule version.
5. Return the run result and summary to the caller.
6. Keep the result unpublished until an authorized user explicitly publishes it.

If generation times out or fails, return a documented error and do not leave a partially published timetable. Benchmark the frontend scheduler against representative school data early. If it cannot meet the agreed synchronous response target, revisit the product decision before changing the MVP behavior to background processing.

## 11. Environments and operational baseline

- Separate local, test, staging, and production configuration.
- Validate required environment variables on startup.
- Use migration-based schema changes; do not mutate production schema manually.
- Provide readiness and liveness checks.
- Use structured logs, request IDs, error monitoring, and database/queue metrics.
- Encrypt backups and test restores.
- Keep demo data distinct from production school data.
- Use synthetic learner data for showcases unless pilot data handling has been approved.

## 12. Key architectural risks

| Risk | Mitigation |
|---|---|
| Prototype values mistaken for official policy | Require stakeholder approval and store policies as versioned configuration. |
| Cross-school data leak | Tenant-aware foreign keys, school context, authorization tests, optional database policies. |
| Six-week scope overload | Prioritize staff timetable and assessment workflows; defer full guardian portal and advanced analytics. |
| Scheduling algorithm not complete/fast enough | Benchmark representative data early; impose timeouts; keep generation result explainable. |
| Sensitive evidence exposed | Private buckets, short-lived URLs, audit, upload validation, retention rules. |
| Offline behavior expands unexpectedly | Limit MVP to app-shell caching; defer academic-record sync. |
| Analytics slows transactional database | Start with indexed queries/read models; add asynchronous reports only when measured need exists. |

## 13. Architecture decision log

| Decision | Proposed direction | Open question |
|---|---|---|
| Service architecture | Modular monolith | Revisit only with clear scale/team need |
| ORM | Drizzle | Confirm final library and migration workflow |
| Validation | Zod | Decide DTO/OpenAPI generation approach |
| Tenant model | Shared PostgreSQL schema with `school_id` | Confirm tenant count/isolation requirements |
| File storage | Private object storage | Select provider and retention policy |
| Timetable processing | Synchronous initially if benchmark passes; queue otherwise | Benchmark by end of week 2 |
| Learner/guardian portal | Defer unless pilot requires it | Product decision required |
| Offline academic records | Excluded from MVP | Separate design and security review |