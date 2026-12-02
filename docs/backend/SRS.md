# Software Requirements Specification
## Academic Operations for Kenyan Schools

| Field | Value |
|---|---|
| Status | Draft for stakeholder review |
| Version | 0.1 |
| Product | Academic Operations |
| Source baseline | `WegenerSteven/academic-operations` frontend prototype |
| Intended backend | NestJS, TypeScript, PostgreSQL, Drizzle ORM, Zod, object storage |
| MVP timeline | Six weeks |

> This specification translates the current repository and the proposed backend scope into testable requirements. It is not evidence that the current prototype already provides production functionality. Requirements involving Kenyan education policy, data protection, grading rules, and TSC workload limits require stakeholder approval.

## 1. Purpose

Academic Operations is intended to help school staff manage teacher assignments, timetables, workload, assessments, results, and learner portfolios. It is designed for Kenyan school workflows, with CBE/TSC-oriented presets represented in the current frontend.

The backend MVP will replace demo/local-only data operations with authenticated, school-scoped APIs and persistent PostgreSQL storage. The initial delivery should be suitable for a controlled school pilot or a showcase using synthetic data, depending on completion of security and operational readiness checks.

## 2. Scope

### 2.1 In scope

- School and academic-period configuration.
- User identity, school membership, roles, and authorization.
- School structure: departments, classes, streams, subjects, staff, and learners.
- Teacher-to-class/subject assignments and roster import.
- Bell schedules, timetable constraints, teacher availability, timetable generation, conflict reporting, and publication.
- Teacher workload metrics and capacity rules.
- Assessment definitions, activities, marks, submission/review workflow, grading scales, and results.
- Competency evidence and learner portfolio evidence metadata.
- Auditing of consequential changes.
- Notifications for key workflow changes.
- Private object storage integration for learner evidence, if included in the MVP.
- API documentation, automated tests, migrations, deployment configuration, and operational health checks.

### 2.2 Explicitly out of scope for the initial MVP unless approved

- A full learner or guardian self-service portal.
- Offline synchronization of marks, approvals, or portfolio records.
- SMS/WhatsApp integration beyond an agreed notification provider.
- Advanced analytics or predictive/AI features.
- National education-system integrations.
- Production use of unverified grading bands, CBE data, or TSC workload policy.
- Replacement of the frontend timetable-generation algorithm without an agreed parity plan.

### 2.3 Users

| User | Expected responsibility |
|---|---|
| Platform administrator | Creates or manages school tenants and platform-wide configuration. |
| School administrator | Manages school users and settings, with school-scoped access. |
| Academic officer / DOS | Coordinates academic configuration, results workflows, and reporting. |
| Timetabler | Maintains allocations and rules; generates and publishes timetables. |
| Teacher | Views assigned work, enters marks, submits assessments, and records evidence. |
| Learner | Potential future user; views their own results and portfolio. |
| Parent/guardian | Potential future user; sees information for explicitly linked learners only. |

The repository’s demo role selector is presentation behavior, not authentication or authorization. Learner and guardian experiences exist in portfolio concepts, but their production account/access requirements are not fully established.

## 3. Product context and repository evidence

The frontend is a React 19/Vite TypeScript application. It contains:

- `src/modules/timetable/`: allocations, bell slots, rules, scheduling, conflict resolution, printable views, and non-formal scheduling.
- `src/modules/role-capacity/`: workload calculations, caps, and teacher rebalancing.
- `src/modules/assessment/`: marks, assessments, grading, submission flows, and analytics.
- `src/modules/portfolio/`: projects, evidence metadata, verification, and learner portfolio views.
- `src/modules/school-onboarding/`: school and institution presets.
- `src/modules/roster-import/`: XLSX/CSV roster parsing and templates.
- `src/data/`: demo repositories and testable workflow services.
- `docs/architecture/school-data-access-and-offline.md`: explicitly documents that there is no production API, database, authentication provider, or trusted authorization service yet.

The default README remains a React/Vite template and is not a product requirements source.

## 4. Confirmed Assumptions and Decisions

1. The backend will be a NestJS modular monolith using TypeScript, PostgreSQL, Drizzle ORM, and Zod.
2. Every school-owned record will be scoped to its school. Users will access school data through explicit memberships and permissions.
3. The MVP will include authenticated, limited, read-only access for learners and parents/guardians. Learners may read only their own permitted records; parents/guardians may read only records for learners connected through an active, authorized relationship.
4. Learner and parent/guardian write access is out of scope for the MVP.
5. The school initiates timetable generation after setting up allocations. Generation is synchronous: the request returns the generated timetable result, including conflicts and unplaced lessons.
6. Kenyan curriculum, grading, workload, bell schedule, and school-policy values are configurable. Preset values in the prototype are not treated as authoritative policy until confirmed by the school.
7. Offline synchronization of authenticated academic records is out of scope for the MVP. App-shell caching may remain.
8. The MVP prioritizes staff workflows and limited read-only learner/parent access. Advanced analytics, broader integrations, and write-capable learner/guardian features remain deferred unless separately approved.

## 5. Functional requirements

### 5.1 Identity, schools, and access control

- **FR-AUTH-01:** The system shall authenticate users before allowing access to protected school data.
- **FR-AUTH-02:** The system shall associate users with one or more schools through explicit memberships.
- **FR-AUTH-03:** Roles and permissions shall be school-scoped. A user’s role in one school shall not grant access in another.
- **FR-AUTH-01:** The system shall authenticate users before allowing access to protected school data.
- **FR-AUTH-02:** The system shall associate users with one or more schools through explicit memberships.
- **FR-AUTH-03:** Roles and permissions shall be school-scoped. A role in one school shall not grant access in another.
- **FR-AUTH-04:** The system shall support platform administrator, school administrator, academic officer/DOS, timetabler, teacher, exam officer, learner, and parent/guardian roles as applicable.
- **FR-AUTH-05:** The backend shall authorize every read and write using the authenticated identity, active school, role, and relevant relationships.
- **FR-AUTH-06:** Teachers shall access academic records only within their active assignments unless an approved permission grants broader access.
- **FR-AUTH-07:** Learners shall have read-only access to their own permitted academic records.
- **FR-AUTH-08:** Parents/guardians shall have read-only access only to permitted records for learners linked through an active, authorized guardian relationship.
- **FR-AUTH-09:** Learner and parent/guardian write operations are not permitted in the MVP. The backend shall reject such writes even if a client attempts to call the API directly.
- **FR-AUTH-10:** An exam officer shall not approve their own assessment submission unless an explicitly approved override policy exists.
- **FR-AUTH-11:** Administrative and consequential actions shall be auditable.
- **FR-AUTH-12:** Password reset, account activation/deactivation, logout, and session revocation shall be supported if local authentication is selected.

> Stakeholders should define the exact read-only records available to learners and guardians—such as published results, timetable, and portfolio information—and whether each record requires publication or approval before it becomes visible.

### 5.2 School and academic configuration

- **FR-SCH-01:** An authorized school administrator shall manage school profile and school lifecycle state.
- **FR-SCH-02:** The system shall support configurable academic years, terms, assessment periods, start/end dates, and active-period state.
- **FR-SCH-03:** An authorized user shall manage departments, classes, streams, subjects, rooms, and facilities.
- **FR-SCH-04:** The system shall store bell schedules as ordered lesson/break slots with labels and start/end times.
- **FR-SCH-05:** The system shall support institution presets as editable starting configuration, not immutable policy.
- **FR-SCH-06:** School timezone and locale shall be configurable or explicitly defined for date/time operations.

### 5.3 Staff, learners, and relationships

- **FR-PEO-01:** The system shall maintain staff profiles, including optional TSC number, department, and administrative role.
- **FR-PEO-02:** The system shall maintain learner records including admission number, name, grade/class/stream, and active status.
- **FR-PEO-03:** Admission numbers shall be unique within a school, subject to approved historical-record rules.
- **FR-PEO-04:** Guardian-to-learner relationships shall be explicit, school-scoped, and revocable.
- **FR-PEO-05:** Teacher-to-class/subject assignments shall identify the school, academic period, teacher, class/stream, and subject.
- **FR-PEO-06:** Historical academic records shall retain the relevant academic-period and assignment context when staff/class assignments change.

### 5.4 Allocations and roster import

- **FR-ROS-01:** The system shall create, view, update, and deactivate teaching allocations.
- **FR-ROS-02:** An allocation shall capture teacher, subject, class/stream, weekly lessons, requested doubles, and optional room/facility.
- **FR-ROS-03:** An allocation may specify allowed periods, unavailable periods, or a time preference.
- **FR-ROS-04:** Authorized users shall import roster rows from CSV or XLSX.
- **FR-ROS-05:** The import shall validate required fields and report row-specific errors without silently discarding invalid rows.
- **FR-ROS-06:** The import flow shall support preview and explicit confirmation before committing accepted rows.
- **FR-ROS-07:** Duplicate detection behavior shall be defined and reported to the user.
- **FR-ROS-08:** The system shall retain import status and summary; retaining original files requires an approved retention policy.

### 5.5 Timetable generation and publication

- **FR-TT-01:** The system shall generate a weekly timetable from allocations, bell schedule, school rules, teacher exceptions, and subject constraints.
- **FR-TT-02:** An authorized school user shall initiate timetable generation after allocations and scheduling configuration are ready.
- **FR-TT-03:** Timetable generation shall run synchronously for the MVP. The request shall return the generated result, including placements, conflicts, and unplaced lesson counts.
- **FR-TT-04:** The synchronous operation shall have a defined timeout and bounded computation. If generation exceeds the limit, the API shall return a clear failure/timeout response without leaving a partial published timetable.
- **FR-TT-05:** Generation shall not publish a timetable automatically. An authorized user shall review the result and explicitly publish it.
- **FR-TT-06:** The system shall prevent simultaneous use of the same teacher, class, room, or exclusively locked facility.
- **FR-TT-07:** The system shall support double lessons and configured subject constraints, availability restrictions, and daily caps.
- **FR-TT-08:** The system shall report unplaced lessons and timetable conflicts.
- **FR-TT-09:** The system shall retain the generation parameters, timestamp, actor, and result so a published timetable can be traced.
- **FR-TT-10:** Users shall view a timetable by master grid, class/stream, and teacher.
- **FR-TT-11:** Authorized users shall publish or supersede a timetable version. Historical published versions shall remain retrievable.
- **FR-TT-12:** Printable/exportable timetable output shall be generated from authorized data.

> The prototype’s scheduling algorithm uses bounded repeated attempts. Its runtime and output quality must be benchmarked with representative school data before the synchronous API limit is finalized.

### 5.6 Teacher workload and rebalancing

- **FR-WL-01:** The system shall calculate planned, scheduled, and unplaced lessons by teacher and academic period.
- **FR-WL-02:** Workload summaries shall include target/max lessons, status, distinct subjects/classes, peak daily lessons, and consecutive lesson streak where timetable data supports it.
- **FR-WL-03:** Authorized users shall configure workload targets and caps by role and/or individual teacher.
- **FR-WL-04:** The system shall simulate proposed allocation transfers and show before/after impacts before confirmation.
- **FR-WL-05:** Committing a transfer shall preserve the actor, time, source allocation, destination teacher, and reason.
- **FR-WL-06:** Workload values shall be configurable; prototype constants shall not be assumed to represent approved TSC policy.

### 5.7 Assessments and marks

- **FR-AS-01:** The system shall manage assessment periods, assessment definitions, activities, teacher assignments, and due dates.
- **FR-AS-02:** Each assessment activity shall define name, approach, maximum score, weight, criteria, and linked competency/SLO references where applicable.
- **FR-AS-03:** Teachers shall enter/update marks only for assessments they are authorized to manage.
- **FR-AS-04:** The system shall support mark statuses including valid, not assessed, pending, absent, exempted, and approved special codes.
- **FR-AS-05:** Numeric mark range shall be validated against the activity’s configured maximum. The frontend currently parses 0–100; whether all activities use that range must be confirmed.
- **FR-AS-06:** The system shall support draft, submitted, approved, and returned assessment submission states.
- **FR-AS-07:** An assessment submission shall record submitter and submission time; review shall record reviewer, time, decision, and return reason when returned.
- **FR-AS-08:** Approved submissions shall be locked from ordinary mark edits until an authorized return/reopen workflow occurs.
- **FR-AS-09:** Mark changes shall be audited, including old and new values and actor.
- **FR-AS-10:** The system shall calculate normalized weighted results according to configured activity weights and a documented rounding rule.
- **FR-AS-11:** Grading scales shall be versioned, with achievement bands and special-code definitions.
- **FR-AS-12:** Historical results shall retain the grading-scale version used to calculate them.
- **FR-AS-13:** The system shall support result generation and authorized class/stream, learner, subject, competency, and examiner reports.
- **FR-AS-14:** Report generation and export shall be audited and school-scoped.

### 5.8 Competencies and learner portfolio

- **FR-COMP-01:** The system shall maintain a school/curriculum competency hierarchy, such as subject, strand, sub-strand, and learning outcome.
- **FR-COMP-02:** Teachers shall record competency attainment and related evidence for authorized learners.
- **FR-PORT-01:** The system shall maintain learner portfolio projects, skills, competency links, feedback, milestones, and achievements.
- **FR-PORT-02:** Evidence metadata shall include type, label, file name/MIME type/size where applicable, associated learner/project, uploader, and timestamps.
- **FR-PORT-03:** Evidence verification shall support an agreed workflow such as draft, submitted, under review, verified, and returned.
- **FR-PORT-04:** Verification shall record verifier, time, state, and return reason where applicable.
- **FR-PORT-05:** Evidence objects shall be private and accessible only through authorization-checked requests or short-lived signed URLs.
- **FR-PORT-06:** Allowed evidence file types, file-size limits, retention, and deletion rules shall be configurable and approved.

### 5.9 Non-formal/remedial scheduling

- **FR-REM-01:** If included in MVP, authorized school staff shall configure prep, remedial, or other non-formal sessions.
- **FR-REM-02:** The system shall generate or maintain schedules in a school and academic-period context.
- **FR-REM-03:** Session types, participants, staff, attendance, recurrence, and outcome tracking require stakeholder confirmation. The current prototype mainly represents configuration and schedule generation.

### 5.10 Notifications, reports, and audit

- **FR-NOT-01:** The system shall notify relevant users of assessment submission, return, approval, timetable publication, and evidence verification events.
- **FR-NOT-02:** Notification delivery failures shall be logged and retryable; notifications shall not disclose sensitive information to unauthorized recipients.
- **FR-REP-01:** Users shall only export records they are authorized to view.
- **FR-REP-02:** Export actions shall record actor, school, filters/scope, format, and timestamp.
- **FR-AUD-01:** The system shall create append-only audit events for consequential mutations and sensitive exports.
- **FR-AUD-02:** Audit events shall include school, actor, action, entity reference, timestamp, and appropriate change metadata.
- **FR-AUD-03:** Audit logs shall not include unnecessary sensitive payloads or credentials.

## 6. Non-functional requirements

### 6.1 Security and privacy

- **NFR-SEC-01:** All production APIs shall use TLS.
- **NFR-SEC-02:** All protected requests shall be authenticated and authorized server-side.
- **NFR-SEC-03:** Tenant isolation shall be enforced in every query and mutation. No client-supplied school ID alone is sufficient proof of access.
- **NFR-SEC-04:** Sensitive data includes names, admission numbers, guardian contact details, marks, observations, evidence, and identifiable analytics.
- **NFR-SEC-05:** Passwords, if locally managed, shall use a modern password-hashing algorithm. Long-lived credentials shall not be stored in general local storage.
- **NFR-SEC-06:** Uploads shall enforce allowed type, size, and content checks; malware scanning should be included where feasible before production.
- **NFR-SEC-07:** Secrets shall be managed outside source control and validated at startup.
- **NFR-SEC-08:** Security events and sensitive mutations shall be logged without exposing credentials or unnecessary learner data.
- **NFR-SEC-09:** Applicable Kenyan privacy, child-safeguarding, retention, and education-record obligations shall be reviewed by responsible stakeholders before real learner data is used.

### 6.2 Data integrity and consistency

- **NFR-DATA-01:** Multi-record state changes shall use database transactions.
- **NFR-DATA-02:** PostgreSQL constraints shall enforce tenant-aware foreign keys and uniqueness where feasible.
- **NFR-DATA-03:** Mark values, activity weights, dates, period ranges, and workflow transitions shall be validated server-side.
- **NFR-DATA-04:** Consequential writes shall detect concurrent edits using versions, timestamps, or equivalent optimistic concurrency.
- **NFR-DATA-05:** Retries shall not create duplicate submissions, marks, evidence records, or notifications; use idempotency keys where needed.
- **NFR-DATA-06:** Grading and timetable rules shall be versioned or captured with results to support explainability and historical reproducibility.

### 6.3 Availability, performance, and recovery

Targets below are **initial proposals requiring approval**, not repository-defined requirements:

| Measure | Proposed initial target |
|---|---|
| Availability | 99.9% monthly during agreed school operating periods |
| Normal API latency | P95 under 500 ms at agreed load |
| Class marks grid | P95 under 2 seconds |
| Typical timetable generation | P95 under 10 seconds, with a bounded timeout |
| Small/medium roster import | P95 under 30 seconds |
| Database RPO | 24 hours initially; 1 hour if the product commitment requires it |
| Database RTO | 4 hours initially |

- Long-running reports/imports/timetable jobs shall be moved to background processing if synchronous execution breaches targets.
- Backups shall be encrypted, automated, retained according to approved policy, and periodically restored in a test.
- Load tests shall use representative school data and realistic concurrent staff usage.

### 6.4 Maintainability and testability

- **NFR-MNT-01:** Implement as a modular monolith initially, with clear NestJS module boundaries.
- **NFR-MNT-02:** Keep domain calculations independent of HTTP and database implementation where practical.
- **NFR-MNT-03:** Use versioned, reviewed database migrations.
- **NFR-MNT-04:** Maintain API documentation and a documented deprecation/versioning policy.
- **NFR-TST-01:** CI shall run linting, type checks, unit tests, integration tests, and build checks.
- **NFR-TST-02:** Authorization tests shall include cross-school and relationship-boundary cases.
- **NFR-TST-03:** Test timetable scheduling, assessment calculations, workflow transitions, imports, and concurrency.
- **NFR-TST-04:** Migrations shall be tested against a clean database and representative data.

### 6.5 Observability and operations

- **NFR-OPS-01:** Emit structured logs with correlation/request IDs.
- **NFR-OPS-02:** Provide liveness and readiness health endpoints.
- **NFR-OPS-03:** Monitor API latency/errors, database saturation, job retries, import outcomes, timetable generation, and backup status.
- **NFR-OPS-04:** Alert on sustained service failures, database exhaustion, queue backlog, and failed backups.
- **NFR-OPS-05:** Do not write marks, tokens, or evidence contents to generic application logs.

### 6.6 Offline behavior

- The prototype supports local timetable persistence and app-shell service-worker caching.
- MVP shall not cache authenticated API responses containing sensitive data by default.
- Offline editing of marks, approvals, or evidence is out of scope until conflict handling, encrypted/account-scoped storage, idempotent synchronization, and server-side authorization are designed and reviewed.
- If offline academic records are later introduced, use explicit conflict review; do not silently apply last-write-wins to consequential records.

## 7. Data and business rules requiring approval

Before production, obtain signed-off values for:

- TSC role workload targets and maximums.
- Curriculum subject/pathway catalog and required lesson patterns.
- Grading scales, bands, special codes, weighting, rounding, and publication rules.
- Bell schedule defaults, school week, holidays, and timetable constraints.
- Learner and guardian access scope.
- File types, evidence size limits, data retention, export rules, and deletion processes.
- Whether generated timetables are advisory or authoritative and who can publish them.

## 8. MVP acceptance criteria

The MVP is acceptable for a controlled pilot when:

1. Authorized staff can authenticate and select only a school to which they belong.
2. School administrator can set up core academic structure and staff memberships.
3. Timetabler can import/manage allocations, configure a bell schedule/rules, generate a timetable, inspect conflicts/unplaced lessons, and publish a version.
4. Workload metrics are available and configurable caps can be previewed before applying.
5. Teachers can enter marks only for assigned assessments and submit them.
6. An authorized exam officer can approve or return a submission; returned/approved state and audit history are persisted.
7. School-scoped reports can be generated without cross-tenant exposure.
8. Automated tests cover tenant isolation, role restrictions, key state transitions, and domain calculations.
9. Database migration, backup/restore, health checks, and deployment configuration are documented and exercised.
10. A school stakeholder has reviewed the MVP flows and confirmed the values used in the pilot.
11. Real learner data is used only after security, privacy, and operational readiness approval. Otherwise, showcase with synthetic/demo data.

## 9. Traceability to repository

| Requirement area | Main repository evidence |
|---|---|
| Timetable generation and rules | `src/modules/timetable/scheduler.ts`, `src/modules/timetable/storage.ts`, `src/modules/timetable/types/workload.ts` |
| Conflict suggestions | `src/modules/timetable/conflict-resolver.ts` |
| Workload/rebalancing | `src/modules/role-capacity/engine.ts`, `src/modules/role-capacity/rebalancing.ts` |
| Roster import | `src/modules/roster-import/spreadsheet.ts` |
| Assessment and grading | `src/modules/assessment/types.ts`, `src/modules/assessment/assessment-engine.ts` |
| Demo assessment access | `src/modules/assessment/access-control.ts` |
| Assessment state transitions | `src/data/services/assessment-workflows.ts` |
| Portfolio and evidence | `src/modules/portfolio/types.ts`, `src/data/services/portfolio-workflows.ts` |
| School presets | `src/modules/school-onboarding/institution-presets.ts`, `src/modules/presets/types.ts` |
| Data/security architecture guidance | `docs/architecture/school-data-access-and-offline.md` |
| Current composition and demo roles | `src/App.tsx` |

## 10. Approval record

| Role | Name | Date | Approval |
|---|---|---|---|
| Product/school representative |  |  |  |
| Academic officer |  |  |  |
| Backend lead |  |  |  |
| Security/privacy reviewer |  |  |  |