# Implementation and completion procedure

For planned work, set the Work or Bug to `in_progress` when you start. Follow the Plan the owner copied and flag material conflicts with newer instructions or the code.

When delivery is done:

- Update affected Feature records to describe delivered behavior, creating a Feature for an undocumented capability when needed.
- In the Work, update Current status, record delivered changes and deviations under Implementation outcome, and record the checks you actually ran, with evidence, under Verification results. Put long dated detail under History.
- Run `complete` with the verification state and every affected Feature: `--features ID,ID --note TEXT` when one explanation covers them, or `--feature-updates-file` with a hash and reason per Feature. List only Features you actually reviewed.

Verification states: `passed` for successful executed checks, `pending` for outstanding ones (the Work stays awaiting verification), and `accepted_limitations` only with a direct owner instruction passed through `--owner-instruction-file`. `update-work --status completed` is rejected; use `complete`.

Completed Work hides from the default reader tree but keeps its documents and history.
