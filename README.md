<div align="center">

# Reduct

**Product context, plans, and discussions, kept with your code.**

A local product workspace for developers working with AI agents.

[![npm version](https://img.shields.io/npm/v/%40arasucar%2Freduct)](https://www.npmjs.com/package/@arasucar/reduct)
[![Node.js](https://img.shields.io/node/v/%40arasucar%2Freduct)](https://www.npmjs.com/package/@arasucar/reduct)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/arasucar/reduct/blob/main/LICENSE)

[Quick start](#installation) · [Reader guide](#using-the-reader) · [Agent guides](#working-with-agents) · [Contributing](https://github.com/arasucar/reduct/blob/main/CONTRIBUTING.md)

</div>

## What it does

Reduct keeps your product map, change plans, and discussions in Markdown inside your repository. Read and review them in a local browser UI while your agents maintain the records alongside the code.

- **Map the product.** Organize existing capabilities into modules and features, with source references and explicit unknowns.
- **Plan changes.** Keep the requested change, its Plan, and decisions together in a Work record.
- **Discuss in context.** Comment on documents or selected passages and compare saved versions.
- **Hand off implementation.** Copy a settled Plan to an implementation agent, then keep the delivered outcome and verification results.

Install once and use across Swift/Xcode, JavaScript, Python, and other repositories. Your application needs no npm manifest or Reduct dependency. The UI runs locally; you give requests and handoffs directly to your agents.

## Installation

Requires **Node.js 22.12 or later** and npm. **Node.js 24 LTS is recommended.** See [npm's installation guide](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm/) if you need a runtime.

```sh
npm install --global @arasucar/reduct
reduct version
cd /path/to/your-app
reduct init
reduct ui
```

Initialization asks for confirmation before creating `.reduct/` and adding a marked section to your application's `AGENTS.md`. It preserves existing instructions and starts with an empty product map.

Open the URL printed by `reduct ui`, usually [http://127.0.0.1:4310](http://127.0.0.1:4310). Keep the terminal running; Ctrl+C stops the reader.

Then give your agent this request:

> Read `.reduct/agent/README.md` and `reduct guide mapping`, inspect this application, document its existing modules and features, and report mapping coverage and unknowns.

Use the full package name **`@arasucar/reduct`**; the unscoped `reduct` package is unrelated. The installed command is `reduct`. Global installation does not add dependencies to your application. For a specific version, use `npm install --global @arasucar/reduct@0.2.2`.

<details>
<summary>Installation troubleshooting</summary>

### Command not found

Open a new terminal, then check your active Node installation and global package location:

```sh
node --version
npm list --global --depth=0
npm prefix --global
```

Confirm `@arasucar/reduct` is installed. On macOS/Linux, npm's executable directory is the printed prefix followed by `/bin`; on Windows, it is the prefix itself. Ensure that directory is on your `PATH`. See [npm's installation locations](https://docs.npmjs.com/cli/configuring-npm/folders/).

A Node version manager usually configures this for you. Switching Node installations may require reinstalling Reduct. Agents must also check command availability in their own execution environment.

### Installation permissions

For an `EACCES` error, use a Node version manager or a user-owned global installation directory following [npm's permissions guidance](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally/).

</details>

## Initialize an application

From your application root:

```sh
cd /path/to/your-app
reduct init
```

The current directory becomes the workspace's application root. Use `--repo /absolute/path/to/application` when targeting another directory. In a monorepo, choose the intended application's root explicitly.

Before writing files, Reduct shows the resolved repository path, explains that it will create `.reduct/` and add a marked instruction section to the application's `AGENTS.md`, then asks:

```text
Continue? [y/N]
```

Only `y` or `yes` confirms. Enter, another answer, or end of input cancels without changing files. No agent information is required. Existing application instructions are retained. If `AGENTS.md` is a symlink, writing through it updates its target.

Initialize once per repository. Initialization starts with empty modules and refuses to overwrite an existing `.reduct/`. Ask your agent to [map your product](#map-your-product) to populate module and feature records. Initialization does not automatically inspect your code or dispatch an agent.

## Launch the reader

```sh
cd /path/to/your-app
reduct ui
```

Reduct starts a local reader server for that repository's `.reduct/` and prints its URL. Open it in your browser; the default is [http://127.0.0.1:4310](http://127.0.0.1:4310). Keep the terminal running while using the reader. Press Ctrl+C to stop it. You can launch the reader immediately after initialization and watch the map grow as your agent writes records.

If the port is occupied, choose another explicitly:

```sh
reduct ui --port 4311
```

For multiple applications, run separate reader processes with different ports and the correct repository paths. The current CLI does not automatically open the browser, reuse an existing server, or select an available port. Run it from the repository root, or pass `--repo`; it uses the current directory by default rather than searching parent directories for a workspace.

## Update or uninstall

Update the global installation, then restart running readers:

```sh
npm install --global @arasucar/reduct@latest
```

In each initialized repository, have your agent sync the bundled instructions:

```sh
reduct sync --repo . --agent "Planning agent"
```

Sync updates guides you have not customized and preserves local changes; review any skipped files. It also migrates records from older workspace formats without losing IDs, discussions, or saved versions. Implementation briefs and Analysis records from before 0.3.0 stay readable as archived, read-only records.

To remove the tool, run `npm uninstall --global @arasucar/reduct`. Each application's `.reduct/` records stay in place.

## Map your product

After initialization, give your agent this request:

> Read `.reduct/agent/README.md` and `reduct guide mapping`, inspect this application, document its existing modules and features, and report mapping coverage and unknowns.

The [mapping guide](https://github.com/arasucar/reduct/blob/main/docs/guide/mapping.md) covers discovery, record structure, and validation. Mapping documents what exists; it does not change application behavior.

## Using the reader

Browse the product map, read Features against the real app, and comment on documents or selected passages. Your agent answers in the thread. When a Work's Plan is settled, **Copy for implementation** copies it for your implementation agent, leaving out Open questions and other notes meant for you. If the Plan still has open questions or uncertain wording, the page lists them first.

The full [reader guide](https://github.com/arasucar/reduct/blob/main/docs/guide/reader.md) is also installed in each workspace at `.reduct/help/how-to-use.md`.

## Working with agents

Reduct gives agents a compact entry guide, `.reduct/agent/README.md`, and topic guides they load on demand with `reduct guide TOPIC`:

| Topic | Covers |
| --- | --- |
| [roles](https://github.com/arasucar/reduct/blob/main/docs/guide/roles.md) | Planning and implementation agents |
| [workflow](https://github.com/arasucar/reduct/blob/main/docs/guide/workflow.md) | Reading context, where content goes, Bugs, saved versions |
| [mapping](https://github.com/arasucar/reduct/blob/main/docs/guide/mapping.md) | The first product map |
| [planning-procedure](https://github.com/arasucar/reduct/blob/main/docs/guide/planning-procedure.md) | Writing and settling a Plan |
| [completion](https://github.com/arasucar/reduct/blob/main/docs/guide/completion.md) | Recording delivery and verification |
| [formatting](https://github.com/arasucar/reduct/blob/main/docs/guide/formatting.md) | The Markdown vocabulary records use |
| [commands](https://github.com/arasucar/reduct/blob/main/docs/guide/commands.md) | CLI examples |

`reduct guide reference` prints all of them. Reduct does not prescribe how agents collaborate with you; they follow your application's own `AGENTS.md`.

## Development and release

See [CONTRIBUTING.md](https://github.com/arasucar/reduct/blob/main/CONTRIBUTING.md) for the source layout, checks, and release procedure, and [CHANGELOG.md](https://github.com/arasucar/reduct/blob/main/CHANGELOG.md) for release notes.

```sh
npm ci
npm test
npm run build
npm run dev -- --repo /absolute/path/to/application --port 4311
```

`npm run cli -- COMMAND --repo PATH` runs the source CLI. Rebuild after UI changes; CLI changes apply on the next run. `npm run release:local` packs the current version into `releases/`.

### Use the JavaScript library

```sh
npm install @arasucar/reduct
```

```js
import { Store, serve } from '@arasucar/reduct';

const workspace = new Store('/path/to/application');
await serve(workspace, 4310);
```

The package also exports `init`, `syncWorkspace`, and `version`, with TypeScript declarations. Library `init` creates files without the CLI's confirmation prompt.

## License

[MIT](https://github.com/arasucar/reduct/blob/main/LICENSE).
