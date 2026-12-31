# Nextbase CMS security reporting

## Private reports

This checkout does not specify a dedicated Nextbase security mailbox. Use private vulnerability reporting on the repository hosting this fork if enabled. Otherwise contact the maintainer or operator who provided your copy through an established private channel. If no channel is available, request a private contact without describing the issue publicly.

Include the affected commit, deployment mode, database adapter, impact and a minimal reproduction using synthetic data. Remove tokens, personal data, environment files and database dumps. Send reports about an independently confirmed upstream issue through [Payload's own policy](https://github.com/payloadcms/payload/security/policy).

See the [local security assessment](docs/security.md) for outstanding checks. A verified reporting contact is still needed before public distribution.

## Development Environments

Development mode enables framework debugging features that can expose source code, stack traces, and server-component props to the browser. This debug output can include sensitive values. CMS authentication does not restrict access to framework development tooling.

Run production builds for deployed applications, and restrict development-server access to trusted developers.

## Software bill of materials

This branch has no published Nextbase registry release or downloadable inventory. The release tooling prepares `nextbase-sboms-<version>.zip`. Its matching top-level directory contains a checksum file and two inventories for each package.

- CycloneDX 1.6 uses `<package>-<version>.cdx.json`.
- SPDX 2.3 uses `<package>-<version>.spdx.json`.

The release command includes production dependencies and excludes direct peer-only dependencies. Generate a separate inventory from the deployment lockfile for the dependencies supplied by your application.

After verifying the release source, extract the archive and run `sha256sum -c SHA256SUMS` inside its top-level folder. A matching checksum confirms file consistency with the manifest. Verify the origin of the archive separately.
