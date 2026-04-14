<!--
Sync Impact Report
- Version change: template -> 1.0.0
- Modified principles:
  - Template Principle 1 -> I. Spec-First Delivery
  - Template Principle 2 -> II. Independent, Testable Increments
  - Template Principle 3 -> III. Verification Before Merge
  - Template Principle 4 -> IV. Template and Context Synchronization
  - Template Principle 5 -> V. Simplicity and Traceable Decisions
- Added sections:
  - Delivery Constraints
  - Workflow and Review Gates
- Removed sections:
  - None
- Templates requiring updates:
  - ✅ updated .specify/templates/plan-template.md
  - ✅ updated .specify/templates/spec-template.md
  - ✅ updated .specify/templates/tasks-template.md
  - ✅ reviewed .specify/templates/checklist-template.md
  - ✅ reviewed .specify/templates/agent-file-template.md
  - ✅ reviewed .specify/extensions/git/commands/speckit.git.initialize.md
- Follow-up TODOs:
  - None
-->
# SkyNet Constitution

## Core Principles

### I. Spec-First Delivery
Every non-trivial change MUST begin with an explicit specification under `specs/`
or a repository template update that defines the intended behavior before
implementation. Plans, tasks, and implementation notes MUST trace back to that
specification so that scope, acceptance criteria, and tradeoffs are inspectable.
Rationale: this repository exists to drive structured delivery; undocumented work
breaks that purpose.

### II. Independent, Testable Increments
Specifications and task breakdowns MUST produce independently valuable user
stories or increments, each with a clear verification path. Work MUST be arranged
so the highest-priority increment can be implemented, validated, and demonstrated
without waiting for lower-priority scope. Rationale: incremental delivery reduces
risk and keeps the project usable throughout development.

### III. Verification Before Merge
Any change that affects behavior, templates, automation, or generated guidance
MUST define how correctness will be verified before merge. Tests are required
when behavior can be executed automatically; when automated tests are not
practical, the spec and tasks MUST include a concrete manual validation path.
Rationale: unverified process changes are regressions with slower feedback loops.

### IV. Template and Context Synchronization
Changes to governance, workflows, or generation rules MUST be propagated to the
dependent templates, command guidance, and agent context files in the same
change. No governing document may diverge from the artifacts that implement it.
Rationale: stale scaffolding creates repeated downstream errors across every
feature.

### V. Simplicity and Traceable Decisions
The repository MUST prefer the smallest solution that satisfies the active spec.
Additional complexity, optional abstractions, or expanded process requirements
MUST be justified in the plan's Complexity Tracking section or an equivalent
decision record. Rationale: simplicity keeps the template set teachable and the
delivery workflow auditable.

## Delivery Constraints

- Governance updates MUST leave no unexplained square-bracket placeholders in
  active templates or memory files.
- Dates in governance artifacts MUST use ISO `YYYY-MM-DD` format.
- Template guidance MUST use directive language (`MUST`, `SHOULD`, `MAY`) when
  it defines enforceable behavior.
- Feature specifications MUST capture assumptions and unresolved questions
  explicitly instead of hiding them in implementation details.

## Workflow and Review Gates

1. `/speckit.specify` output MUST contain prioritized user stories, measurable
   success criteria, assumptions, and acceptance scenarios.
2. `/speckit.plan` output MUST document a Constitution Check that confirms
   spec-first traceability, independent increments, verification coverage, and
   justified complexity.
3. `/speckit.tasks` output MUST organize work by user story, surface required
   verification tasks, and identify any shared foundational blockers.
4. Reviews for constitution, template, or automation changes MUST confirm that
   dependent artifacts were updated in the same change.
5. Before merge, the author or reviewer MUST record the validation performed,
   whether automated or manual.

## Governance

This constitution overrides conflicting guidance in repository templates,
automation prompts, and workflow notes. Amendments MUST include: (a) the
governance change itself, (b) any required template or command updates, and
(c) a Sync Impact Report describing what changed. Semantic versioning applies to
this constitution: MAJOR for incompatible governance changes or removals, MINOR
for new principles or materially expanded obligations, and PATCH for wording
clarifications that do not change required behavior. Compliance review is
mandatory for every pull request that changes `specs/`, `.specify/templates/`,
`.specify/memory/`, or workflow automation; reviewers MUST reject changes that do
not show traceability, verification, or required synchronization.

**Version**: 1.0.0 | **Ratified**: 2026-04-14 | **Last Amended**: 2026-04-14
