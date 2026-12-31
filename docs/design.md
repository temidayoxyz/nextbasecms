# Nextbase CMS design

Apply this standard to every new or changed interface. These are design targets. Existing screens may differ. See [architecture](architecture.md) for ownership and the [ledger](project/TRANSFORMATION-LEDGER.md) for adoption and evidence.

## Identity and hierarchy

Nextbase CMS is a workspace for editors. Make the current location, content and next action easy to find. Follow the approved Nextbase dashboard and writing mockups. Use grouped graphite navigation, a rounded workspace, aligned records and contextual actions. Use original CMS content and artwork. Omit presentation frames, decorative charts and background gradients.

Use the Nextbase CMS name in text until approved assets exist. Use the full wordmark in expanded navigation and the standalone mark in compact spaces. Preserve proportions and clear space. Choose a contrasting monochrome variant and give linked marks accessible names.

## Surfaces and type

Use shared [UI tokens](../packages/ui/src/css/tokens.css). These palette targets guide token design. Keep literal colors out of component styles.

| Role | Light default | Dark |
| --- | --- | --- |
| Navigation | `#151517` | `#111111` |
| Reading surface | `#FFFFFF` | `#171717` |
| Secondary surface | `#F7F7F7` | `#232323` |
| Main text | `#171717` | `#F7F7F7` |
| Supporting text | `#666666` | `#B8B8B8` |
| Decorative divider | `#E7E7E7` | `#383838` |

Use light labels on dark navigation. Mark the active destination with a contrasting surface, weight and current-page semantics. Reserve green for success, amber for pending or warning, red for danger and blue for information. Pair status with text. Label chart series directly and offer the underlying values.

- Follow the shared [type scale](../packages/ui/src/css/typography.css). Use compact sans serif type, one prominent page heading, medium section titles, regular body text and smaller metadata. Align numbers with tabular figures. Size consistent outline icons to adjacent text.
- Use [spacing tokens](../packages/ui/src/css/spacing.css) 1 and 2 within controls, 2-5 and 3 within groups, 4 and 5 between sections. Use small radii on controls, medium radii on panels and pills for short statuses.
- Separate rows with subtle strokes. Use cards for distinct groups and elevation for floating elements. Keep forms, tables and writing surfaces opaque. Limit optional blur to overlays with a solid fallback.

## Layout

Use a 252px expanded desktop sidebar or a 76px icon rail. Reflow the dashboard as the available space changes. Display actual editorial counts, recent work and quick draft actions. Omit unsupported metrics. In writing mode, use a document outline, a central title and rich text canvas and a collapsible publishing inspector. Keep formatting visible while typing. Use Markdown only when the content can round-trip safely.

Target a 56px header with breadcrumbs, contextual actions and account controls. Allow wrapping under zoom. Give lists the available width and limit prose to about 70 characters per line.

| Minimum width | Layout |
| --- | --- |
| Base | Single column, menu button and dismissible navigation drawer. Show one pane at a time with a clear return path. |
| 400px | Pair actions when labels fit. Keep overflow actions reachable. |
| 768px | Use two tracks for related fields. Keep navigation collapsible. |
| 1024px | Show persistent grouped navigation using `--nav-width`. Allow list and detail panes when both remain readable. |
| 1440px | Add contextual metadata in a side column while preserving the writing width. |

Use logical properties and test right-to-left layouts. Preserve selection, filters and scroll position when returning from detail.

## Interaction examples

- **Collection list** — Place search, filters and one primary create button above a semantic table. Show title, status, author and updated time. Expose sorting, pagination and named row menus. Show a selection count and bulk actions after selection. Distinguish all visible rows from all results.
- **Document editor** — Keep the canvas clear, group formatting controls in a toolbar and show save state near publishing controls. Label inputs persistently and associate errors with fields. Preserve edits after failure. Explain the impact of irreversible actions before confirmation.
- **Dashboard** — Group recent drafts and pending reviews by task. Link summaries to filtered results. Show an actionable empty state for a new collection and a clear-filter action for zero matches.
- **Feedback** — Preserve layout during loading, announce completion without moving focus and keep blocking errors visible with a recovery action. Distinguish hover, focus, pressed, selected and disabled states. Keep essential controls available without hover.

## Review before handoff

Use the repository's nextbase-accessibility skill. Verify keyboard operation, visible focus, accessible names and screen-reader announcements. Support arrow navigation in tabs and menus, Escape to dismiss overlays and focus return to the trigger. Contain focus in modal dialogs and modal drawers. Expose shortcuts alongside ordinary controls and avoid intercepting typing.

Check light and dark themes, narrow and wide layouts, long labels, zoom, enhanced contrast and reduced motion. Target at least 4.5 to 1 contrast for normal text and 3 to 1 for large text, essential boundaries and focus indicators. Verify shared theme changes in the document and Shadow DOM. Link screenshots or interaction recordings and any unverified states in the ledger.
