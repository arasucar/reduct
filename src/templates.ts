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
  // Work and Bug templates from 0.2.x.
  'Describe essential behavior, success criteria, and exclusions.',
  'Record settled rules once; reference shared decisions by record ID and section.',
  'Describe the fix scope and success criteria. Keep decisions and material questions here.',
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

Works live under Modules and Bugs under their Feature. Keep the Plan settled: questions for the owner go under Open questions and answers into Decisions. When the requested work is done, answer threads with review resolve.
Follow the application’s AGENTS.md for how to work with the owner and before changing or running the application.`;
