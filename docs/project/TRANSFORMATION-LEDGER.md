# Nextbase CMS transformation ledger

Use this record alongside [design](../design.md) and [architecture](../architecture.md). Read the latest relevant entry and compare it with Git before resuming. Phase names reflect the project brief. An empty phase has no recorded evidence here.

## Phase index

| Phase | Scope | Latest record |
| --- | --- | --- |
| 0 | Discovery | [NB-0003](#nb-0003) · Discovery recorded |
| 1 | Identity and foundations | [NB-0113](#nb-0113) · CLI welcome and completion output |
| 2 | Core architecture | [NB-0056](#nb-0056) · Public API parity |
| 3 | Design system | [NB-0010](#nb-0010) · Responsive table density |
| 4 | Administration shell | [NB-0132](#nb-0132) · Publishing dashboard and responsive navigation |
| 5 | Content management | [NB-0055](#nb-0055) · Scoped bulk operations |
| 6 | WYSIWYG and editorial experience | [NB-0133](#nb-0133) · Nextbase Editor on Lexical |
| 7 | Media | [NB-0053](#nb-0053) · Upload collision and cleanup |
| 8 | Plugins | [NB-0077](#nb-0077) · Local plugin onboarding |
| 9 | Themes | [NB-0090](#nb-0090) · Starter navigation and metadata |
| 10 | Developer experience | [NB-0131](#nb-0131) · PostgreSQL starter defaults and workspace direction |
| 11 | Quality and security | [NB-0130](#nb-0130) · Live storage verification preflight |
| 12 | Final polish | [NB-0134](#nb-0134) · Independent main branch |

## Recording work

Append a dated entry for each phase opening, checkpoint and close, and for every meaningful commit. Update the index to the latest entry. Include features, fixes, refactors, migrations and changes to project standards. Preserve earlier evidence and append corrections.

Give each entry a unique heading like `NB-0002`. Include the ID in the corresponding commit body as `Ledger: NB-0002` so the entry and change can land together. Find the commit with `git log --fixed-strings --grep="Ledger: NB-0002"`. For existing commits, record their hashes directly. When squashing, retain the relevant IDs in the final message. Identify uncommitted work by its base revision and paths until committed.

Record the date, phase, status, objective, affected paths, decision and rationale, commit reference, checks and results, evidence links, remaining risks and next step. At phase close compare results with deliverables, list deferred items and link the relevant entries. Keep incomplete checks visible.

## NB-0001

2026-12-30 · Phase 0 · Project references established · Discovery remains open

- **Scope** — Root `AGENTS.md`, `docs/design.md`, `docs/architecture.md` and this ledger. Baseline `e2ef403`. Prepared as an uncommitted handoff.
- **Decision** — Keep one repository-wide entry point and separate visual standards, technical boundaries and execution history so future work can be reviewed against stable references.
- **Evidence** — Compared the package layout and shared spacing tokens with the proposed standards. Checked local Markdown links and phase coverage. Documentation only. No application tests run.
- **Remaining work** — A full implementation audit and visual validation remain open. No product phase is marked complete.

## NB-0002

2026-12-30 · Phase 0 · Inventory

**chore: map workspace dependencies and inherited branding**

Added `scripts/nextbase-inventory.mjs` for repeatable discovery. Running it at the reference baseline found 53 members, 167 distinct external runtime dependencies and 6,957 files containing the inherited name. No runtime cycles were reported. Peer and development edges need separate review. Next, document the risks and test baseline.

Previous commit — c3991bbd98f0429dcbd3600b982b39c16cdc7176 docs: establish permanent Nextbase CMS project references

## NB-0003

2026-12-30 · Phase 0 · Discovery recorded

**docs: record baseline failures, migration risks and delivery gates**

Completed the baseline inventory, ownership and feature map, branding classification, advisory review and roadmap. See [discovery](DISCOVERY.md), [identity](BRANDING-AUDIT.md), [security](../security.md), [tests](../testing.md) and [delivery gates](../roadmap.md). Core unit tests passed 1,899 of 1,908 twice. Production dependency audit reported 65 advisories. Checked local links. Missing compiled CLI output and platform-specific upload failures remain open. Begin identity work while investigating baseline failures.

Previous commit — 81e4334036b5ed235bee4e9e88a80af0157b62ea chore: map workspace dependencies and inherited branding

## NB-0004

2026-12-30 · Phase 1 · Identity assets

**feat: add original Nextbase vector identity and reproducible icon exports**

Opened Phase 1 with a shared path source for the mark and outlined wordmark. See [guidelines](../brand-guidelines.md). Rendered and inspected the horizontal artwork, read all ten PNG dimensions and verified ICO frame offsets and sizes. Next integrate default graphics without changing custom component contracts.

Previous commit — e5e6030db624890eb542f7f41e46263937bf6307 docs: record baseline failures, migration risks and delivery gates

## NB-0005

2026-12-30 · Phase 1 · Admin metadata

**feat: apply Nextbase CMS defaults to admin titles and social metadata**

Updated core product identity, config defaults, shared export, UI metadata and admin metadata docs. Preserve custom suffixes and incoming Open Graph overrides. Core dependency build passed eight tasks. First post-build CLI run failed two cases, then all 55 CLI, config and metadata tests passed with one worker. Next verify the fallback graphics.

Previous commit — b9c268a5fccc25a57bbddfb0c13d4ff69a4ec008 feat: add original Nextbase vector identity and reproducible icon exports

## NB-0006

2026-12-30 · Phase 1 · Default graphics

**feat(ui): replace fallback graphics, favicons and social preview artwork**

Kept public exports and custom graphics overrides. Generated the paired favicons and static share image from the same master. Rendered actual React graphics in Chromium at 320px in light and dark, ordinary and enhanced contrast. Checked visible paths and the accessible image name before and after. Full login and custom component integration still need browser coverage.

Previous commit — 1e626a9f3157b949ece5ef497d64b3f00185a865 feat: apply Nextbase CMS defaults to admin titles and social metadata

## NB-0007

2026-12-30 · Phase 1 · Reference checks

**ci: validate Nextbase references and ledger links in the lint job**

Added a dependency-free CI check and [migration rules](COMPATIBILITY.md). Local check validated three references, 13 phase rows and six prior entries. It validates existing trailers, without inferring which untagged changes are meaningful. Hosted CI remains unverified. Preserve inherited package names pending registry ownership verification.

Previous commit — f60506cd9d7529c8a6bb93c7bd339c52b0efd398 feat(ui): replace fallback graphics, favicons and social preview artwork

## NB-0008

2026-12-30 · Phase 1 · Windows test baseline

**test(nextbase): exercise upload protections with native Windows directory links**

Aligned file descriptor and temporary write expectations with the existing path contract and Node platform error. Used native directory junctions on Windows and retained Unix symlinks. The baseline failed five upload cases. Rerunning the four suites passed 74 of 75, including both directory escape checks. The remaining file symlink fixture requires Windows privileges and remains enabled. Identity foundations are in place. Registry and full browser validation remain release gates.

Previous commit — 43da1c3915de87c96ac66d08e58426469c991b57 ci: validate Nextbase references and ledger links in the lint job

## NB-0009

2026-12-30 · Phase 2 · Plugin prerequisites

**feat(nextbase): resolve plugin dependencies before configuration side effects**

Added typed prerequisite slugs to definePlugin and deterministic planning to buildConfig. Corrected storage initialization docs. See [configuration](../adr/0001-configuration.md) and [persistence](../adr/0002-persistence.md). Four new public contract cases failed on the old implementation. All eight tests passed afterward. Core TypeScript and affected source formatting passed. No database schema changed. Database integration coverage remains open.

Previous commit — 580dce568d5daa81c2ad2afd09676afaad4207cb test(nextbase): exercise upload protections with native Windows directory links

## NB-0010

2026-12-30 · Phase 3 · Responsive table density

**feat(ui): adapt collection table density to workspace width**

Documented the [component decision](../adr/0003-ui.md). Shared table styling now aligns linked and plain cells at 48px on narrow screens and 40px on desktop, with logical header alignment. Stylelint reported no issues. Chromium CSS fixtures confirmed both heights and themed headers across document and shadow roots at 390px and 1280px in both themes with enhanced contrast on and off. Real data and keyboard checks remain open.

Previous commit — ac2d65fe011c802ef7564a804eb9de7780a62177 feat(nextbase): resolve plugin dependencies before configuration side effects

## NB-0011

2026-12-30 · Phase 4 · Navigation shell

**feat(ui): give the admin a dark branded sidebar and anchored account menu**

Integrated the configured logo, scoped dark tokens and a footer slot in the default navigation. Kept the embedded header and footer hidden. Stylelint passed. Rebuilt core declarations after a stale export error, then UI TypeScript passed. Tested the SQLite community dashboard at 1460px. After hydration, Enter closed the sidebar and returned focus to Open Menu. Enter reopened it and selecting Posts produced one current link. Responsive and custom component checks remain.

Previous commit — 9998091d502627efe6cad9586d8a330108587bec feat(ui): adapt collection table density to workspace width

## NB-0012

2026-12-30 · Phase 4 · Command palette

**feat(ui): expose permission-aware commands and dashboard navigation in the sidebar**

Added a translated command trigger, dashboard link and decorative icons based on entity configuration. Reused the permission-aware actions. UI typecheck and Stylelint passed. Chromium verified filtering to Posts, Escape focus return, Enter navigation and closing the 390px menu on selection. A local demo was decoded and checked. No media uploaded. Notification and cross-role coverage remain open.

Previous commit — 6bf0fb583e82fa0fd921860b5dc761ff57226711 feat(ui): give the admin a dark branded sidebar and anchored account menu

## NB-0013

2026-12-30 · Phase 5 · Editorial lists

**feat(templates): expose publishing state and taxonomy in website collection lists**

Added title and slug search, publishing metadata and relationship columns to the website starter. Loaded the real sanitized configuration and verified that every configured search field and default column resolves in its collection. Formatting passed. See [editor workflow](EDITORIAL-WORKFLOW.md). Existing user preferences still apply. Full bulk action coverage remains open.

Previous commit — e6ca80bbc5af2c2d8bbe92515ce3496e5b35c346 feat(ui): expose permission-aware commands and dashboard navigation in the sidebar

## NB-0014

2026-12-30 · Phase 5 · Starter build dependencies

**build: make UI, Next and Lexical compiler pipelines portable on Windows**

The website dependency build failed because Windows could not run rm. Switched cleanup to existing rimraf and output moves to Node renameSync. Built 20 dependency tasks successfully with nine cached. Node 25 is outside the pinned engine range and Lexical reported invalid CSS nesting warnings. A site production build is still required.

Previous commit — 3884798c1f920f8f2ad9cd6d19a1248bfc2ddc3c feat(templates): expose publishing state and taxonomy in website collection lists

## NB-0015

2026-12-30 · Phase 6 · First publication

**fix(templates): date pages on first publication and preserve later edits**

Changed the website page hook to use document status and original data instead of request-body presence. Added coverage to the starter integration suite. An isolated SQLite Local API run failed before the fix because publication left a null date. Afterward draft, publish, edit and explicit date assertions passed. MongoDB binary download is pending. The full starter type check reports workspace and Next.js type conflicts.

Previous commit — 75719ce6d7501bedb397c2bfb701202571e8772b build: make UI, Next and Lexical compiler pipelines portable on Windows

## NB-0016

2026-12-30 · Phase 6 · Shared selector fix

**fix(ui): use a valid CSS selector for the multi-value removal icon**

The UI, Next and editor builds all reported invalid Sass nesting in the shared React Select stylesheet. Replaced the invalid nested selector with the actual icon class. Chromium measured static positioning before and relative positioning after the change. Hover opacity stayed at 0.5. Stylelint passed. Recheck the combined build for remaining warnings.

Previous commit — 6eccf0d2901ed412158f2def7e11705acf411bf7 fix(templates): date pages on first publication and preserve later edits

## NB-0017

2026-12-30 · Phase 6 · Structured post editing

**feat(templates): enable lists, quotes, tables and inline formatting in posts**

Retained Lexical per [editor decision](../adr/0004-editor.md). Generated types and admin import map with the website CLI. Ran the website collections on in-memory SQLite. Draft, publication and later edit passed. Saved a published post and verified paragraph, quote, list and table nodes through a public read. Full visual editor, restore and scheduling coverage remain open.

Previous commit — 0d6c1bc1a9a03d6e7f83f715ee3857019ebea9c0 fix(ui): use a valid CSS selector for the multi-value removal icon

## NB-0018

2026-12-30 · Phase 7 · Media workflow

**feat(templates): search media metadata and render native audio and video controls**

Verified configured media columns and search fields against the sanitized website config. Uploaded a 512px brand PNG to isolated local storage with SQLite, verified metadata and deleted it with no files remaining. Server-rendered audio and video blocks retained their source URL and supplied labels, controls and metadata preload without autoplay. Browser playback, timed captions, remote storage and bulk handling remain open.

Previous commit — 660e328cf43d650286daa429e6e884da87b487a8 feat(templates): enable lists, quotes, tables and inline formatting in posts

## NB-0019

2026-12-30 · Phase 8 · Recent content plugin

**feat(templates): register recent posts and pages through a typed dashboard plugin**

Added [plugin contract and trust guidance](../plugin-architecture.md) and an enabled starter example. Real sanitized config returned both selected query widgets. Reapplying the plugin with duplicate and missing targets added none. Repeated SQLite upload cleanup, publishing and rich text round-trip successfully. Replaying the original publication hook in the full starter failed as expected. MongoDB download ended with ECONNRESET. Role-specific widget rendering remains unverified.

Previous commit — 6aa512b7dcf86eafda22c777a139e58fe91615a2 feat(templates): search media metadata and render native audio and video controls

## NB-0020

2026-12-30 · Phase 9 · Public themes

**feat(templates): register Studio and Journal website themes with draft preview**

Added the [public theme registry](../themes.md), draft-only selection and readable fallback when theme initialization is blocked. Four selection cases covered unknown keys, prototype names, draft and live behavior. Chromium CSS fixtures verified both typography choices and initial visibility. Full Next preview navigation and site build remain open.

Previous commit — 926c0526be1135bc81cae91fce29856e17834cff feat(templates): register recent posts and pages through a typed dashboard plugin

## NB-0021

2026-12-30 · Phase 9 · Dependency remediation

**build: update starter and workspace dependencies flagged by the production audit**

Updated Vite, tar and DOMPurify and generated the pnpm lockfile. Frozen install with lifecycle scripts disabled passed. Production audit fell from 65 advisories to 18, none high or critical. Full audit still reported three critical and 35 high in development tooling. See [security report](../security.md). This is a cross-phase remediation checkpoint, not release clearance.

Previous commit — ebae35d03f8bc0f14fefce064b6787ae5c551a86 feat(templates): register Studio and Journal website themes with draft preview

## NB-0022

2026-12-30 · Phase 11 · Development dependency remediation

**build: patch database test tooling and vulnerable development dependencies**

Updated the development graph and recorded the repeat audits in docs/security.md. Frozen install and MongoDB adapter type check passed. No critical findings remain in the full graph, 29 high remain. Core suite rerun in progress. MongoDB binary verification remains open.

Previous commit — 56b8fe22f28e35cf9d0877a4cbd2482b938c7140 build: update starter and workspace dependencies flagged by the production audit

## NB-0023

2026-12-30 · Phase 10 · Nextbase CLI alias

**feat(nextbase): expose nextbase alongside the legacy cli**

Both executables share the same runtime and registration. Checked both help screens against a temporary config and the installed nextbase command against the website. The core run passed 1,907 tests and failed four CLI timeouts and one Windows symlink EPERM. All 20 CLI tests passed on a separate run with a 30s test timeout. The symlink test remains enabled and unresolved.

Previous commit — 028777bc8911d8e715751e9568d2b9b965c33d4c build: patch database test tooling and vulnerable development dependencies

## NB-0024

2026-12-30 · Phase 9 · Website identity

**feat(templates): share site identity across metadata and starter artwork**

Added NEXT_PUBLIC_SITE_NAME and local artwork to the website. Regenerated assets and verified SSR logo alt text, seed metadata, page titles, explicit SEO overrides, fallback images and external media URLs. Custom titles stay intact. See [themes](../themes.md).

Previous commit — d7654daa58d9e37ff6c9c947a7f7880b66d33524 feat(nextbase): expose nextbase alongside the legacy cli

## NB-0025

2026-12-30 · Phase 10 · Local website scaffolding

**feat: scaffold private nextbase sites against the local workspace**

Added pnpm run create:nextbase and marked the Nextbase CLI executable for Unix. In a separate checkout with Node 24.22.3, created a private site, verified three unique secrets and Git exclusion, and rejected path traversal and an existing destination. Dependency installation is tracked separately. See [CLI](../configuration/cli.mdx).

Previous commit — 497c3bf3b949a2d1df19e1384a5fa0c649cfc567 feat(templates): share site identity across metadata and starter artwork

## NB-0026

2026-12-30 · Phase 10 · Unix executable verification

**fix(nextbase): preserve executable permissions for the nextbase command**

Correction to NB-0025. Git on Windows left the executable bit staged after the path-limited commit. Compared both launchers in the index and committed mode 100755. The CLI help checks in NB-0023 cover their runtime behavior.

Previous commit — 8c5c29b51ac6aad525b267998d752c00f2ad1d3e feat: scaffold private nextbase sites against the local workspace

## NB-0027

2026-12-30 · Phase 11 · Local preview binding

**feat: support a loopback-only next development server**

Added an optional bind host to the Next test harness. Verified loopback port 3179 with Node 24, HTTP 200, first-user registration and the signed-in community dashboard in the visible browser. Tested the final options form with an ephemeral listener. [Local preview instructions](../testing.md) describe the isolated setup. The website starter is a separate application.

Previous commit — e83a97f0c964973935bd3362dfea9cf8da4ad70e fix(nextbase): preserve executable permissions for the nextbase command

## NB-0028

2026-12-30 · Phase 11 · Safe sample initialization

**fix(templates): protect existing content and remove the fixed demo login**

Restricted sample setup to opt-in development sites, kept user access checks, removed deletion and used local images. On Node 24 with SQLite, a populated draft blocked setup. An empty site produced two pages, three posts, four media files, six categories, one form and only the original user. A repeat was rejected. See [security notes](../security.md). Concurrent initialization and atomic recovery across storage remain open.

Previous commit — bcaabb66c85f0f41c61a40ba066dcffbd201de05 feat: support a loopback-only next development server

## NB-0029

2026-12-30 · Phase 12 · First page onboarding

**feat(templates): guide editors through publishing their first homepage**

Replaced inherited deployment assumptions with an editor checklist and development-only sample action. Tested actual React components in jsdom with controlled HTTP responses. Production and opt-out hid the button. Pending, duplicate prevention, completion, conflict and error announcements passed. Browser and assistive technology checks remain open. The [starter guide](../../templates/website/README.md#seed) documents the opt-in.

Previous commit — f553464890f6280aa68fb522a6a60cc81730b568 fix(templates): protect existing content and remove the fixed demo login

## NB-0030

2026-12-30 · Phase 11 · Repeatable SQLite verification

**test: verify website initialization with isolated sqlite storage**

Added pnpm run check:website and [instructions](../testing.md). The command passed under Node 24.22.3, covering anonymous refusal, authenticated setup, counts, repeat refusal and disposal. The script loads the real website but uses temporary files and an in-memory adapter. MongoDB and HTTP behavior require separate checks.

Previous commit — d6b0d2583b74c1872439661af49dc1d966847f99 feat(templates): guide editors through publishing their first homepage

## NB-0031

2026-12-30 · Phase 10 · Project quick start

**docs: introduce nextbase setup and separate the two preview workflows**

Replaced inherited service badges and upstream setup with local artwork, prerequisites, website setup, preview guidance and a direct MIT attribution. Verified 13 local links and retained the original license. The generated site installation is in progress in a temporary checkout.

Previous commit — 204c4086752ad88ce86896bb37e97e5409fce353 test: verify website initialization with isolated sqlite storage

## NB-0032

2026-12-30 · Phase 6 · Editorial access and restore

**test: exercise draft isolation and restoration with a real website editor**

Extended the website check across public and authenticated Local API contexts. Anonymous creation returned 403, a new draft stayed private, publication made it visible and a new draft left the published title intact. Restoring the published revision recovered the original title and timestamp. All checks passed on SQLite. REST, GraphQL and browser equivalents remain separate gates.

Previous commit — d4f32d26bb27914083ed540e81b9270c106fcd44 docs: introduce nextbase setup and separate the two preview workflows

## NB-0033

2026-12-30 · Phase 10 · Developer guide

**docs: map website extension points and demonstrate a private collection**

Added [starter development guidance](../development.md) for collection registration, type generation, access checks and request-aware API calls. Verified 22 local references in the guide and 14 in README. The example is illustrative and has not been deployed. Generated projects still depend on the workspace.

Previous commit — d377f1d789fa440dc6b1318087f6a6dca4ad5812 test: exercise draft isolation and restoration with a real website editor

## NB-0034

2026-12-30 · Phase 6 · Authenticated preview rendering

**fix(templates): enforce editor access throughout draft preview**

Validated local preview destinations and nonempty configuration. Pages and posts share request-scoped editor lookup and enforce access for each query. Simulated Next.js contexts verified public reads, missing user, successful redirection, sign-out and invalid destinations. NB-0032 covers real SQLite access. Full HTTP preview navigation remains unverified. See [editor guidance](EDITORIAL-WORKFLOW.md).

Previous commit — 12376bc61adaf627d488bdce11a1b7aea2e6541a docs: map website extension points and demonstrate a private collection

## NB-0035

2026-12-30 · Phase 10 · Website operator guide

**docs(templates): align starter onboarding with nextbase configuration**

Updated the generated site handbook, configuration table, publication walkthrough, storage, migration and recovery guidance. Replaced reusable secret placeholders with empty settings. Checked dev, build, start and test script names against the site manifest. Deployments and database restores remain unverified.

Previous commit — ab90ee94ac89cc9f75ca16363f7f3d0f3f3a4bbb fix(templates): enforce editor access throughout draft preview

## NB-0036

2026-12-30 · Phase 11 · Visitor permissions

**fix(templates): enforce visitor permissions for public content and caches**

Public search, archive, document, navigation and redirect queries now explicitly apply anonymous access. Isolated website checks returned public content, both navigation globals and search, allowed redirects and denied the user collection with 403. The preview route also passed rejection checks with actual imported modules. Server-rendered cache invalidation still needs a production test.

Previous commit — e1a87e2310ee4831390a5ac07df34e8a6cb65573 docs(templates): align starter onboarding with nextbase configuration

## NB-0037

2026-12-30 · Phase 10 · Fresh checkout launcher

**fix(nextbase): load cli sources before the initial workspace build**

Installed the scaffold in a separate checkout on Node 24 with pnpm 11.28.6 and lifecycle scripts disabled. Installation completed in 20m 14s. Help failed with a missing dist/cli/index.js before this change. After copying just bin.js into the same unbuilt checkout, pnpm exec nextbase --help returned 0 and listed the registered commands. Compiled output remains preferred. See [CLI](../configuration/cli.mdx).

Previous commit — 41d5bd9a06c88ad35e70c775698e0d50d25768d9 fix(templates): enforce visitor permissions for public content and caches

## NB-0038

2026-12-30 · Phase 8 · Dashboard collection types

**fix(templates): restrict recent content to generated query widget collections**

Consumer type-checking rejected the broad CollectionSlug option because system collections are unavailable to collection-query. Derived plugin targets from the generated widget contract. The error went away with the same compiler and the full declaration-based starter check passed. No stored plugin data changed.

Previous commit — 88063e5880ebe01df8279a85e5359c0af0a4ba14 fix(nextbase): load cli sources before the initial workspace build

## NB-0039

2026-12-30 · Phase 11 · Starter declaration check

**build: check starter types against the compiled workspace contracts**

Derived Next config from the integration peer instead of a second Next.js identity. Added a temporary consuming project that resolves built public exports and uses the installed site compiler. The strict consumer check passed after NB-0038 and wildcard resolution. The separate source check was stopped at 7.9 GB with less than 1 GB free. Its previous failures remain open. See [test scopes](../testing.md).

Previous commit — 0dd172f04fe660598d07335c67a08fa3e6339a91 fix(templates): restrict recent content to generated query widget collections

## NB-0040

2026-12-30 · Phase 10 · Database selection

**feat: scaffold sqlite and postgres sites using the existing adapter transforms**

Added --db selection while retaining MongoDB as default. Generated two sites in the separate checkout. Verified SQL adapter calls, matching workspace packages, rejection of unsupported options, ignored secrets, SQLite files and sidecars. Installation completed with peer warnings. SQLite types and import map succeeded and numeric IDs were confirmed. PostgreSQL service behavior remains untested.

Previous commit — 77613fbaa569346363de8eb81dad3c7d327d5c43 build: check starter types against the compiled workspace contracts

## NB-0041

2026-12-30 · Phase 11 · Search indexing performance

**perf(templates): batch category lookups during search indexing**

Grouped missing category IDs into one access-controlled lookup and kept editor order. A mixed fixture with two unique unresolved IDs and a duplicate made three reads before the change and one after. Fully populated inputs made none. The declaration check and isolated website suite passed.

Previous commit — 55394d5ef23be94375e59e284e56e9bbe039bc65 feat: scaffold sqlite and postgres sites using the existing adapter transforms

## NB-0042

2026-12-30 · Phase 6 · Published URL invalidation

**fix(templates): invalidate previous slugs and post archives after publishing**

A published homepage rename invalidated only the destination in the old hook. With simulated Next cache calls both content types now invalidate old and new paths, deduplicate unchanged slugs and respect disabled revalidation. Edit, unpublish, delete and type checks passed. Check deployed cache behavior separately. See [editor guidance](EDITORIAL-WORKFLOW.md).

Previous commit — 6cd9d8cf40edc62e66c84b222c7c96fff08d0fd6 perf(templates): batch category lookups during search indexing

## NB-0043

2026-12-30 · Phase 5 · Redirect relationship resolution

**fix(templates): resolve redirect targets by document id and public slug**

Cached redirect rows now use depth zero, resolving only the selected target under visitor access. Previously a numeric post reference produced the archive path. Controlled rendering checks now cover SQL and string IDs, missing targets, homepage normalization, encoded slugs, custom URLs and direct self-references. Consumer type checking passed.

Previous commit — 840954a1b639406accc5f3a0066f0b76a38b71b1 fix(templates): invalidate previous slugs and post archives after publishing

## NB-0044

2026-12-30 · Phase 5 · Redirect cache lifecycle

**fix(templates): invalidate redirects after deletion and remove stale rebuild guidance**

The original website configuration failed the delete-hook check. The updated sanitized configuration registered change and delete handlers and preserved disabled revalidation. Consumer types passed. Regenerated the site types and import map. Only the obsolete instruction comment changed in generated output.

Previous commit — 4638a6bfa14af083b94ab18317960397ed0ed8db fix(templates): resolve redirect targets by document id and public slug

## NB-0045

2026-12-30 · Phase 11 · Ledger consistency

**ci: verify current phase links and reconcile local ledger history**

Default validation now rejects stale phase rows. Optional --history verifies the reverse mapping from every ledger entry to local commit bodies. Matched all 44 prior entries and rejected an in-memory fixture pointing Discovery at an earlier entry. The strict check needs full transformation history and runs after commit.

Previous commit — 5191e2af4dc9b38ecd6c496f6bb9f7c0f15895c7 fix(templates): invalidate redirects after deletion and remove stale rebuild guidance

## NB-0046

2026-12-30 · Phase 11 · Usage reporting consent

**fix(nextbase): make upstream telemetry opt-in and respect deployment overrides**

The core default previously enabled upstream startup events. The website now also opts out explicitly for compatibility with older package builds. With fetch stubbed, the omitted setting failed the expected-off assertion before the change. Node 24 then passed omitted, false, true and forced-off checks. Existing explicit opt-ins remain effective unless disabled by environment. Prior delivery was not audited.

Previous commit — a4a6cbfcb491097cafb4d7f4d1bcb3d6257649ba ci: verify current phase links and reconcile local ledger history

## NB-0047

2026-12-30 · Phase 12 · Instrumentation resolution

**fix: resolve the optional sentry config in turbopack builds**

The generated SQLite site picked up the root instrumentation module. Turbopack failed on the explicit .js extension for the TypeScript config. With an extensionless import the production compiler completed in 21.5 seconds using staged package exports. The existing DSN and runtime guards remain. No events were deliberately sent and the DSN-enabled branch is unverified. Type and rendering stages remain separate checks.

Previous commit — bbe10283a773db0ab3efd3878a79710ee73f6ced fix(nextbase): make upstream telemetry opt-in and respect deployment overrides

## NB-0048

2026-12-30 · Phase 10 · Workspace build discovery

**fix(templates): resolve linked packages and the workspace typescript compiler**

Removed the starter-only Turbopack root that hid the workspace Next installation. Use the TypeScript compiler API because the installed compatibility package exposes tsc6. Production compilation reached strict type checking in the SQLite scaffold with staged release exports. Direct TS source imports still fail in Turbopack. The Node 24 website check passed seeding, access, publishing and restoration after these configuration changes.

Previous commit — 9208a24420d24b46f974bf525554400728f36675 fix: resolve the optional sentry config in turbopack builds

## NB-0049

2026-12-31 · Phase 12 · Preview changelog

**docs: summarize editor changes and migration steps for the development preview**

Added [unreleased notes](../../CHANGELOG.md) for editors and developers covering the CLI, publishing, media, themes, permissions, telemetry and compatibility. All six local links resolved. The generated SQLite production build passed with staged package outputs, while direct-source builds, adapter coverage and outstanding advisories remain release concerns. No packages were published.

Previous commit — 5c8f886ca76e232f9c965254a84e8b0b594f65ff fix(templates): resolve linked packages and the workspace typescript compiler

## NB-0050

2026-12-31 · Phase 10 · Isolated package staging

**build: stage compiled website dependencies in a separate local checkout**

Added a [staging workflow](../testing.md#production-website-verification) that preflights package entry points and copies release exports into a disposable Git clone. Verified SQLite and PostgreSQL entry points, then staged 17 packages for SQLite. The equivalent manual setup passed the SQLite production build after generating missing adapter declarations. The fresh script-created clone was checked through staging only. Existing outputs must be rebuilt after source changes.

Previous commit — 33fc59a94f11325fa54606eca0c5c23c102e1d60 docs: summarize editor changes and migration steps for the development preview

## NB-0051

2026-12-31 · Phase 11 · Production HTTP verification

**test: exercise public and restricted routes in the built website**

On Node 24 the staged SQLite site compiled in 6.8 seconds, passed TypeScript in 15.9 seconds, generated 12 static pages and emitted a sitemap. All ten loopback smoke checks passed twice, including anonymous user and preview denials. Empty page results require the separate seeded publication check. Four tracing warnings remain in dynamic config, migration and telemetry paths. The build used earlier core artifacts with explicit website telemetry opt-out.

Previous commit — 7424d5043b9225f3710cc296e1cdfc04f1261db8 build: stage compiled website dependencies in a separate local checkout

## NB-0052

2026-12-31 · Phase 7 · Library access verification

**test: verify media permissions and metadata persistence on sqlite**

The disposable website check passed with a seeded image. Anonymous update and deletion both returned 403. The authenticated editor changed alt text, a visitor read it back and the filename and on-disk byte count stayed unchanged. External storage providers and browser uploads remain unverified.

Previous commit — fbed4dbf292ab9a58754be3875e6938aac0879b1 test: exercise public and restricted routes in the built website

## NB-0053

2026-12-31 · Phase 7 · Upload collision and cleanup

**test: verify duplicate media uploads preserve the existing library**

The SQLite starter rejected anonymous creation, stored a second authenticated upload under a distinct filename and removed that copy without changing the prior upload directory listing. The original byte count remained intact. Tested local storage through the Local API with pnpm run check:website.

Previous commit — a847f3a50373f45d1683f637bdd1d40413f29c78 test: verify media permissions and metadata persistence on sqlite

## NB-0054

2026-12-31 · Phase 5 · Taxonomy and search synchronization

**test: check ordered taxonomy changes against the public search index**

The seeded SQLite starter preserved reversed category order in both the public post and the search document, then removed both index rows after deselection. pnpm run check:website passed. Each edit uses a fresh Local API request with editor identity and access enforcement. Reusing a request across restoration and unrelated post edits triggered required-field validation and remains under investigation.

Previous commit — 13442c5e9cdee001f9a57d45becc7e9d1c23aaee test: verify duplicate media uploads preserve the existing library

## NB-0055

2026-12-31 · Phase 5 · Scoped bulk operations

**test: exercise selected page edits deletion and pagination under access control**

The disposable SQLite suite denied an anonymous bulk edit, limited the authenticated update and deletion to one selected page, verified distinct sorted result pages and preserved both other records. Updated [verification guidance](../testing.md) with current fixture coverage and the Node 24 core rerun. 1,911 of 1,912 core tests passed with one EPERM during file symlink creation. The test remains enabled.

Previous commit — 124b197a222bfe55f2aa2951275acabec9dc61f7 test: check ordered taxonomy changes against the public search index

## NB-0056

2026-12-31 · Phase 2 · Public API parity

**test: compare rest and graphql page visibility and user privacy**

The built SQLite site returned matching anonymous page totals across REST and GraphQL. The GraphQL users query returned an access error without user data, matching the REST denial. A fresh installation has zero pages, so this check alone cannot prove publication filtering. Follow up with populated content.

Previous commit — b20bd1f916400b65a4d5e7e1637eed158da7b649 test: exercise selected page edits deletion and pagination under access control

## NB-0057

2026-12-31 · Phase 9 · Sitemap deployment origins

**fix(templates): use absolute deployment urls in sitemap and robots output**

Static generation previously returned a bare hostname for a deployment without NEXT_PUBLIC_SERVER_URL. Both dynamic sitemap routes now use the website URL utility. The static generator follows the same priority. Verified the previously failing deployment case, explicit custom URL with trailing slash and localhost fallback, including both robots links. Dynamic routes still need a rebuild.

Previous commit — cc54a2cb30efb76200e97faefc7083ea295dd1ab test: compare rest and graphql page visibility and user privacy

## NB-0058

2026-12-31 · Phase 9 · Document sharing URLs

**fix(templates): identify individual posts and pages in social metadata**

The previous metadata helper treated string slugs as missing and returned the root URL for every document. The post route now supplies its collection. Canonical and Open Graph URLs match for a standard page, the homepage, a post named home and a post with escaped characters. Reproduced the incorrect root before changing the helper. Site build verification follows.

Previous commit — 40a41492aeda6bee2a1ec2a8b9902eff3ffe14a1 fix(templates): use absolute deployment urls in sitemap and robots output

## NB-0059

2026-12-31 · Phase 9 · Dataset cache isolation

**fix(templates): isolate website caches by origin dataset and relationship depth**

The populated production check failed because the sitemap reused the empty database result. Cache keys for sitemaps, globals and redirects now include origin and a public dataset namespace. Global depth also varies the key. Scaffolds use the site name. After rebuilding with declarations, all 13 static pages generated. Switched the loopback server from the populated namespace to the empty one and back. Both sitemaps matched their data. The [publication fixture](../testing.md#publication-fixture) verified REST and GraphQL totals, canonical and Open Graph paths, a 200 for published content and a 404 for drafts. Operators must change namespace and rebuild after replacing a dataset.

Previous commit — ca422eca7efa3a9450b261dc533a8bac8769e609 fix(templates): identify individual posts and pages in social metadata

## NB-0060

2026-12-31 · Phase 6 · Homepage preview destination

**fix(templates): share canonical document paths with editor previews**

Reproduced /home instead of / in the homepage preview generator. Page and post frontend links, metadata and previews now share documentPath. Invalid slugs and missing secrets produce no preview link. Verified root, posts named home, reserved characters, invalid inputs and missing secrets on Node 24. The strict starter consumer type check passed.

Previous commit — b3c6323ebeb7522cb38e69f9c56441e97f1f8379 fix(templates): isolate website caches by origin dataset and relationship depth

## NB-0061

2026-12-31 · Phase 6 · Encoded path invalidation

**fix(templates): invalidate the public url for slugs with reserved characters**

A slug containing spaces and an ampersand previously invalidated a raw path that differed from the public URL. Both change hooks now share a deduplicated published-path set and deletion uses the same path encoder. With Next cache calls captured, renaming, editing, unpublishing, deleting and disabling revalidation passed for both pages and posts. Missing slugs now skip invalidation.

Previous commit — 5ecf3ba74ebe021bf349a9689a84037407c03bad fix(templates): share canonical document paths with editor previews

## NB-0062

2026-12-31 · Phase 9 · Sitemap slug validation

**fix(templates): emit canonical encoded paths in both dynamic sitemaps**

Sitemap generation returned raw ampersands and dot segments for supplied slug fixtures. Both dynamic routes now encode valid destinations with the shared document helper and omit invalid entries. Captured page and post results passed root, reserved-character, missing and dot segment cases under anonymous read access. Production recheck follows.

Previous commit — d87d7b8c13209e3909f5e71094fbfea6031ea006 fix(templates): invalidate the public url for slugs with reserved characters

## NB-0063

2026-12-31 · Phase 8 · Optional recent content widgets

**feat(templates): support disabling recent widgets and skip untimestamped collections**

A disabled factory previously appended widgets and generated unusable updatedAt sorts for collections without timestamps. The example now respects enabled, skips unsupported targets and returns unchanged configuration when nothing is added. Checked disabled, duplicate, unknown, untimestamped and callback layouts against the real factory. Defaults remain enabled. The populated production build through NB-0062 passed including REST, GraphQL and rendered URL assertions.

Previous commit — 4de30aa5abf4d1e0e90b46b48abfdf689d193ca1 fix(templates): emit canonical encoded paths in both dynamic sitemaps

## NB-0064

2026-12-31 · Phase 6 · Scheduled editorial workflow

**test: exercise scheduled publication deferral and unpublication with sqlite**

Queued jobs using the editor identity with access enforcement. Verified no public draft, a successful due publication and date, no execution of a future removal and loss of public visibility after a due unpublish job. The complete isolated website check passed. [Editor guidance](EDITORIAL-WORKFLOW.md#verify-a-publication-schedule) covers the operating procedure. A hosted scheduler and production invalidation still require deployment-specific checks.

Previous commit — 90255c810c343c4e8c2132604391dd604efa8fd8 feat(templates): support disabling recent widgets and skip untimestamped collections

## NB-0065

2026-12-31 · Phase 4 · Visible create actions

**fix(ui): keep dashboard create links visible and reserve space for long titles**

Updated the existing dashboard expectation. Playwright reproduced opacity zero before the CSS change. Collection create links now remain visible with a 32px target and focus after the collection link. Checked 320, 400, 768, 1024 and 1440px without horizontal overflow, including dark RTL with enhanced contrast and reduced motion. On localhost the palette opened after reopening the collapsed menu and Escape restored focus. Stylelint passed. Local evidence in D:/Temp/nb-collections-before.png, nb-collections-after.png and nb-collections-dark-1440.png. Full dashboard suite and assistive technology checks remain open. Use localhost because the numeric loopback URL failed the development socket handshake.

Previous commit — 19695015677e3170b5cecd865da76934accb3e27 test: exercise scheduled publication deferral and unpublication with sqlite

## NB-0066

2026-12-31 · Phase 4 · Sidebar theme and selection

**feat(ui): distinguish navigation surfaces and emphasize the current destination**

Applied the design palette in colors.css and the sidebar. Increased targets to 40px, allowed wrapping and sized the wordmark above its minimum. Stylelint and Playwright passed. Verified both navigation surfaces in document and Shadow DOM, RTL with enhanced contrast, five widths from 320 to 1440px, palette opening and Escape focus return. Local screenshots in D:/Temp/nb-sidebar-light.png and nb-sidebar-dark-1440.png. No release build of the new UI yet.

Previous commit — e711c9294df93afb91b3de77446fd1cacca1a829 fix(ui): keep dashboard create links visible and reserve space for long titles

## NB-0067

2026-12-31 · Phase 4 · Enhanced contrast and group controls

**fix(ui): preserve selected link contrast and expose sidebar group indicators**

A computed-style check caught an enhanced-contrast override missed by the NB-0066 layout checks. The selected link previously used #171717 on #383838. It now uses #171717 on #e7e7e7 in dark enhanced mode. Moved disclosure indicators to the inline end with dedicated label space. Stylelint, shadow token checks, computed colors, indicator opacity, keyboard focus and responsive checks passed on localhost.

Previous commit — 444ed5bfda3179965e1f789190c01c6c30db7dd2 feat(ui): distinguish navigation surfaces and emphasize the current destination

## NB-0068

2026-12-31 · Phase 4 · Mobile navigation focus

**fix(ui): contain keyboard focus and dismiss mobile navigation with escape**

The original 375px check failed to return focus after Escape. The mobile drawer now exposes a named dialog, moves focus inside and wraps Tab in both directions. Reused the popup tab selector and ignored nested portal events. Playwright passed initial mobile load and desktop resize, keyboard expansion, long labels, Shift+Tab, Tab and Escape focus return. Local video D:/Temp/nb-mobile-focus.webm. Screen reader and full popup suite remain unverified.

Previous commit — fe744e73893c312b7ae4c90d8932aec75cdcc668 fix(ui): preserve selected link contrast and expose sidebar group indicators

## NB-0069

2026-12-31 · Phase 11 · Mobile accessibility regression coverage

**test: cover drawer focus wrapping dismissal and reopening at 320px**

Extended the existing dashboard, creation and account test loop. The equivalent keyboard sequence passed in the community dashboard at 320px, including Escape, reopen and explicit close. All 99 tests in six popup, navigation and modal focus files passed with the unit and Chromium component projects. The full dedicated accessibility fixture remains unrun.

Previous commit — c3a5aaa8b58ce4e220e343492f5363917b3ee1ff fix(ui): contain keyboard focus and dismiss mobile navigation with escape

## NB-0070

2026-12-31 · Phase 11 · Production editorial access

**test: enforce production setup refusal and anonymous graphql draft isolation**

The staged production website rejected unauthenticated sample setup with 404. An explicit draft query in the populated fixture returned only verify-published. The full production smoke run passed against the prior staged build. Local-only checks do not cover deployed providers.

Previous commit — 6ec41eaba45293a3e35933ebd8334e464872319e test: cover drawer focus wrapping dismissal and reopening at 320px

## NB-0071

2026-12-31 · Phase 11 · Private disclosure routing

**docs: separate nextbase vulnerability reporting from upstream releases**

Replaced inherited reporting and reward claims with private routing guidance, redaction steps and separate upstream context. Verified the local assessment link. A verified Nextbase contact is still needed for public distribution. No reports were sent.

Previous commit — 2d143915b0d693965d2b5c7872ae387af908606c test: enforce production setup refusal and anonymous graphql draft isolation

## NB-0072

2026-12-31 · Phase 10 · Contributor workflow

**docs: align contribution and verification guidance with nextbase development**

Replaced upstream issue intake and publication directions with local setup, scope, testing, security and ledger steps. Retained workspace tooling and translation guidance. All 27 local links in the two files resolved. No external tracker was configured.

Previous commit — 6a7771e1cbb264837b8554ef8fefcf2784727a9b docs: separate nextbase vulnerability reporting from upstream releases

## NB-0073

2026-12-31 · Phase 11 · Transformation history audit

**ci: detect unrecorded transformation commits and repeated ledger identifiers**

The optional --audit mode checks baseline ancestry and traverses first-parent non-merge history independently of trailer matching. Verified all 72 preceding commits had 72 unique trailers. This is a traceability check only. Content review and remaining phase deliverables are separate.

Previous commit — 524a1acd944828d4ae24c943c306582b1910543d docs: align contribution and verification guidance with nextbase development

## NB-0074

2026-12-31 · Phase 1 · Localized settings branding

**fix(translations): use nextbase in localized settings labels**

Updated 38 settings labels including both Bengali variants. Existing translation keys remain stable. Checked for inherited names on the settings lines and preserved generic localized labels.

Previous commit — 3cd81abd06a521cff5ed7c3678fb355e2c3bfd77 ci: detect unrecorded transformation commits and repeated ledger identifiers

## NB-0075

2026-12-31 · Phase 1 · Demo identity migration

**chore: align preview sign-in and seeded test identities with nextbase**

Changed development fixture addresses to the reserved nextbase.test domain and aligned local auto-login, email test adapters, test expectations and setup instructions. Migrated only the dedicated loopback preview account with its existing credentials. Verified its ID after login and checked visible dashboard text for inherited branding. Playwright passed the welcome heading, responsive, palette and theme checks. Existing databases elsewhere need a matching fixture account. The full test matrix remains open.

Previous commit — 0b4b2efc16c7ea8fcc436c175c2002b9431483ff fix(translations): use nextbase in localized settings labels

## NB-0076

2026-12-31 · Phase 1 · Workspace package descriptions

**chore: rebrand package and starter descriptions without changing resolution**

Updated 51 manifests, removing inherited official-support claims. Parsed every edited manifest and compared it with the original after substituting only its description. Dependency names, authors, exports and versions remain unchanged. Verified whitespace and isolated the generated preview ID delta from the commit.

Previous commit — a6128f70dd46c10dfb4459eb8060a180fc040d81 chore: align preview sign-in and seeded test identities with nextbase

## NB-0077

2026-12-31 · Phase 8 · Local plugin onboarding

**docs: route plugin contributors to nextbase source and configuration guides**

Replaced inherited marketing links and obsolete release assumptions in eight short plugin introductions with workflow notes and local configuration, implementation and architecture links. All 24 links resolved. Registry package identifiers are unchanged.

Previous commit — 44301ed9a70ec4d47301bcf871a99eee639ea953 chore: rebrand package and starter descriptions without changing resolution

## NB-0078

2026-12-31 · Phase 1 · Starter identity assets

**feat(templates): bundle nextbase logos and social artwork in site starters**

Replaced nine external logo references with local artwork, updated starter metadata, removed inherited social creator defaults and changed sample product and website titles. Verified local logo copies byte-for-byte against the brand masters and checked the diff. Existing seeded sites are untouched. The additional framework starters still need individual runtime checks.

Previous commit — 22e1494aa9c6c4b45ba75fd58d215bf3f59fdad3 docs: route plugin contributors to nextbase source and configuration guides

## NB-0079

2026-12-31 · Phase 1 · Store identity and CI checks

**chore: verify nextbase branding and correct the store mark**

The scanner failed on the old accessible logo name and passed across 1,143 files after replacing the vector and name and removing inherited footer claims. CI now runs the same check. Store rendering and assistive technology remain unverified.

Previous commit — de06769f25c55c927b6bc1b31a430188bfe8ddb7 feat(templates): bundle nextbase logos and social artwork in site starters

## NB-0080

2026-12-31 · Phase 1 · Email sender identity

**chore: align sender defaults and email adapter examples**

Core and test transport use a reserved example sender. Configure a verified sender in production. Cloud defaults retain domain selection and explicit overrides. Resend mocks passed 24 tests. Cloud suite passed 12 with two skipped. No external delivery was tested.

Previous commit — 91320e88fb9d15097608ad9aa4205169b8990a1f chore: verify nextbase branding and correct the store mark

## NB-0081

2026-12-31 · Phase 11 · Starter setup guides

**docs: explain local database setup for next and tanstack starters**

Checked the three guides against adapter selection, environment templates, registered collections and scripts. All 12 relative links resolve. Fresh installs remain untested.

Previous commit — b151e8cc5aba623e4418830cd51d9ae6daf10b07 chore: align sender defaults and email adapter examples

## NB-0082

2026-12-31 · Phase 1 · CLI installation and upgrade messages

**chore: clarify cms installation and upgrade messages**

Updated status output and matching upgrade expectations without changing dependency names or version resolution. CLI suites passed 51 of 58 checks. Local project creation hit symlink errors and timeouts. Follow-up will isolate local copies from installed dependencies.

Previous commit — 67ee224a7e4324dd06a7397d29016e2992f590f8 docs: explain local database setup for next and tanstack starters

## NB-0083

2026-12-31 · Phase 1 · Admin bar and protocol identity

**chore: update the default admin bar and mcp server identity**

Extended the scanner across package TSX and the MCP server. It caught the admin bar fallback and passed on 1,420 files after the fix. Reviewed custom logo and serverInfo precedence. The UI, core and translations build passed three tasks. Live protocol negotiation and admin bar rendering still need checks.

Previous commit — 68eb9e4377aedc3935bd5ab79005d4e84c4c84d7 chore: clarify cms installation and upgrade messages

## NB-0084

2026-12-31 · Phase 11 · Project attribution and plugin onboarding

**docs: link license terms and explain plugin lifecycle**

Kept original notices in the MIT license and linked them directly from the project overview. Replaced the generic plugin introduction with the actual starter field, collection and disabled behavior. Verified all 19 local links and inspected the implementation.

Previous commit — 10fd8ea465aa732bb7c0b80fa99848f29764b33f chore: update the default admin bar and mcp server identity

## NB-0085

2026-12-31 · Phase 11 · Local scaffolding isolation

**chore: isolate local examples from remote downloads and installed dependencies**

Local copies skip dependency trees, common build outputs, Git metadata and local environment files. Selecting a local example now prevents remote extraction. Before these fixes 51 of 58 cases passed, then 57 after the copy filter, then all 58 with both fixes and a 30 second test timeout.

Previous commit — c2559e62d48e3a15e3f4e0748aedaeea76172a61 docs: link license terms and explain plugin lifecycle

## NB-0086

2026-12-31 · Phase 11 · Offline starter documentation

**chore: ship local welcome guides with seven starters**

Replaced remote documentation targets with local guides. Checked the source paths, configuration, collections and type generation scripts in all seven packages. Runtime checks for each hosting provider remain open.

Previous commit — 9dcb9e42dc1bb1fc1f72e7868f7e2ac193da3c0b chore: isolate local examples from remote downloads and installed dependencies

## NB-0087

2026-12-31 · Phase 10 · Store checkout configuration

**chore: bundle stripe test checkout guidance with the store**

Checkout and the onboarding widget link to the same local Stripe guide. Verified all three variable names against the starter environment template. No live payment or webhook was sent.

Previous commit — 0f406bbc210d8ed37feb5fdfc428f74bbbb00823 chore: ship local welcome guides with seven starters

## NB-0088

2026-12-31 · Phase 1 · Dashboard starter onboarding

**chore: remove inherited dashboard referrals and guard template links**

Three onboarding panels now point to local collection definitions. Kept seed controls and site navigation. A source search found no inherited domains in starter TSX and the 1,420-file CI check passes. Browser verification of the three panels is outstanding.

Previous commit — f5f615292ac7702a374e20e34e5a0646ec196fae chore: bundle stripe test checkout guidance with the store

## NB-0089

2026-12-31 · Phase 1 · Contact form sender defaults

**chore: remove inherited sender addresses from contact form seeds**

Verified all three contact form fixtures use the same reserved example address and a type-only schema import. Existing saved forms are unchanged. Replace the example with a verified address before sending mail.

Previous commit — 163b649f453c8e2bbcd489c230b26200fcb19268 chore: remove inherited dashboard referrals and guard template links

## NB-0090

2026-12-31 · Phase 9 · Starter navigation and metadata

**chore: connect sample homepages and footers to local routes**

Replaced upstream repository and marketing links with the shop, sign-in, posts and search routes verified against the two app trees. Aligned static and seeded metadata. Existing records remain unchanged. Remote image loading requires separate review.

Previous commit — 6ba3d0aabac8f11f4c558c485fb1c2ef1dccb1b1 chore: remove inherited sender addresses from contact form seeds

## NB-0091

2026-12-31 · Phase 11 · Vercel starter data protection

**chore: protect vercel sample setup and use bundled media**

Aligned setup with the primary website after comparing seed modules and media. Removed destructive clears, the fixed author login and remote image downloads. UI and route require explicit development opt-in. The main SQLite build passed with four tracing warnings, including draft isolation and private user smoke checks. This standalone starter is outside the workspace install and lacks local TypeScript dependencies.

Previous commit — c8662f8f08c61bdf43e73c328c0dcb7a3f83bac6 chore: connect sample homepages and footers to local routes

## NB-0092

2026-12-31 · Phase 11 · Store sample setup protection

**chore: guard store setup and remove destructive sample resets**

Added a development opt-in, role check and empty-data preflight. Server operations use the acting user and access checks. Removed clear operations and remote downloads. The sample customer receives a random password. Inspected setup for bypasses and existing files. Database integration, concurrent setup and failure recovery are still unverified.

Previous commit — 75d8104a3450d58cce77a441b84ca00d14e2dcf6 chore: protect vercel sample setup and use bundled media

## NB-0093

2026-12-31 · Phase 11 · Store type verification

**chore: check the store against generated cart and framework contracts**

The checker accepts an explicit starter. Built the store plugin declarations and resolved six implicit callback types and a Next configuration dependency mismatch. The strict ecommerce check passed with generated nullable cart types. Vercel requires a separate dependency install.

Previous commit — e9f537261597a0c1681f0cfb453f2b42390076b2 chore: guard store setup and remove destructive sample resets

## NB-0094

2026-12-31 · Phase 1 · Starter browser icons

**chore: align store and vercel favicons with nextbase artwork**

The store referenced an absent SVG and three icons differed from the brand masters. Verified every replacement against the corresponding SHA-256 digest. Browser caching still needs a fresh profile check.

Previous commit — 7ced8d4434508c270bb11e1c7663fb753cc6bd9a chore: check the store against generated cart and framework contracts

## NB-0095

2026-12-31 · Phase 1 · Store title and footer defaults

**chore: honor store identity in page titles and footer links**

Replaced inherited company, site and social defaults. The store title uses the configured site name and the footer has one accessible link name with a fallback. Store and main website strict type checks passed. Screen reader output still needs verification.

Previous commit — 524a674c33a141a200c3ae0212e3e32063e6cccb chore: align store and vercel favicons with nextbase artwork

## NB-0096

2026-12-31 · Phase 10 · Vercel project setup

**docs: align vercel storage and database setup with starter configuration**

Removed upstream cloning links, supplied the missing Blob token variable and documented separate environments, protected website samples and migration behavior. Verified six relative links, scripts and adapter environment keys. No hosted deployment was run.

Previous commit — de830585f12070f212f49f7e8c53df81efaa9cd2 chore: honor store identity in page titles and footer links

## NB-0097

2026-12-31 · Phase 10 · D1 and R2 starter instructions

**docs: distinguish cloudflare local preview from remote migrations**

Verified the two environment file names, D1 and R2 bindings, deployment order and all eight relative links. No deployment or remote database operation was attempted.

Previous commit — 9682cf3be99fa99d1e877c9122539efc791e2fa7 docs: align vercel storage and database setup with starter configuration

## NB-0098

2026-12-31 · Phase 1 · Generated wrapper attribution

**chore: align generated route and import map headers**

Updated the import map generator, template sources, route wrappers and codemod fixtures. Checked all 247 one-line changes against the exact header text and ran the whitespace check. No executable statements or public import names changed.

Previous commit — 1f53400b89e17d7bdca3afc418ab37bfded3ab6b docs: distinguish cloudflare local preview from remote migrations

## NB-0099

2026-12-31 · Phase 1 · Schema and type generator notices

**chore: synchronize generated type and database schema banners**

Updated the two generator banners and generated examples. Verified 142 files changed only the generation notice or configuration instructions. Excluded the preview's automatic ID type substitutions.

Previous commit — 67fabc9f778096dbd71e83a7c29188256b200906 chore: align generated route and import map headers

## NB-0100

2026-12-31 · Phase 11 · Starter sample regression checks

**chore: verify starter setup guards and bundled images in ci**

Regression check failed against the archived Vercel starter from c8662f8 and passed on current code for all three starters and 12 media references. These static assertions supplement runtime coverage. The populated website production check passed public, private, preview, sitemap and GraphQL checks. Store and Vercel live setup tests remain open.

Previous commit — 3533ed95e2d77070cf40f925dab4ea75ec3a0fff chore: synchronize generated type and database schema banners

## NB-0101

2026-12-31 · Phase 10 · Store and starter handbooks

**docs: ground store and starter setup in local project files**

Documented MongoDB setup, payment test mode, publishing, sample safety and checks for account isolation. Verified 11 local link targets and confirmed no upstream product web domain in starter READMEs. Hosted payment and email checks remain open.

Previous commit — eacab8053c7f95bbbe3c68dae29fb8f6c1ca6799 chore: verify starter setup guards and bundled images in ci

## NB-0102

2026-12-31 · Phase 12 · Release inventory supplier

**chore: use one nextbase supplier for spdx and cyclonedx**

Both formats now name the distributing project without claiming the upstream legal entity. License attribution remains unchanged. Aligned path expectations with the host platform. Supplier and format tests passed in the 42-case release run with the Windows archive fix.

Previous commit — 14d7f49dde75b18c1db593f579de9001c2821b4c docs: ground store and starter setup in local project files

## NB-0103

2026-12-31 · Phase 12 · Windows release archives

**chore: support native windows zip creation and verification**

The release bundle tests failed without separate zip and unzip executables. Added Windows tar archive creation and listing while retaining the existing Unix commands. Verified checksum contents, archive paths and attachment logic across six test files and 42 passing cases.

Previous commit — 1e537aeaa7e7fd0b489ff5bcaae2edbccad284d6 chore: use one nextbase supplier for spdx and cyclonedx

## NB-0104

2026-12-31 · Phase 12 · Nextbase release artifact names

**chore: align nextbase inventory archive names across release jobs**

Coordinated output names, workflow glob, attachment selection and security instructions for nextbase-sboms archives. All 42 release inventory tests passed again. No release was created or uploaded.

Previous commit — 1ecd08d7b66207567fe6385bdecfc66ce19a559e chore: support native windows zip creation and verification

## NB-0105

2026-12-31 · Phase 11 · Local runtime guidance

**chore: clarify email storage and blocked upload diagnostics**

Replaced remote referrals with actionable email and storage diagnostics. Blocked uploads recommend a public URL or direct upload. No network policy changed. Website checks passed setup, repeat refusal, media and variant cleanup, restore, relationships, bulk edits, scheduling, private access and search.

Previous commit — 575e1faca1495a9cb21bbeb43b7baba97e296edf chore: align nextbase inventory archive names across release jobs

## NB-0106

2026-12-31 · Phase 1 · Admin and editor sample identity

**chore: update editor examples and email fixture sender**

Updated sample headings, navigation examples, metadata and the email adapter sender. No other test referenced the old slug. Regenerated email-resend types successfully with no schema diff. Rechecked the live preview in a fresh browser across five widths. Dashboard identity, palette and shadow styling passed. One help tooltip preference request was canceled.

Previous commit — 3216247019c46f9b629b10000d77b3115f119e83 chore: clarify email storage and blocked upload diagnostics

## NB-0107

2026-12-31 · Phase 11 · Reviewer and evaluation context

**chore: align reviewer and evaluation context with nextbase**

Removed a fixed v3 instruction from the generation evaluator and synchronized product names in reviewer and scoring prompts. The installed type and skill import paths remain unchanged. A case-insensitive full product phrase search found no matches in tracked TypeScript or TSX. No remote evaluations were submitted.

Previous commit — a0a13bc0ac3b1bfaeda2ea609f9a7989ade93eeb chore: update editor examples and email fixture sender

## NB-0108

2026-12-31 · Phase 11 · Commerce and query documentation

**docs: link commerce guides and explain populated query checks**

Replaced duplicate page descriptions, upstream onboarding and a branded query video with links to the local commerce guide and a manual query check. All three commerce page targets exist. No documentation build was run.

Previous commit — c4800deedc265ad2e36e88ec88137ca54fbeb38c chore: align reviewer and evaluation context with nextbase

## NB-0109

2026-12-31 · Phase 11 · Repository-wide product name check

**chore: check tracked text for inherited product names outside licenses**

The new full-name scan caught the final non-license comment. Updated its heading to describe the inherited collation changes and retained the original source link. The scan passes, with 44 license files preserving original copyright. Separate targeted rules cover 1,420 files. The shorter name remains in package contracts and other text.

Previous commit — a88b4363f0aa82bba58808776033b776ee6f6e68 docs: link commerce guides and explain populated query checks

## NB-0110

2026-12-31 · Phase 11 · Local documentation navigation

**docs: route admin and plugin guides to checked project pages**

Replaced 41 external documentation targets in 16 pages only where the corresponding local MDX page exists. Preserved anchors. The 3.x Slate migration guide has no equivalent in this branch and remains external. Page rendering and section anchors are unverified.

Previous commit — 10eb5eb3ab4943d38eff879fb35554ee066a29ee chore: check tracked text for inherited product names outside licenses

## NB-0111

2026-12-31 · Phase 11 · Production dependency remediation

**chore: patch websocket and yaml dependencies in the release graph**

The production audit failed with five high findings before resolution. The patched production graph has 20 moderate and four low findings, no high or critical findings. The full graph has 29 high, 48 moderate and 14 low findings. The running preview remains on the previous installation. A separate fresh checkout is being verified.

Previous commit — 09046d11c0189d2b3aadbf49ece39a5e249cd0da docs: route admin and plugin guides to checked project pages

## NB-0112

2026-12-31 · Phase 11 · Workspace advisory remediation

**chore: retire unused miniflare packages and update test dependencies**

All previously high test findings traced to OpenNext, the unused Miniflare 2 packages and the test Figma archive dependency. Verified 54 project manifests against the frozen lockfile. Both high-severity audit commands passed. The full graph retains 28 moderate and four low findings. Peer warnings and runtime validation remain open.

Previous commit — 816f072f8c439ce7223c9375fa676ed4d0a8fecb chore: patch websocket and yaml dependencies in the release graph

## NB-0113

2026-12-31 · Phase 1 · CLI welcome and completion output

**chore: align setup prompts and remove upstream support referrals**

Rendered the setup greeting, launch instructions and feedback text through tsx. Extended CI to both entry points. The scanner passes on 1,422 files in addition to the tracked product name scan. Compatibility commands and version flags remain available.

Previous commit — 71ae45b3fbb6bbff25dede09b1aa9e8f64c17ebd chore: retire unused miniflare packages and update test dependencies

## NB-0114

2026-12-31 · Phase 10 · Template and example archive extraction

**chore: use web streams for scaffold archive extraction**

Both mocked CLI downloads failed on the old stream pipeline and passed after sharing a response-body extractor with strict prefix checks. The fixtures also verify that a sibling folder stays excluded. The CLI TypeScript check passed. Registry and GitHub release ownership remain open.

Previous commit — bcf3e47e3c271de5032e940ae9446249460fb605 chore: align setup prompts and remove upstream support referrals

## NB-0115

2026-12-31 · Phase 11 · Test adapter archive compatibility

**chore: adapt the figma test downloader to the patched archive api**

Applied the version-specific patch through a frozen install. Verified the installed downloader against a local compressed archive and mocked response using the checkout tar dependency. The temporary installation lost its package links, so a full adapter login or remote import was not tested.

Previous commit — 852c630363371d0d2c75d3238b0b8413e7fe7fd9 chore: use web streams for scaffold archive extraction

## NB-0116

2026-12-31 · Phase 12 · Preview release notes and migration steps

**docs: record starter migration steps and release artifact changes**

Added release notes and a migration sequence covering account preservation, stored site identity, sample opt-in, sender setup, inventory naming and rollback. Checked all eight local links. This is a development preview, with no registry publication.

Previous commit — 80d24ecaa9ab8ccd9a9809a9143ef651f66dc0c8 chore: adapt the figma test downloader to the patched archive api

## NB-0117

2026-12-31 · Phase 12 · Release identity audit

**docs: distinguish license notices from remaining migration work**

At e937d77 all 116 commits matched ledger trailers. Production smoke tests passed on the staged website build before dependency refresh. The refreshed workspace passed frozen installation with scripts disabled. Windows blocked one file symlink test. A direct check on Ubuntu confirmed the link disappeared and target content was unchanged. The Ubuntu Vitest install failed. Full identity migration, provider verification and a production rebuild with the final dependencies remain open.

Previous commit — e937d77ace01b16e444eb39118ddd943c4c1bb2f docs: record starter migration steps and release artifact changes

## NB-0118

2026-12-31 · Phase 11 · Self-hosted telemetry destination

**chore: require an explicit collector for usage reporting**

Removed the inherited remote destination. Added an explicit HTTPS target, no redirects and an independent opt-out while retaining the previous disable flag. The stubbed collector test failed on a default request before the change. It passed afterwards alongside the SQLite website workflow. No reporting data was sent to a provider.

Previous commit — 2a597fa2b1f1bbf17f23f2728a185bdbfc7a5c9f docs: distinguish license notices from remaining migration work

## NB-0119

2026-12-31 · Phase 11 · Provider verification and local R2 lifecycle

**chore: exercise r2 uploads against a temporary local bucket**

Ran all 166 tests across the six storage suites. A separate local R2 emulator round trip verified sliced buffers, metadata, readback, replacement and deletion. No credentials or remote buckets were used. Live cloud account verification remains outstanding.

Previous commit — 11a570d2402011931a88b961f6bb2daaa7d0c83d chore: require an explicit collector for usage reporting

## NB-0120

2026-12-31 · Phase 10 · Nextbase project skill location

**chore: migrate agent guidance and marketplace identity to nextbase**

Moved all 12 skill files and updated marketplace metadata, scaffolded instructions, evaluation workspaces and migration guidance. Both agent configuration tests and two targeted local installSkill tests passed. The installed core dependency still has its original public package ID. Consumers must update skill pointers on upgrade.

Previous commit — 53b73fa3fe92f8ff14d564d50309c313b65b1add chore: exercise r2 uploads against a temporary local bucket

## NB-0121

2026-12-31 · Phase 10 · Product documentation and heading links

**chore: align product guides with nextbase cms terminology**

Updated prose in 180 MDX guides while retaining technical identifiers and upstream service names. Adjusted links to three renamed sections and verified the target headings. The brand check passed across 1,422 files and git diff --check passed.

Previous commit — 7f91701a6eec8c4125f0ba4bce51c7b9adca6246 chore: migrate agent guidance and marketplace identity to nextbase

## NB-0122

2026-12-31 · Phase 12 · PostgreSQL and production verification

**chore: verify website behavior against disposable postgres**

Node 24 passed the website checks using SQLite and PostgreSQL 17, including scheduling, access, revisions and uploads. Initial database teardown interrupted a pooled connection. Running the client as a child fixed shutdown and the rerun exited cleanly. The pg driver warned about concurrent queries. The raw workspace template failed on unresolved JS imports. After staging compiled exports, the isolated SQLite starter built all 13 pages with four tracing warnings. Production checks passed for REST, GraphQL, sitemaps, metadata, published and draft visibility and denied user and preview access. Live cloud accounts remain unverified.

Previous commit — 03ba429850b01b51ed4d9d4323905c5d133b4ec9 chore: align product guides with nextbase cms terminology

## NB-0123

2026-12-31 · Phase 10 · Examples and package guides

**chore: update nextbase examples and package guides**

Updated documentation examples, code comments and guide titles across 90 files. Repaired the upload options anchor and distinguished upstream versions. Verified the target heading, git diff --check and the 1,422-file brand scan. Registry IDs, configuration contracts and links to external services are still in use.

Previous commit — 6b25303da28404fd467a1004b53dc81ee3a35026 chore: verify website behavior against disposable postgres

## NB-0124

2026-12-31 · Phase 10 · Workspace namespace

**refactor!: migrate the workspace and public contracts to nextbase**

The owner authorized the breaking namespace transition. See the [migration decision](../adr/nextbase-namespace.md). Renamed the core, scope, paths, imports, environment keys, types and fixtures as one contract change. Retained the distributed copyright notices byte for byte. The frozen graph passed the supply-chain policy check. Use a clean database for verification. Public distribution and existing database migration remain separate work. Historical paths in this ledger now use current terminology. Commit hashes remain authoritative.

Previous commit — a25d2dbea9794f16562e7d875808bdaf747fbe57 chore: update nextbase examples and package guides

## NB-0125

2026-12-31 · Phase 10 · Local starter sources

**chore: resolve nextbase starters locally by default**

Removed unverified download destinations. Template and example selection now uses local files unless a GitHub repository is configured. Local discovery returned 13 example directories. Updated the existing example creation case to exercise default discovery. Full tests follow workspace relinking.

Previous commit — 8f2add775f70edde0610e8ae2ea667dd1a3faa6b refactor!: migrate the workspace and public contracts to nextbase

## NB-0126

2026-12-31 · Phase 10 · Local package resolution

**chore: use workspace versions for local starter packages**

The local example integration case failed when the CLI requested an unpublished beta tag. The default local flow now keeps workspace versions. Repeating the same example creation case passed. Explicit version requests still use the registry.

Previous commit — 62a4874186a29fee033c7f8490928ec2581ffef1 chore: resolve nextbase starters locally by default

## NB-0127

2026-12-31 · Phase 11 · Repository-wide identity guard

**chore: check tracked paths and binary files for inherited identifiers**

The guard checks all tracked paths and contents including binaries, allowing only the three original attribution lines inside license files. All 10,572 files passed and all 49 license files were byte-identical in the migration. Removed indentation and trailing whitespace flagged in renamed migration and generated type files. The renamed provider suite passed all 166 cases in 30 files.

Previous commit — ba94e4b3ecf712de6e56d331825eb110db9c7ab6 chore: use workspace versions for local starter packages

## NB-0128

2026-12-31 · Phase 12 · Renamed production release checks

**chore: record production and provider verification after namespace migration**

Frozen installs passed. All 20 build tasks and 17 dependency entry checks passed. The isolated SQLite production site generated 13 pages with four Turbopack file tracing warnings. After an anonymous fixture write correctly failed, trusted setup created two records. Anonymous REST, GraphQL, sitemap, canonical URL, draft and permission checks passed. Both database suites, 166 storage tests and the R2 emulator exited successfully. Live cloud credentials were unavailable. The signed-in dashboard passed five viewport sizes, Shadow DOM, dark mode and command palette checks. All 45 files containing the inherited identifier were license notices and no tracked path matched. No registry publication or existing data migration was performed.

Previous commit — 4517fbff1a6d0c90a457e9a10bf920e58ada7c39 chore: check tracked paths and binary files for inherited identifiers

## NB-0129

2026-12-31 · Phase 12 · Warning-free production rebuild

**chore: narrow filesystem tracing in config migration and telemetry lookups**

Removed redundant working-directory arguments and mutable path selection. No warnings were suppressed. Both incremental and cold builds generated 13 pages without warnings and passed the populated production checks. The compiled runtime passed relative and absolute config lookup, migration precedence and missing-file checks. Both telemetry suites passed all eight tests. The preview remained on port 3179.

Previous commit — de5c4e0483bc433abd69c9294c64f88c91a872f7 chore: record production and provider verification after namespace migration

## NB-0130

2026-12-31 · Phase 11 · Live storage verification preflight

**chore: add credential checks and scoped live storage verification**

Added an ignored local settings file pattern, a blank template and opt-in provider checks for AWS S3, R2 over S3, Azure, Google Cloud Storage and public Vercel Blob. Tested the preflight with the environment and the empty template. All five destinations lack settings, so no live reads, writes or deletes ran. Existing local results do not establish remote access.

Previous commit — 8f9f9af2bd86ecf72f318d5d4ddaac29efa58c7a chore: narrow filesystem tracing in config migration and telemetry lookups

## NB-0131

2026-12-31 · Phase 10 · PostgreSQL starter defaults and workspace direction

**chore: default new sites to postgres and define the publishing workspace**

Adopted the three approved mockups and documented the [editor decision](../adr/editor-workspace.md). Changed generator defaults and the interactive database selection. Generated a disposable site with no database argument and verified the PostgreSQL dependency, adapter and DATABASE_URL. Explicit choices and existing databases are unchanged.

Previous commit — 7a03201725795f3379bbb788fa1bfbbfe5b760d7 chore: add credential checks and scoped live storage verification

## NB-0132

2026-12-31 · Phase 4 · Publishing dashboard and responsive navigation

**chore: add a collection-aware publishing dashboard and compact navigation**

Added the opt-in publishing workspace, responsive navigation and shared editorial labels. Non-English locales currently use English for the new controls. Verified expanded and collapsed navigation at 1280px and a 390px dashboard. Quick Draft saved real content and opened its document. Activity measures latest edits for up to 100 posts. The UI and translations declaration build passed.

Previous commit — 0a3305ad1d2706dfe46bdac9f7bc92dfc7bc72c6 chore: default new sites to postgres and define the publishing workspace

## NB-0133

2026-12-31 · Phase 6 · Nextbase Editor on Lexical

**chore: integrate nextbase editor with posts and versioned drafts**

Added a reusable article preset, outline, writing controls, focus mode and guarded Markdown editing. Enabled the starter and preview, regenerated preview types and extended the editorial workflow guide. Declaration checks passed. Verified Quick Draft, formatting, autosave, reload and Markdown changes in Chromium. Fixed mobile overflow and rechecked at 390px. Website checks passed on SQLite and isolated PostgreSQL. No existing database was migrated. Hosted providers and a fresh production build remain unverified for this change.

Previous commit — 7d33acf0d4529a31512c21984c2a4121d433483d chore: add a collection-aware publishing dashboard and compact navigation

## NB-0134

2027-01-01 · Phase 12 · Independent main branch

**chore: establish nextbase cms main branch**

Import the project snapshot from 397037e8c4ab01692f0b9536f952078e040c6a59 with licenses and notices intact. Earlier ledger hashes refer to the original local history. GitHub associated the configured email with temidayoxyz. All 133 transformation commits used that email. Verify that only this ledger differs and check the new default branch on GitHub.

### History restoration · 2027-01-01

Replaced the single import d600e3a0 with the 133 transformation commits. The first snapshot includes the inherited project files and license notices. Prior hashes identify the local archive. Match each entry to the restored commit by its Ledger trailer. The final commit includes this entry and adapts the history audit to start at the independent root. Verify with `node scripts/check-nextbase-references.mjs --audit` and compare GitHub author and committer accounts across all pages.
