# 0001 · Resolve plugin prerequisites before initialization

Accepted for the experimental plugin API.

The existing builder sorts plugin factories by numeric priority and awaits them sequentially. A priority alone cannot distinguish a missing service from a late registration. An early factory may mutate configuration before a later one fails.

Keep plain functions, typed options and discovery. Add an optional readonly list of required slugs. Resolve each target against the original registration list. Reject missing or ambiguous prerequisites and cycles before invoking any factory. Among eligible factories use ascending priority then original order. Preserve the original list for discovery.

For configurations with no prerequisites, use the existing stable sort. With dependencies, scanning pending factories trades quadratic worst-case planning for a small implementation and deterministic tie breaking. Revisit with profiling if large plugin lists become common.

Do not auto-install dependencies, infer trust from a slug or grant database permissions. Factories still run as application code. The builder initializes upload transformers and storage adapters after plugins, then sanitizes the resulting configuration. See the [API example](../plugins/plugin-api.mdx).
