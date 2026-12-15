# Agent workflow

## Find and read

Identify the target by ID or path. `list --search TEXT` with `--type`, `--parent` or `--status` returns metadata and section names without bodies. Then use `context ID --current`: the target's current intent plus a manifest of related records with hashes, section names and approximate sizes (characters ÷ 4). History, outcome, verification and investigation sections are listed by name and fetched on demand. `context --compact` returns the exact target; `context --full` expands every related body.

Read only what the task needs: `read ID --section TITLE`, or `read-many ID,ID --format text` for full records. Reuse content you already have with `read ID --if-changed HASH` or `--known-file PATH` (a JSON object of IDs to hashes). A section read does not count as reading the whole record, and record hashes say nothing about application sources. Keep temporary files outside `.reduct/`.

## Where things go

| Record | Holds |
| --- | --- |
| Module | Domain purpose, shared constraints, boundaries |
| Feature | Delivered behavior, evidence, source references, unknowns |
| Work | Requested change, `## Plan`, status, outcome, verification |
| Bug | Report, reproduction, `## Plan`, outcome, verification |
| Review | Comment thread tied to a reviewed version or passage |
| Snapshot | A saved exact version |

Application instructions govern how to execute; Modules govern domain constraints; Features are the record of delivered behavior; an active Plan describes the authorized change. Investigation belongs in a Work's `## Analysis` section when it helps a decision.

A Work's Plan uses `###` subsections: Requested change, Scope and expected result, Decisions, Acceptance, Open questions. Optional Investigation notes and Testing observations stay out of the copied Plan, like Open questions. Keep problem, status and next action in the first screen. Update current statements instead of appending corrections; put dated detail under a History section.

## Bugs

Create a `bug` under its owning Feature. Keep the report, expected and actual behavior, reproduction, investigation, fix Plan, progress, outcome and verification in that one document. Use `update-bug` for status and `complete` to finish. `sync` converts older bug Works with exactly one linked Feature into Bugs.

## Saved versions

Comments and review submission save versions automatically, reusing identical text. Take an explicit `snapshot` only when the owner asks or needs an exact version, for example the Plan they copied for implementation.
