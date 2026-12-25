# Smart Maintenance Bowling repository guidance

## Analytics UI
When adding or revising statistics or charts, follow [the shared analytics design standard](docs/analytics-design.md). Use `js/analytics.js` and `css/analytics.css` instead of creating page-specific chart engines or new palettes. Existing Frame History, Lane FPE, Billiards and Ball Inventory are the reference implementations. Preserve each page's data semantics, access controls and drill-down interactions. Test phone and desktop sizes; never replace missing values with zero or compare partial periods as complete.

## Interface icons
Use consistent line-style SVG icons for all controls. Do not use emoji or Unicode characters that acquire emoji presentation on iOS.


## Release workflow
See [Beta release workflow](docs/beta-release-workflow.md). Do not publish feature changes to the active release without the owner pressing Publish; use beta branch and an immutable candidate.
