# Commands

Run the global `reduct` command from the application root, or pass `--repo PATH`. When developing Reduct itself, use `npm run cli --` from its checkout. Every mutation except `init` needs `--agent NAME`; `--reason TEXT` explains a change in the reader.

Read:

    reduct list --search "export" --type work
    reduct context WORK-ID --current
    reduct read WORK-ID --section "Plan" --format text
    reduct review list WORK-ID --status open --compact
    reduct compare WORK-ID --revision REV-ID --changes-only

Create and edit (any `--*-file` option accepts `-` for standard input):

    reduct create work --title "Repair export" --parent MODULE-ID --work-kind maintenance --agent "Planning agent"
    reduct patch WORK-ID --hash HASH --section "Plan" --body-file - --agent "Planning agent" <<'EOF'
    ### Requested change

    Customers see an estimated delivery date.
    EOF
    reduct write WORK-ID --hash HASH --body-file /tmp/work.md --agent "Planning agent" --reason "Clarified scope"
    reduct submit-review WORK-ID --hash HASH --agent "Planning agent"

Discussions (`resolve` posts the answer and marks the thread addressed):

    reduct review resolve REVIEW-ID --hash THREAD-HASH --body-file /tmp/answer.md --agent "Planning agent"
    reduct review reply REVIEW-ID --hash THREAD-HASH --body-file /tmp/reply.md --agent "Planning agent"

Lifecycle:

    reduct update-work WORK-ID --hash HASH --status in_progress --affected-features FEATURE-A,FEATURE-B --agent "Agent"
    reduct update-bug BUG-ID --hash HASH --status in_progress --agent "Agent"
    reduct complete WORK-ID --hash HASH --verification passed --features FEATURE-A,FEATURE-B --note "Documented the new export" --agent "Agent"

For a different explanation per Feature, use `--feature-updates-file PATH` with a JSON array of `{id, hash, reason}` covering every affected Feature.

Maintenance:

    reduct check
    reduct sync --agent "Planning agent"
    reduct snapshot WORK-ID --hash HASH --agent "Agent"
