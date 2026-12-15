/** Record bodies and agent-briefing text. Edit wording here; store.ts only fills them in. */

export const planTemplate = (title: string) => `# ${title.trim()}

## Intention

Describe the desired change.

## Current state

Record inspected evidence and uncertainty.

## Proposed behavior

Describe what should change and what must remain true.

## Implementation steps

- [ ] Define the steps.

## Acceptance criteria

Define how the implementation will be checked.

## Out of scope

State exclusions.

## Open questions

List decisions needing owner input.
`;

export const simplePlanTemplate = (title: string) => `# ${title.trim()}

## Intention

Describe the desired change.

## Current behavior and proposed change

Describe the small repair and what must stay unchanged.

## Proposed work

- [ ] Define the repair.

## Acceptance criteria

Define the relevant check.

## Open questions

List decisions needing owner input, or state none.
`;

export const recordTemplate = (title: string, type: string) => `# ${title.trim()}

## ${type === 'feature' ? 'Current behavior' : 'Purpose'}

Describe this ${type}.

## Challenges and unknowns

Record uncertainty and surrounding dependencies.
`;

export const workTemplate = (title: string) => `# ${title.trim()}

## Current status

Not started. Next: clarify essential behavior, then implement the authorized scope.

## Plan

### Requested change

State the problem and desired observable result.

### Scope and expected result

Describe essential behavior, success criteria, and exclusions.

### Decisions

Record settled rules once; reference shared decisions by record ID and section.

### Open questions

None. Add only material questions; identify blocked scope and continue independent work.
`;

export const bugTemplate = (title: string) => `# ${title.trim()}

## Current status

Reported. Next: reproduce the problem and implement the authorized fix.

## Report

Describe the actual behavior, expected result, and reproduction steps or evidence.

## Plan

Describe the fix scope and success criteria. Keep decisions and material questions here.

## Implementation outcome

Not reported.

## Verification results

Not reported.
`;

export const briefTemplate = (title: string, reporting: string, agentGuide: string) => `# ${title.trim()}

## Accepted behavior

[Write settled behavior here.]

## Implementation tasks

[Write concrete tasks here.]

## Acceptance criteria

[Write verification criteria here.]

## Scope and exclusions

[Write agreed scope here.]

## Verification and reporting

${reporting}

Read the application repository's AGENTS.md and ${agentGuide}. Follow its validation restrictions. When implementation starts, set the linked Work to in_progress. Record delivered changes and actual checks in that Work, and create or update affected Feature records to describe delivered behavior, linking new records to the Work. Missing or incomplete Feature documentation does not block starting implementation. Keep verification checklists out of feature pages. Report deviations and unresolved checks; complete Work only through the documented completion workflow. Ask the owner only when a discovery materially changes scope or essential behavior, risks data, or creates a costly commitment. Continue independent scope while a blocker is open. Use initial implementation, owner testing, feedback, and targeted adjustments to refine reversible details.
`;

export const briefingOwnerInstruction = `## Owner instruction

[Add your intention or request here before sending.]

The owner manually hands the Implementation brief to an implementation agent. This planning context does not authorize implementation. If the owner requests planning, inspect the sources and address comments without changing application code. Implementation agents receive a separate implementation brief after the owner settles instructions; do not use this plan as an execution brief.`;

export const briefingRevisionNote = `## Revision note

The selected document is a retained snapshot. Comments below target their original reviewed revisions and may concern a newer draft; reconcile them explicitly rather than modifying this snapshot.`;

export const briefingReporting = `## Reporting

Create Works under Modules and Bugs under Features. Keep all bug documentation in the Bug record. Keep the bug report, fix plan, progress, and verification in the Bug; do not create a separate Work for a bug. Missing Feature documentation does not block starting Work. Record owner answers as decisions and remove settled questions. Follow the application’s AGENTS.md for how to work with the owner. Keep blockers separate from investigation and testing observations. Proceed with independent scope and refine reversible details through implementation, owner testing, feedback, and targeted adjustments. Keep shared decisions in one canonical record and reference them. Update the current draft when planning. Preserve review history. Once the requested work is done, use review resolve with one informative answer explaining the result or rationale; this both posts the answer and marks the thread addressed. Do not post a separate reply followed by a resolution summary. Use review reply only when feedback still needs work or an answer from the owner. Resolution is not approval. Keep accepted intent separate from observed implementation. Record source revisions and distinguish inspected tests from executed tests. Read the target project’s AGENTS.md before changing or running its application.`;
