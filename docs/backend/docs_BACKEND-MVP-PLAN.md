# Backend MVP Team Guide
## Six-Week Delivery Plan

| Field | Value |
|---|---|
| Status | Proposed delivery plan |
| Duration | Six weeks (approximately one and a half months) |
| Goal | Pilot-ready or showcase-ready backend MVP |
| Delivery style | Modular monolith, incremental vertical slices |

## 1. Goal and delivery definition

Deliver a NestJS backend that supports a school staff member’s core academic operations with persistent, school-scoped data:

1. School setup and staff access.
2. Academic structure and teacher assignments.
3. Roster import and timetable generation/publication.
4. Teacher workload view.
5. Assessment mark entry and review workflow.
6. Audit trail, documented APIs, tests, and repeatable deployment.

The repository’s frontend is a demo/local-data prototype. This plan assumes the frontend remains available as the user-interface baseline while backend contracts are introduced.

### Two readiness levels

**Showcase-ready**

- Uses synthetic/demo data.
- Main workflows operate end-to-end.
- Known limitations are visible and documented.
- No claim is made that demo role switching is production authorization.

**Pilot-ready with real school data**

- Requires completed authentication and authorization, tenant-isolation tests, privacy/security review, backup/restore test, approved school policy values, and an operational deployment.
- If these conditions are not met by the end of six weeks, showcase with synthetic data rather than rushing real learner data into production.

## 2. MVP priorities

### P0 — Must ship

- NestJS application, configuration, PostgreSQL/Drizzle migrations.
- Authentication and school membership context.
- School-scoped roles and authorization.
- Read-only learner access to their own approved/published records.
- Read-only parent/guardian access to approved/published records for linked learners.
- Backend rejection of learner and guardian write attempts.
- Core school structure and teacher assignments.
- Roster import validation and preview.
- Synchronous timetable generation initiated by the school after allocations are ready, with a bounded timeout, conflict/unplaced reporting, and explicit publication.
- Teacher workload summary and configurable caps.
- Assessment definitions, mark entry, submission/review workflow, and approved grading configuration.
- Audit events for sensitive and consequential changes.
- API documentation, CI, health checks, logging, deployment guide, and integration tests.

### P1 — Include only if P0 is on track

- Private evidence object storage and basic portfolio evidence metadata/workflow.
- Basic report exports.
- In-app notification records or one delivery channel.
- Remedial/non-formal scheduling.

### P2 — Defer unless a school requires it

- Learner or guardian write access.
- Offline synchronization of academic records.
- Advanced analytics and career-cluster recommendations.
- Multiple notification channels.
- Complex reporting dashboards and national-system integrations.
- Microservices or advanced data warehouse.

## 3. Six-week schedule

### Week 1 — Requirements, boundaries, and foundation

**Backend team**

- Review SRS with school/product stakeholders.
- Confirm MVP users, school tenancy, role permissions, and pilot workflows.
- Resolve critical policy decisions: academic calendar, grading rules, workload caps, and whether timetable generation is server-side.
- Create backend workspace, NestJS app, lint/type-check/test scripts, CI pipeline.
- Configure environment validation, PostgreSQL connection, Drizzle schema/migration workflow.
- Establish API versioning, error format, logging, and health endpoints.
- Draft first ERD and API contract.

**Deliverables**

- Signed-off MVP backlog and role-permission matrix.
- Architecture decision record for monolith, ORM, auth, tenant model, and file storage.
- CI green on a clean checkout.
- Initial migrations for school, user/membership, academic year/term.
- OpenAPI endpoint available in development.

**Exit criteria**

- Every P0 requirement has an owner and acceptance test.
- No unresolved decision blocks the tenant or identity model.
- Team can create and migrate a local database from scratch.

### Week 2 — Identity, tenancy, and academic foundation

**Backend team**

- Implement login/session strategy or integrate selected identity provider.
- Implement user profile, school membership, school context, and role/permission checks.
- Implement schools, academic years/terms, departments, subjects, classes, streams, rooms, and staff profiles.
- Add tenant-aware foreign keys/unique constraints and indexes.
- Write authorization tests for unauthenticated, wrong-role, and cross-school access.
- Seed synthetic school data for local and test environments.

**Deliverables**

- Authentication and membership flows.
- CRUD APIs for minimum school setup.
- Tenant-isolation tests in CI.
- Seed script with fictional Kenyan-school data.

**Exit criteria**

- A user cannot read or mutate another school’s records by changing IDs.
- School admin can set up a school’s core academic structure.
- Migrations and test database setup are automated.

### Week 3 — Assignments, roster import, and timetable vertical slice

**Backend team**

- Implement teacher assignments and teaching allocations.
- Implement CSV/XLSX upload parsing, Zod validation, preview, row errors, and commit.
- Port or adapt timetable domain rules from `src/modules/timetable/`.
- Implement bell schedule, exceptions, subject constraints, timetable run, placement, and unplaced lesson persistence.
- Benchmark generation with realistic synthetic school data.
- Decide synchronous vs background generation based on measured runtime.

**Deliverables**

- Allocation management APIs.
- Roster import endpoint and preview result.
- Timetable generation endpoint and persisted run.
- Conflict and unplaced lesson reports.
- Unit tests for key scheduler constraints.

**Exit criteria**

- A timetabler can import or manage allocations, configure periods, generate a timetable, and review its result.
- No teacher/class/room clash is silently accepted.
- Generation is bounded by a documented timeout/attempt limit.

### Week 4 — Workload, timetable publication, and assessment foundation

**Backend team**

- Implement workload aggregation and configurable role/teacher caps.
- Implement transfer simulation and explicit confirmation workflow, if approved for MVP.
- Add timetable publication/versioning and actor/time audit.
- Implement assessment periods, assessments, activities, grading-scale versions, and authorization based on teacher assignment.
- Define mark uniqueness, numeric range, status semantics, and rounding policy with stakeholders.

**Deliverables**

- Workload summary endpoint.
- Preview/commit for workload changes or transfer operations.
- Timetable publication API.
- Assessment creation and mark-entry APIs.
- Tests for workload calculations and assessment input constraints.

**Exit criteria**

- Published timetable versions are traceable and not silently overwritten.
- Teachers can only access assigned assessments.
- Workload values come from configured policy, not hidden hard-coded assumptions.

### Week 5 — Submission/review, audit, reports, and hardening

**Backend team**

- Implement assessment draft/submit/approve/return workflows.
- Enforce approved-assessment edit restrictions and the exam-officer self-approval rule.
- Implement learner read APIs for their own permitted, approved/published records.
- Implement parent/guardian read APIs constrained by active learner relationships.
- Add authorization tests for own-learner access, unrelated learner denial, cross-school denial, and learner/guardian write denial.
- Add audit records for marks, reviews, timetable publication, imports, and exports.
- Implement basic results/report endpoints and CSV/XLSX export if required.
- Run end-to-end tests across teacher, exam officer, learner, and guardian read-only journeys.
- Conduct security review of authentication, tenant scoping, reports, and sensitive-data logging.

**Deliverables**

- Complete assessment submission/review workflow.
- Learner and guardian read-only APIs and tested access boundaries.
- Audit history for key academic operations.
- End-to-end tests and security issue list with owners and severity.

**Exit criteria**

- Learners cannot access another learner’s records.
- Guardians cannot access records for unlinked learners.
- Learner and guardian write requests are rejected server-side.
- Assessment lifecycle is enforced server-side and leaves an audit trail.
- Role and tenant boundaries are tested through actual API requests.

### Week 6 — Integration, pilot readiness, and showcase

**Backend team**

- Integrate API with the React frontend or provide a stable API demo client.
- Fix integration and usability defects; avoid adding new major features.
- Test migrations, backup, restore, health checks, and deployment from a clean environment.
- Run representative load tests and review database indexes.
- Complete API/user/admin runbooks and known-limitations list.
- Obtain stakeholder sign-off on pilot dataset, grading/workload values, and user permissions.
- Prepare demo flow and synthetic data reset process.

**Deliverables**

- Release candidate and tagged build.
- Deployment and rollback instructions.
- Verified backup/restore procedure.
- API documentation and data model diagram.
- Pilot/showcase checklist and known limitations.
- Final acceptance sign-off.

**Exit criteria**

- P0 acceptance criteria pass.
- No unresolved critical/high defects.
- Team can deploy from documented instructions.
- Pilot uses real data only if privacy/security checks are signed off; otherwise use synthetic data.

## 4. Recommended parallel workstreams

Assign named owners even if one person covers multiple areas.

| Workstream | Primary ownership | Dependencies |
|---|---|---|
| Platform/data foundation | Database, migrations, config, CI, logging | Starts Week 1 |
| Identity and tenant security | Auth, memberships, permissions, school context | Foundation |
| Timetable and workload | Allocations, imports, scheduling, workload | Academic structure |
| Assessment | Grading, marks, submissions, review | Identity, learners, assignments |
| Integration and QA | API contracts, end-to-end tests, frontend integration | Stable contracts |
| Product/policy validation | School workflows, grading/TSC values, acceptance | Continuous |

Do not let independent parallel work create incompatible schemas. Publish shared ERD and Zod/API contracts early; review changes through pull requests.

## 5. Weekly team cadence

- **Kickoff/planning:** Confirm a small weekly goal, owner, dependencies, and acceptance tests.
- **Daily async check-in:** Done, next, blocker. Escalate cross-module blockers early.
- **Two integration points per week:** Merge and run the complete backend suite rather than waiting until week-end.
- **Weekly stakeholder demo:** Show working flows and collect school feedback.
- **Weekly risk review:** Reassess scope, security, policy decisions, and delivery confidence.
- **End-of-week review:** Verify acceptance criteria and update backlog, architecture decisions, and known limitations.

Keep PRs small and reviewable. Require at least one reviewer for schema, authorization, migrations, and sensitive-data changes.

## 6. Definition of Ready

A backlog item is ready when:

- Its user and business outcome are clear.
- Acceptance criteria are testable.
- School scope and authorization rules are defined.
- Data ownership and relevant state transitions are understood.
- Dependencies and any policy decisions are identified.
- API contract/schema changes are reviewed if they affect other work.

## 7. Definition of Done

A feature is done when:

- Acceptance criteria pass.
- Zod validation exists at external input boundaries.
- Authorization and school scoping are implemented server-side.
- Database constraints and migration are included where needed.
- Unit/integration tests cover success and failure paths.
- Relevant audit behavior is implemented.
- OpenAPI/docs and error responses are updated.
- Logs do not expose sensitive records or credentials.
- CI passes and the feature is demoable in a clean environment.

## 8. Release gates

### Gate A — Showcase with synthetic data

- Main staff workflows function end-to-end.
- Demo roles are clearly labeled as demo if frontend authentication is not yet integrated.
- No real learner/guardian data is loaded.
- Known gaps and policy assumptions are disclosed.
- Database can be reset to the demo seed reliably.

### Gate B — Controlled school pilot

Requires all of Gate A plus:

- Production authentication and school-scoped authorization.
- Cross-tenant access tests.
- School approval of role permissions and policy values.
- Privacy/security review and approved data-processing practices.
- Private object storage if evidence uploads are enabled.
- Tested backup/restore and monitoring.
- Incident and support contact process.
- Explicit acceptance by the pilot school.

A showcase-ready build is not automatically pilot-ready.

## 9. Scope control and contingency

The six-week schedule is short. Use these rules to protect the release:

1. Freeze P0 feature scope at the end of Week 2.
2. Defer learner/guardian portals, advanced analytics, offline academic synchronization, and non-essential integrations unless explicitly required for the pilot.
3. If timetable generation is unstable or too slow, ship a bounded generation preview and document limitations rather than promising optimal schedules.
4. If object-storage security/retention is unresolved, do not accept real evidence files in production.
5. If auth/tenant isolation is incomplete, showcase only with synthetic data.
6. Do not hard-code unverified TSC or grading policy as immutable backend rules.
7. Reserve Week 6 for integration, reliability, and release readiness—not major new features.

## 10. Risk register

| Risk | Impact | Mitigation / trigger |
|---|---|---|
| Unconfirmed school rules | Incorrect timetables/results | Obtain written policy values by Week 1; keep configuration versioned. |
| Tenant authorization defects | Severe data exposure | Implement security tests in Week 2; block pilot on any cross-school failure. |
| Too much scope for six weeks | Incomplete MVP | Protect P0, defer P2, freeze scope after Week 2. |
| Frontend/backend contracts drift | Integration delay | Publish API contract early and demo integration every week. |
| Scheduler runtime or quality | Timetable unusable | Benchmark by Week 3; bound runtime and report unplaced lessons. |
| Sensitive evidence mishandled | Privacy/security incident | Defer evidence upload until private storage and policy are ready. |
| No recovery plan | Data loss | Test backups and restore in Week 6; do not declare pilot-ready without it. |
| Demo assumptions treated as security | Unauthorized access | Replace role selector with real backend identity/permissions for any pilot. |

## 11. End-of-project handover checklist

- [ ] SRS decisions and unresolved assumptions recorded.
- [ ] ERD and Drizzle schema documented.
- [ ] Migrations and seed scripts committed.
- [ ] OpenAPI documentation accessible.
- [ ] CI covers lint, type-check, unit, integration, and critical end-to-end tests.
- [ ] Auth, role, and school isolation verified.
- [ ] Backup and restore tested.
- [ ] Deployment, environment, and rollback instructions complete.
- [ ] Monitoring, health checks, and support ownership assigned.
- [ ] Synthetic demo data available.
- [ ] School/pilot policy and privacy approvals recorded.
- [ ] Known limitations and post-MVP backlog prioritized.