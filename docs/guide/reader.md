# How to use Reduct

## Work with your agents

Use the reader to read documents and ask for clarification. Give requests and decisions directly to your agents; they maintain the records. When you have left comments, tell the agent the record ID or path. The reader does not start agents or edit documents.

## Find and read documents

Modules contain Features and Work. A Work lives in one Module and links the Features it affects; Bugs live under their Feature.

- **Search and tree**: navigate the product map.
- **Breadcrumb and file path**: see what you are reading and which version.
- **Details and History**: read the current document or compare saved versions.
- **Source references**: open the code locations behind a description.
- **Show closed work and bugs**: reveal completed, rejected and superseded items and archived records from earlier versions.

Reading history is kept in your browser and highlights changes since your last visit. Opening a document marks it as viewed; it does not approve anything.

## Ask for clarification

Select a passage and choose **Comment on selection**, or use **Add comment** for the whole document. The thread keeps the reviewed version and quoted passage even if the text changes later. Your agent answers and marks the thread addressed; **Ask a follow-up** reopens it. A comment does not authorize implementation.

Your profile uses the repository's Git identity when available.

## Hand off a change

Read the Plan on the Work or Bug page and give your decisions to the agent. When it is settled, **Copy for implementation** copies the Plan, minus Open questions, investigation notes and testing observations, together with the record path and affected Features. Paste it to your implementation agent; that is the authorization.

If the Plan still has open questions, template text or uncertain wording such as "maybe" or "TBD", the page shows a **Not settled yet** panel listing them. You can still copy.

After implementation, read the reported outcome, the checks that were actually run, and the updated Feature descriptions.

## Notifications and status

The bell lists decisions waiting for you, Plans ready for review, Plans with open questions, and unread agent replies.

| Status | What to do |
| --- | --- |
| Not yet analyzed / Partially documented | Ask for more mapping if needed |
| Documented | Compare with the app and comment on mismatches |
| Planning / Draft | Read the developing Plan |
| Awaiting your decision | Give the agent your answer |
| Ready for review | Review the Plan and comment |
| Ready for implementation | Copy the Plan to your implementation agent |
| In progress | Follow progress and test delivered changes |
| Awaiting verification | Review outstanding checks |
| Completed | Read the outcome and evidence |
| Rejected / Superseded | Kept for history |
| Archived | A record from an earlier Reduct version, read-only |
