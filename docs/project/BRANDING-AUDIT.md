# Identity migration register

At c3991bb the case-insensitive tracked text scan found 6,957 files mentioning Nextbase. Packages accounted for 3,349, tests 2,043, templates 653, examples 526 and documentation 190. These counts measure files, not defects. Run `node scripts/nextbase-inventory.mjs` to refresh and `git grep -inI nextbase -- <path>` to inspect a surface.

| Class | Representative surfaces | Treatment |
| --- | --- | --- |
| Public identity | UI graphics, sign-in, title suffix, favicons, generated share images, welcome emails, CLI help, template onboarding | Replace defaults with Nextbase. Preserve configured overrides and translations. Verify on a fresh install. |
| Technical identifiers | `nextbase.config.ts`, request properties, generated types, import maps and CSS layers | Retain until a tested migration covers consumers and generators. |
| Dependencies | npm package scopes, lockfile resolutions, CLI downloads and plugin peer ranges | Keep resolvable names. Verify target ownership and compatibility before switching. |
| History | Changelog, Git history and migration examples | Preserve truthful provenance. |
| Attribution | Root MIT notice and embedded third-party notices | Keep original authorship and license terms intact. |
| Compatibility | Environment keys, routes, persistent schemas, editor node identifiers and plugin APIs | Use aliases or explicit migration paths before removing names. |
| Potential dead code | Old sample assets and test snapshots | Remove only after checking imports, public URLs, generated templates and tests. |

## Release checkpoint at e937d77

The complete former product name occurs only in 44 license files. Keep those copyright notices with distributed copies. The shorter term still occurs in 6,933 tracked text files and 1,791 paths. These counts overlap. They include imports, historical documentation, service URLs, configuration, generated types and generic request data.

Run `node scripts/check-nextbase-brand.mjs` to check the full phrase across tracked text and selected visible patterns in 1,422 source files and manifests. Run `node scripts/nextbase-inventory.mjs` to include the shorter term. The first check passing does not establish that all text, images or runtime surfaces have been reviewed.

The signed-in development dashboard passed a visible-text check. Local artwork and the store and website onboarding changes apply to fresh starters. Existing site content, uploaded artwork, editor examples and external services need independent review. Follow the [migration guide](COMPATIBILITY.md) before changing package identities, persisted identifiers or registry destinations.
