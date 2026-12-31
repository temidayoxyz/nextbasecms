# Contributing to Nextbase CMS

Start with the [workspace setup](README.md), [developer guide](docs/development.md) and [repository instructions](AGENTS.md). Use the Node and pnpm versions pinned by this checkout. Install dependencies from the root with `pnpm install --frozen-lockfile`. Keep preview databases separate from real content.

## Before making a change

1. Compare the [ledger](docs/project/TRANSFORMATION-LEDGER.md) with the current branch and working tree. Identify the relevant phase, existing work and open verification gaps.
2. Find the owning package and public contracts in the [architecture](docs/architecture.md). Check [compatibility](docs/project/COMPATIBILITY.md) before changing a public API or package name.
3. For an interface change, follow the [design standard](docs/design.md). Plan keyboard, responsive, theme and accessibility checks.
4. For bug reports, include reproduction steps, the commit, adapter, browser and expected result. Use this fork's issue tracker if available. Follow the [private reporting instructions](SECURITY.md) for sensitive findings.

## Verification and review

Run the closest relevant suite. For starter work, run `pnpm run check:website` and follow the [production verification steps](docs/testing.md). For behavioral changes, demonstrate the original failure and the corrected behavior. Document outstanding checks explicitly.

Keep each meaningful commit focused. Include the matching ledger entry, its phase index link and a `Ledger: NB-NNNN` trailer with the assigned number. Run `node scripts/check-nextbase-references.mjs` before committing and add `--history` after committing in a full clone. Review staged paths for generated secrets and unrelated changes.

On the original transformation branch, run `node scripts/check-nextbase-references.mjs --audit` after committing. This requires the original baseline in local history. It checks first-parent non-merge commits for missing trailers and duplicate IDs, including commits that a trailer-only search would miss. A clean count does not establish the quality or completeness of a phase.

The tooling below retains upstream package identifiers. The project has no independent registry release.

## AI Code Tool Compatibility

This project includes configuration files for AI-assisted development.

| Tool              | Context | Skills | Hooks | MCP |
| ----------------- | ------- | ------ | ----- | --- |
| Claude Code       | ✅      | ✅     | ✅    | ✅  |
| Cursor            | ✅      | ✅     | ✅    | ✅  |
| VS Code + Copilot | ⚠️      | ✅     | ❌    | ✅  |

Guidance lives in a single `AGENTS.md` at the repo root, read by Claude Code, Cursor, and Copilot. A single source avoids the duplicated context that arises when both `AGENTS.md` and `CLAUDE.md` hold content.

### Context

Commands, conventions, and PR rules that agents can't infer from the code. Located in `AGENTS.md`.

Without this, the AI won't know project conventions and may generate code that doesn't match the codebase conventions.

### Skills

Task-specific guidance (e.g., how to generate translations). Located in `.agents/skills/<name>/SKILL.md`.

Without this, you'll need to manually explain covered testing patterns and other workflows in each conversation.

### Hooks

Auto-format code on file write. Located in `.claude/hooks/`.

Without this, files will show eslint errors after AI edits. While lint-staged will fix them on commit, you may not want to commit yet during large edits. The AI may also waste time manually fixing automatically fixable eslint errors instead of moving on to the next task.

### MCP (Model Context Protocol)

External tool servers that extend AI capabilities. Located in `.cursor/mcp.json`, `.mcp.json` (for Claude Code) and `.vscode/mcp.json` (for VS Code).

This project includes:

- **Playwright MCP** - Interactive browser automation (navigate, click, fill forms, screenshots)

**Configuration flags explained:**

| Flag                                    | Purpose                                                                                                                                 |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `--caps=vision,verify,tracing,devtools` | Enables vision (screenshots), verification, tracing, and devtools capabilities                                                          |
| `--isolated`                            | Uses an isolated browser profile instead of system Chrome, avoiding enterprise policy restrictions that block DevTools remote debugging |
| `--headless`                            | Runs browser without visible UI for faster automation                                                                                   |

**Prerequisites:**

- The dev server must be running (`pnpm dev`) before using the Playwright MCP
- The AI will navigate to `localhost:3000` to interact with the app

Without MCP, the AI cannot interactively browse and test the running application. It would be limited to writing test code without being able to verify the UI directly.

### Code

Most new functionality should keep testing in mind. All top-level directories within the `test/` directory are for testing a specific category: `fields`, `collections`, etc.

If it makes sense to add your feature to an existing test directory, please do so.

A typical directory with `test/` will be structured like this:

```text
.
├── config.ts
├── int.spec.ts
├── e2e.spec.ts
└── nextbase-types.ts
```

- `config.ts` - This is the _granular_ Nextbase config for testing. It should be as lightweight as possible. Reference existing configs for an example
- `int.spec.ts` - This is the test file run by vitest. Any test file must have a `*int.spec.ts` suffix.
- `e2e.spec.ts` - This is the end-to-end test file that will load up the admin UI using the above config and run Playwright tests. These tests are typically only needed if a large change is being made to the Admin UI.
- `nextbase-types.ts` - Generated types from `config.ts`. Generate this file by running `pnpm dev:generate-types my-test-dir`. Replace `my-test-dir` with the name of your testing directory.

Each test directory is split up in this way specifically to reduce friction when creating tests and to add the ability to boot up Nextbase with that specific config.

The following command will start Nextbase with your config: `pnpm dev my-test-dir`. Example: `pnpm dev fields` for the test/`fields` test suite. This command will start up Nextbase using your config and refresh a test database on every restart. If you're using VS Code, the most common run configs are automatically added to your editor - you should be able to find them in your VS Code launch tab.

By default, nextbase will [automatically log you in](/docs/authentication/overview#auto-login) with the default credentials. To disable that, you can either pass in the --no-auto-login flag (example: `pnpm dev my-test-dir --no-auto-login`) or set the `NEXTBASE_PUBLIC_DISABLE_AUTO_LOGIN` environment variable to `false`.

The default credentials are `dev@nextbase.test` as E-Mail and `test` as password. These are used in the auto-login.

### Database Setup

First, copy the `.env.example` file to your `.env`.

Set `NEXTBASE_DATABASE` in your `.env` file to choose the database adapter:

- `mongodb` - MongoDB Community with vector search (mongot)
- `mongodb-atlas` - MongoDB Atlas Local (all-in-one container)
- `cosmosdb` - MongoDB with compatibility options for Cosmos DB
- `documentdb` - MongoDB with compatibility options for Document DB
- `firestore` - MongoDB with compatibility options for Firestore
- `postgres` - PostgreSQL with pgvector and PostGIS
- `postgres-custom-schema` - PostgreSQL with custom schema
- `postgres-uuid` - PostgreSQL with UUID primary keys
- `postgres-uuidv7` - PostgreSQL with UUID V7 primary keys
- `postgres-read-replica` - PostgreSQL with read replica
- `sqlite` - SQLite
- `sqlite-uuid` - SQLite with UUID primary keys
- `sqlite-uuidv7` - SQLite with UUID V7 primary keys
- `supabase` - Supabase (PostgreSQL)
- `d1` - D1 (SQLite)

Then use Docker to start your databases and storage emulators.

On MacOS, the easiest way to install Docker is to use brew. Simply run `brew install --cask docker`, open the docker desktop app, apply the recommended settings and you're good to go.

```bash
pnpm docker:start  # Clean + start all services (PostgreSQL, MongoDB, storage emulators) with fresh data
pnpm docker:clean  # Stop and remove all services
pnpm docker:test   # Test database connections
```

Every `docker:start` automatically removes old data and starts fresh, so you always get a clean environment.

All services are defined in a single `test/docker-compose.yml` using Docker Compose profiles (`postgres`, `mongodb`, `mongodb-atlas`, `storage`, `all`).

**Connection URLs:**

| Database            | URL                                                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| PostgreSQL          | `postgres://nextbase:nextbase@127.0.0.1:5433/nextbase`                                                       |
| MongoDB             | `mongodb://nextbase:nextbase@localhost:27018/nextbase?authSource=admin&directConnection=true&replicaSet=rs0` |
| MongoDB Atlas Local | `mongodb://localhost:27019/nextbase?directConnection=true&replicaSet=mongodb-atlas-local` (no auth)        |

SQLite databases don't require Docker — they're stored as files in the project.

### Development with Devcontainers

You can run the entire development environment inside a devcontainer.

**Prerequisites:**

- Docker or [OrbStack](https://orbstack.dev) (recommended on macOS for better performance)
- One of:
  - VS Code with the [Dev Containers extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers), or
  - The [`@devcontainers/cli`](https://github.com/devcontainers/cli)

**Start the container — pick one:**

- **VS Code:** Open the repo and click "Reopen in Container" when prompted (or run `Dev Containers: Reopen in Container` from the command palette).
- **CLI (any editor):** From the repo root, run `devcontainer up`, then `devcontainer exec zsh` for a shell. To attach an editor, point it at the running container - e.g. JetBrains "Dev Containers" plugin, Cursor / VS Code "Attach to Running Container", or just use the terminal.

**Then, inside the container:**

1. Run `pnpm docker:start` if you're not using sqlite
2. Run `pnpm dev <test suite name>`

The default `NEXTBASE_DATABASE` inside the devcontainer is `sqlite`, so the `pnpm docker:start` step is only needed when you switch to mongodb/postgres.

### Testing with your own database

If you wish to use your own MongoDB database for the `test` directory instead of using the docker database, add the following to your `.env` file:

```env
MONGODB_URL=mongodb://127.0.0.1/nextbasetests # Point this to your locally installed MongoDB database
POSTGRES_URL=postgres://127.0.0.1:5432/nextbasetests # Point this to your locally installed PostgreSQL database
```

### Running the e2e and int tests

You can run the entire test suite using `pnpm test`. If you wish to only run e2e tests, you can use `pnpm test:e2e`. If you wish to only run int tests, you can use `pnpm test:int`.

By default, `pnpm test:int` will only run int test against MongoDB. To run int tests against postgres, you can use `pnpm test:int:postgres`. You will have to have postgres installed on your system for this to work.

### Visual regression testing

Some e2e tests compare a screenshot of the UI against a committed baseline image instead of (or alongside) asserting on the DOM. These are opt-in: only tests tagged `@visual` run this way, and they live alongside normal e2e tests in the same `e2e.spec.ts` files rather than in a separate directory.

Use the `visual()` helper instead of `test()` — it applies the `@visual` tag for you, so there's nothing to remember:

```ts
import { expectScreenshot } from '../__helpers/e2e/expectScreenshot.js'
import { visual } from '../__helpers/e2e/visual.js'

visual('renders the posts list view', async () => {
  await page.goto(url.list)
  await expectScreenshot({ page, name: 'posts-list-view.png' })
})
```

Baselines are committed PNGs stored next to their spec file, at `__snapshots__/<spec-file>/<name>.png`.

Baselines must be generated or updated inside the pinned Playwright Docker image, never on a bare host. Font rendering differs enough between operating systems that a baseline captured on macOS or Windows will fail the comparison on CI even when nothing visually changed.

```bash
pnpm docker:start        # MongoDB, if not already running
pnpm test:visual         # run every suite that has an @visual-tagged test
pnpm test:visual:update  # accept intentional visual changes and regenerate baselines
```

Never commit a baseline PNG from any other source — a manual screenshot, a screenshot tool, an editor extension, an AI agent's screenshot capability, or a browser's own "save image" — even if it looks identical to you. Only a PNG written by the commands above is guaranteed to match what CI renders; anything else reads as a match locally and then fails every time on CI.

For a new `visual()` test with no baseline PNG yet, plain `pnpm test:visual` is enough — Playwright writes the missing baseline on that first run. Reach for `pnpm test:visual:update` only to accept changes to baselines that already exist, since it regenerates every baseline the run touches, not just the new one.

To view an interactive report comparing the actual, expected, and diff images for a suite, run `pnpm test:visual:preview <suite>`.

On a PR, CI only runs `@visual` tests when the diff could plausibly change rendered UI (styles, components, screenshots, or the fixture config the current `@visual` tests render). If the `visual-regression` CI job fails, reproduce and inspect the diff locally with the commands above — there is no CI-posted comment, so you'll need to run the tests yourself to see what changed.

### Pull Requests

For all Pull Requests, you should be extremely descriptive about both your problem and proposed solution. If there are any affected open or closed issues, please leave the issue number in your PR description.

All commits within a PR are squashed when merged, using the PR title as the commit message. For that reason, please use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for your PR titles.

Here are some examples:

- `feat: add new feature`
- `fix: fix bug`
- `docs: add documentation`
- `test: add/fix tests`
- `refactor: refactor code`
- `chore: anything that does not fit into the above categories`

If applicable, you must indicate the affected packages in parentheses to "scope" the changes. Changes to the nextbase chore package do not require scoping.

Here are some examples:

- `feat(ui): add new feature`
- `fix(richtext-lexical): fix bug`

If you are committing to [templates](./templates) or [examples](./examples), use the `chore` type with the proper scope, like this:

- `chore(templates): adds feature to template`
- `chore(examples): fixes bug in example`

### Allow edits from maintainers

When opening a PR from a fork, please leave **"Allow edits and access to secrets by maintainers"** enabled on the pull request (it is on by default in the GitHub UI). This lets the Nextbase team push small fixes — rebases, lint/format cleanup, minor adjustments — directly to your branch so the PR can land without an extra round trip.

If that permission is disabled and we need to push changes to move the PR forward, we may close your PR and re-open an equivalent branch directly in the Nextbase repository so the team can iterate on it.

## Previewing docs

Preview Markdown files in your editor. Check relative links from the file's own directory and verify example commands against this checkout. Upstream website publication is separate from local documentation changes.

## Internationalization (i18n)

If your PR adds a string to the UI, we need to make sure to translate it into all the languages ​​that Nextbase supports. To do that:

- Find the appropriate internationalization file for your package. These are typically located in `packages/translations/src/languages`, although some packages (e.g., richtext-lexical) have separate i18n files for each feature.
- Add the string to the English locale "en".
- Translate it to other languages. You can use the `translateNewKeys` script if you have an OpenAI API key in your `.env` (under `OPENAI_KEY`), or you can use ChatGPT or Google translate - whatever is easier for you. For nextbase core translations (in packages/translations) you can run the `translateNewKeys` script using `cd packages/translations && pnpm translateNewKeys`. For lexical translations, you can run it using `cd packages/richtext-lexical && pnpm translateNewKeys`. External contributors can skip this step and leave it to us.

To display translation strings in the UI, make sure to use the `t` utility of the `useTranslation` hook:

```ts
const { t } = useTranslation()
// ...
t('yourStringKey')
```
