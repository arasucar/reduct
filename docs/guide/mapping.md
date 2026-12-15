# Initial product mapping

Use this when the owner asks for a first product map, for example: "Read `.reduct/agent/README.md` and `reduct guide mapping`, inspect this application, document its existing modules and features, and report mapping coverage and unknowns."

## Prepare

Work from the application root, where `.reduct/` lives. In a monorepo, use the application the owner named. If `.reduct/` already exists, run `reduct check --repo .` and extend the existing records instead of starting over. `reduct init` asks for confirmation; get the owner's answer before replying to it. Mapping documents the product; it does not change application behavior or create Work.

## Discover

Read the application's README, entrypoints, routes or screens, commands or API surface, domain models, storage, integrations, configuration and relevant tests. Follow real user journeys into the code. Skip dependencies, generated output and fixtures unless they explain a capability.

Group the product into stable domains in its users' language. A Module is a domain such as Orders or Settings; a Feature is a capability such as Order tracking. Do not turn every component, endpoint or directory into a Feature. Shared infrastructure belongs in a Module's constraints unless it is a product capability. For a large repository, map the main domains first and list what is still unexplored. If nothing is implemented yet, describe the evidenced purpose and leave the Feature map empty.

## Write

Search before creating, and let the CLI create records:

    reduct create module --title "Orders" --repo . --agent "Setup agent" --reason "Initial product mapping"
    reduct create feature --title "Order tracking" --parent MODULE-ID --repo . --agent "Setup agent"

Use the returned IDs; never infer them from titles. Replace template text with findings using `read` and `write --hash`.

- A Module explains its purpose, included capabilities, shared rules, boundaries and unknowns.
- A Feature explains who uses it and where they enter, current behavior and edge cases, dependencies, repository-relative source references with the inspected revision, and unknowns. Say whether a claim comes from running the app, from code, from tests or from inference.

Keep `.reduct/README.md` as the entrypoint: a short overview, links to Module records, the mapping scope and areas still to inspect. Do not add other Markdown files inside `.reduct/`.

## Finish

Run `reduct check --repo .` and fix errors. `check` validates structure, not accuracy, so also look for leftover template text, unsupported claims, duplicates and broken source references. Start `reduct ui` if the owner wants to browse the map. Report the workspace location, Modules and Features mapped, coverage and unknowns, checks run, and any blockers.
