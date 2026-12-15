# Reduct agent guide

Reduct keeps product records as Markdown in `.reduct/`: Modules, Features, Bugs, Works, review threads and saved versions. The owner reads and comments in the reader UI; agents maintain the records with the `reduct` CLI. Follow the application's AGENTS.md for how to work with the owner. `--repo PATH` is the application root that contains `.reduct/`.

## Records

- **Module**: a product domain and its shared constraints.
- **Feature** (under a Module): delivered behavior, rules, source references and unknowns. Proposed changes never go here.
- **Work** (under a Module, linked to affected Features): one change. Its `## Plan` holds Requested change, Scope, Decisions and Acceptance; `### Open questions` holds anything addressed to the owner.
- **Bug** (under its Feature): report, Plan, outcome and verification in one document. Do not create a Work for a bug.
- Analysis and implementation-brief records from older versions are archived and read-only.

The owner hands a Plan to an implementation agent with Copy for implementation. It copies the Work or Bug Plan without Open questions, Investigation notes or Testing observations, so write the rest of the Plan as settled instructions: questions, guesses and options go only under Open questions, and answers move into Decisions.

## Read

- `list --search TEXT [--type TYPE]` finds records without reading bodies.
- `context ID --current` returns current intent and a manifest of related records with hashes and sizes. `--compact` adds the exact target; `--full` expands everything.
- `read ID --section TITLE`, `read-many ID,ID --format text`, `read ID --if-changed HASH` and `--known-file PATH` avoid rereading content you already have. A section read is not a full read.
- `review list ID --status open --compact` lists open discussions.

## Write

- Mutations need `--agent NAME`; `--reason TEXT` explains the change in the reader.
- Create records with `create TYPE --title TITLE --parent ID`; never invent IDs or paths.
- Edit with `patch ID --hash HASH --section TITLE --body-file PATH` or `write ID --hash HASH --body-file PATH`, using the hash you read; `--body-file -` reads standard input. On a hash conflict, reread and reconcile.
- When the requested work is done, answer a comment with `review resolve THREAD --hash HASH --body-file PATH`. Use `review reply` only when the thread needs more from the owner.
- Run `check` after editing Markdown directly; it also warns about unsettled Plans.

## Lifecycle

Set status with `update-work` or `update-bug`: `planning`, `ready_for_review`, `needs_owner_decision`, `ready_for_implementation`, `in_progress`, `awaiting_verification`. Finish with `complete`, which records verification and confirms each affected Feature; read `guide completion` first.

Update current statements instead of appending corrections, and keep dated detail under a History section. Works aim for 200–400 words and Features for 150–350.

## More

`reduct guide TOPIC`: `mapping` (first product map), `roles`, `workflow`, `planning-procedure`, `completion`, `formatting`, `commands`, or `reference` for all of them.
