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

/** Template placeholder paragraphs; a Plan section that still holds one is not settled yet. */
export const placeholders = [
  'State the problem and desired observable result.',
  'Describe essential behavior and exclusions.',
  'Record settled answers here.',
  'Describe how the result will be checked.',
  'Describe the actual behavior, expected result, and reproduction steps or evidence.',
  'Describe the fix scope and what must stay unchanged.',
];

// Owner-directed text belongs only in "Open questions"; Copy for implementation strips that subsection.
const settledPlanTail = `### Decisions

Record settled answers here.

### Acceptance

Describe how the result will be checked.

### Open questions

None.`;

export const workTemplate = (title: string) => `# ${title.trim()}

## Current status

Not started.

## Plan

### Requested change

State the problem and desired observable result.

### Scope and expected result

Describe essential behavior and exclusions.

${settledPlanTail}
`;

export const bugTemplate = (title: string) => `# ${title.trim()}

## Current status

Reported.

## Report

Describe the actual behavior, expected result, and reproduction steps or evidence.

## Plan

### Fix scope

Describe the fix scope and what must stay unchanged.

${settledPlanTail}

## Implementation outcome

Not reported.

## Verification results

Not reported.
`;

export const briefingOwnerInstruction = `## Owner instruction

[Add your intention or request here before sending.]

This planning context does not authorize implementation. The owner hands settled Plans to an implementation agent with Copy for implementation.`;

export const briefingRevisionNote = `## Revision note

The selected document is a retained snapshot. Comments below target their original reviewed revisions and may concern a newer draft; reconcile them explicitly rather than modifying this snapshot.`;

export const briefingReporting = `## Reporting

Create Works under Modules and Bugs under Features. Keep all bug documentation in the Bug record. Keep the bug report, fix plan, progress, and verification in the Bug; do not create a separate Work for a bug. Missing Feature documentation does not block starting Work. Record owner answers as decisions and remove settled questions. Follow the application’s AGENTS.md for how to work with the owner. Keep blockers separate from investigation and testing observations. Proceed with independent scope and refine reversible details through implementation, owner testing, feedback, and targeted adjustments. Keep shared decisions in one canonical record and reference them. Update the current draft when planning. Preserve review history. Once the requested work is done, use review resolve with one informative answer explaining the result or rationale; this both posts the answer and marks the thread addressed. Do not post a separate reply followed by a resolution summary. Use review reply only when feedback still needs work or an answer from the owner. Resolution is not approval. Keep accepted intent separate from observed implementation. Record source revisions and distinguish inspected tests from executed tests. Read the target project’s AGENTS.md before changing or running its application.`;
