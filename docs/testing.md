# Verification record

## Windows baseline

Run `pnpm exec vitest run --project unit packages/payload/src --maxWorkers=3` from the root after building dependencies. On 2026-12-30 with Node 25.2.1 and pnpm 11.28.6, 144 of 149 files passed. There were 1,899 passing tests and nine failures. A second run with JSON reporting reproduced the failed cases.

| Core suite under packages/payload/src | Failures | Observation |
| --- | --- | --- |
| cli/index.spec.ts | 4 | Child processes never printed SCRIPT_STARTED. Check built CLI resolution and stderr. |
| uploads/deleteAssociatedFiles.spec.ts | 2 | Windows denied creating file and directory symlinks. |
| uploads/fileVersioning/localStorage.spec.ts | 1 | Directory symlink fixture failed with EPERM. |
| uploads/fetchAPI-multipart/processMultipart.spec.ts | 1 | Temporary write rejected with ENOENT where the test expects ENOTDIR. |
| uploads/generateFileData/index.spec.ts | 1 | The stylesheet upload file descriptor differed. Check path separators. |

Retain symlink protection tests and rerun on a capable host. Compare failures by suite and assertion before calling a change a regression. Repeat on the pinned Node version. The baseline excludes other packages, integration, browser, accessibility, production and fresh installation checks. For those workflows follow [AGENTS.md](../AGENTS.md) and record results per change.
