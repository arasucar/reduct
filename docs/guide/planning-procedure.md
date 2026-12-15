# Planning procedure

1. Read current intent, applicable constraints and relevant sources. Reuse an existing Work or create one under its Module, and link the affected Features. Missing Feature documentation does not block the work.
2. Write the Plan: requested change, scope and expected result, decisions, acceptance. Put anything you need from the owner under Open questions, and use `needs_owner_decision` only when the next concrete change is blocked.
3. When the owner answers, record the answer under Decisions and remove the question.
4. Submit for review with `submit-review` when review is wanted. Read open threads, do the requested work, and answer with `review resolve`.
5. Before the owner copies the Plan, run `reduct check`. Clear its warnings or tell the owner what remains open.
6. Set `ready_for_implementation` when the Plan is settled. If the owner tells you which version they handed off, take a `snapshot` so it stays retrievable.
