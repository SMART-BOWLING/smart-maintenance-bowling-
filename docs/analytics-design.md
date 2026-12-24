# SMB Analytics design standard
All charts and analytics use `js/analytics.js` + `css/analytics.css`, loaded once in index.html. Do not implement separate SVG axes, palettes, graph geometry, legend or styles in a page-specific script.
 
## Layout
- One compact white card per question; 12px padding / 12px radius on mobile, 16px padding desktop. Quiet neutral background, one heading, without decorative banners.
- The time filter (when relevant) belongs at the top of the report, not independently repeated per chart. Controls should use a consistent rounded border; if selecting multiple years, use the same selectable chips.
- KPIs use a joined neutral panel, dark tabular numbers, muted labels, consistent metric sizes. Use `smb-analytics-card`, `smb-analytics-title`, `smb-analytics-kpis`, `smb-analytics-kpi`, `smb-analytics-note`.
- One vertical page scroll. Time plots have identical axes, scale formatting, plot margins, height, grid, line weights and markers. Desktop expands responsively. Compact axes use «тыс.» and «млн».
 
## Charts
`smbAnalytics.line({container,labels,series,aria,selected,onSelect,accessibleLabels,threshold,minUpper})` accepts series with label, color, values: number, null, or {value,partial,pointColor,description}. A missing value is null, not zero. Partial periods use a dashed segment and hollow marker. Threshold zones only when an operational norm is meaningful, e.g. FPE 1500.
`smbAnalytics.bar({container,labels,values,color,aria,onSelect,accessibleLabels})` for a distribution (e.g. ball weights). Actual counts on bars; click/keyboard drill.
`smbAnalytics.legend(series)` gives a common legend; `smbAnalytics.yearColor(year)` guarantees the same year has the same color across sections.
Use green for the primary metric, blue for comparison, amber for a third series. Muted red only for negative/status indicators; colors and labels together communicate meaning.
Graph clicks select the period/drill down if useful; never silently change data. Only data aggregation stays page-specific; no changes to auth or database.
 
## Verification
Compare at 360px phone and wide desktop; test missing periods, partial months, selection/drill, keyboard and touch, single vs multiple years. Billiards, Frame history, lane FPE, and ball inventory are reference integrations.

## Identical comparison-card layout (v2)
Use `smbAnalytics.periodFilters` (year and month) and `smbAnalytics.chartCard` (title → colored year/series chips → plot → partial-period note) for both Frames and Billiards. The year chips are a shortcut for the same global year filter; no independent chart-only period selector. A selected single year can be toggled back to all years. The layout, markers, axis margins, stroke widths and chart height must be identical at the same viewport. Color years by the stable categorical palette: 2023 orange, 2024 purple, 2025 blue, 2026 green, 2027 red; do not use closely related desaturated shades. Preserve the domain-specific facts: frames are measured activity, billiards records are reservations. Daily averages and weekday charts for frames use only daily source records, never spread monthly archives into artificial days. Change vs previous year is based on corresponding complete months only. 

Use `smbAnalytics.ranking` for popularity and utilization distributions. Both billiard tables and bowling lanes use the same vertical bar chart: numeric IDs in physical order on the x-axis, counts/hours on the y-axis, the leader initially selected and exact values available by selecting a bar. Do not use the previous sorted horizontal list. Lane popularity includes only daily recorded frame values from 2026-07-01; missing values remain unknown, not zero. The share uses the sum of recorded lane frames for the selected club and period.

## Metric explanations
Every titled statistics block must use the common small square SVG exclamation control on the right side of its heading. Supply domain-specific definitions, denominators, units, missing-data handling, and a concise numerical example where helpful through `section(title, extra, help)`, `chartCard({help})`, or `ranking({help})`. Custom headers use `smbAnalytics.helpButton(title, entries)` or `heading(title, entries)`. Entries are plain text or pairs of label and explanation. No emoji or browser tooltips as a substitute for the accessible dialog. Keep important coverage/partial-period captions visible; detailed formulas live behind the button. For billiards, distinguish unique normalized phone numbers from bookings, and show phone/no-phone/total counts. Attendance status percentages use all past non-canceled reservations; the attendance KPI uses only marked visits.
