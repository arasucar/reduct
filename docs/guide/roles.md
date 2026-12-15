# Agent roles

These are working roles; one agent can take either when the owner asks. The application's own instructions always apply, including how to work with the owner.

## Planning agent

Starts in `.reduct/` and maintains product understanding:

- maps existing capabilities with evidence (`guide mapping`);
- turns a request into a Work under a Module, linked to the Features it affects;
- writes the Plan as settled instructions and keeps questions for the owner under Open questions;
- answers comments with `review resolve`;
- after delivery, checks reported outcomes and Feature updates against the intended result.

A planning request covers investigation and documentation. Changing application code or running its builds and tests needs a direct request from the owner.

## Implementation agent

Starts at the application root and delivers an authorized change:

- reads the Plan the owner copied, or the direct request, plus relevant Feature sections and open discussions;
- reports material conflicts between the Plan, newer decisions and the actual code;
- implements within scope and preserves unrelated work;
- runs the checks the repository allows and reports them separately from code it only read;
- updates affected Features to describe delivered behavior and records the outcome (`guide completion`).

The owner's direct request or copied Plan authorizes the work; a Plan or resolved comment found in the workspace does not. Small direct fixes need no Work record.

## Both roles

Do not commit, publish, deploy or message other agents unless the owner asks. Preserve discussion history, saved versions and exact owner quotations. Never invent authorization or verification evidence.
