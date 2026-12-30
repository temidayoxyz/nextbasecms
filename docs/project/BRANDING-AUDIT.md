# Identity migration register

At c3991bb the case-insensitive tracked text scan found 6,957 files mentioning Payload. Packages accounted for 3,349, tests 2,043, templates 653, examples 526 and documentation 190. These counts measure files, not defects. Run `node scripts/nextbase-inventory.mjs` to refresh and `git grep -inI payload -- <path>` to inspect a surface.

| Class | Representative surfaces | Treatment |
| --- | --- | --- |
| Public identity | UI graphics, sign-in, title suffix, favicons, generated share images, welcome emails, CLI help, template onboarding | Replace defaults with Nextbase. Preserve configured overrides and translations. Verify on a fresh install. |
| Technical identifiers | `payload.config.ts`, request properties, generated types, import maps and CSS layers | Retain until a tested migration covers consumers and generators. |
| Dependencies | npm package scopes, lockfile resolutions, CLI downloads and plugin peer ranges | Keep resolvable names. Verify target ownership and compatibility before switching. |
| History | Changelog, Git history and migration examples | Preserve truthful provenance. |
| Attribution | Root MIT notice and embedded third-party notices | Keep original authorship and license terms intact. |
| Compatibility | Environment keys, routes, persistent schemas, editor node identifiers and plugin APIs | Use aliases or explicit migration paths before removing names. |
| Potential dead code | Old sample assets and test snapshots | Remove only after checking imports, public URLs, generated templates and tests. |

Open review includes repository links, issue and release workflows, auth mail, errors, CLI downloads, templates, examples and generated metadata. A zero-match scan would hide necessary attribution and compatibility references.
