# Changelog

Release notes for `@arasucar/reduct`. Versions before 1.0 may change the CLI, library, or workspace format; check the notes before upgrading.

## 0.3.0 — 2026-12-15

Breaking: Implementation briefs and Analysis are no longer separate records, and the `record-approval`, `record-handoff` and `refresh-brief-source` commands are removed. Run `reduct sync` after upgrading.

- **Copy for implementation** copies the Work or Bug Plan, leaving out Open questions, Investigation notes and Testing observations, with the record path and affected Features as a header.
- The Work page and `reduct check` warn about open questions, template text and uncertain wording ("maybe", "TBD", questions) in a Plan. Copying is never blocked.
- Existing briefs and Analysis records stay readable as archived, read-only records under "Show closed work and bugs". Copying an archived brief copies its original text.
- Work and Bug templates have settled Plan subsections: Requested change or Fix scope, Decisions, Acceptance, and Open questions.
- Agent guides no longer prescribe a collaboration style; agents follow the application's own instructions.
- Agent guides moved from the README into `docs/` and were rewritten: the agent entry guide is about 3 KB, down from 7.5 KB, and the full reference about 15 KB, down from 46 KB. `reduct guide TOPIC` reads them directly.
- Any `--*-file` option accepts `-` for standard input. `complete` accepts `--features ID,ID --note TEXT` instead of a JSON file.
- `npm run benchmark:agent-access` also counts tool calls per common task.

## 0.2.2 — 2026-10-18

- Implementation-first workflow with selective reading, explicit record authority, concise current intent, and proportional documentation updates.
- `context --current` keeps named history and investigation available on demand; context manifests estimate body sizes before expansion.
- Feature-owned Bugs contain reports, investigation, fix plans, progress, and verification in one red document, separate from Work. Bugs appear on every affected Feature page.
- Workspace sync migrates legacy bug Works and consolidates their plans and evidence, rebasing links while preserving archived originals, discussions, and saved versions. Edited imports are flagged instead of overwritten.
- Automatic revision retention reuses unchanged text. Review submission saves one version, repeated submission adds no copies, and History groups duplicate text. Explicit checkpoints and approvals remain intact.
- Handoffs prefer the exact saved approval; metadata-equivalent fallbacks cannot select older owner instructions or source versions.
- New Works begin with current status and essential plan sections. Document-length targets remain advisory.

## 0.2.1 — 2026-10-17

- New Works belong directly to Modules and link affected Features. Workspace sync reparents legacy Feature-owned Works while preserving IDs, paths, and history.
- Planning guidance separates recorded decisions, implementation blockers, agent choices, and testing observations, with independent scope proceeding through implementation and owner feedback.
- Editing a Work's Plan preserves implementation and verification progress. Questions and testing notes can evolve without invalidating an implementation brief; changed instructions still require reconciliation.
- The reader distinguishes implementation blockers from observations for owner testing.

## 0.2.0 — 2026-10-13

- Compact agent entrypoint with the full installed reference and on-demand guide topics.
- Filtered record discovery, batched and conditional reads, section reads, and hash-only checks.
- Compact context manifests, deduplicated review output, and changes-only comparisons with full-output options retained.
- Hash-guarded section and exact-passage updates using the existing write, attribution, and approval rules.
- Truncated context includes the complete record manifest and an explicit full-content option.

### Fixed

- Section operations reject HTML outside fenced code to avoid unsafe section boundaries; exact-passage updates remain available.
- Compact context retains historical Plan evidence and unresolved discussions, including snapshots.
- The default guide command accepts shared options without interpreting them as a topic.

## 0.1.2 — 2026-10-12

### Changed

- Selection controls appear inline at the top of Discussion, without a Clear button.
- Documentation explains how to run the source checkout against a chosen workspace.
- Agent guides define a minimal Markdown convention for product records, with LF line endings and simple formatting for passage comments.

### Fixed

- Passage comments support formatted selections and retain readable quotes with exact Markdown source ranges. Existing comments remain compatible.
- Repeated passages stay outdated after edits when their original occurrence cannot be established.
- Code selections preserve nested indentation and handle inline newline padding, tabs, and Windows line endings.
- Passage mapping handles CRLF paragraphs, multiline inline code in blockquotes, and partially consumed indentation tabs in fenced blocks.

## 0.1.1 — 2026-10-12

### Changed

- Dropped Node.js 20 support; the minimum is now Node.js 22.12, with Node.js 24 LTS recommended.

- Refreshed the package README with a direct quick start, current installation instructions, and collapsible troubleshooting.
- Added contributor documentation, release guidance, and package keywords.
- Organized CLI help and made unknown commands and missing option values report actionable errors.

## 0.1.0

Initial public release.

- Repository-local product maps organized into modules and features.
- Work records with embedded plans, supporting analysis, and implementation briefs.
- Local browser reader with search, discussion threads, notifications, and retained version comparisons.
- Agent CLI for record creation, updates, review, handoff history, and completion evidence.
- Workspace initialization and managed guide synchronization.
- JavaScript library with TypeScript declarations.
