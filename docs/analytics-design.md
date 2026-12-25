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
A tap on any time-series column opens a compact overlay with the exact values of all visible series, matching their colors. Missing values show —, not zero; partial periods are marked. The existing period selection/drill action remains an explicit button in the overlay. Tap outside or tap the same column to dismiss. Distribution charts with existing direct drill actions retain those actions. Never silently change data. Only data aggregation stays page-specific; no changes to auth or database.
 
## Verification
Compare at 360px phone and wide desktop; test missing periods, partial months, selection/drill, keyboard and touch, single vs multiple years. Billiards, Frame history, lane FPE, and ball inventory are reference integrations.

## Identical comparison-card layout (v2)
Use `smbAnalytics.periodFilters` (year and month) and `smbAnalytics.chartCard` (title → colored year/series chips → plot → partial-period note) for both Frames and Billiards. The year chips are a shortcut for the same global year filter; no independent chart-only period selector. A selected single year can be toggled back to all years. The layout, markers, axis margins, stroke widths and chart height must be identical at the same viewport. Color years by the stable categorical palette: 2023 orange, 2024 purple, 2025 blue, 2026 green, 2027 red; do not use closely related desaturated shades. Preserve the domain-specific facts: frames are measured activity, billiards records are reservations. Daily averages and weekday charts for frames use only daily source records, never spread monthly archives into artificial days. Change vs previous year is based on corresponding complete months only. 

Use `smbAnalytics.ranking` for popularity and utilization distributions. Both billiard tables and bowling lanes use the same vertical bar chart: numeric IDs in physical order on the x-axis, counts/hours on the y-axis, the leader initially selected and exact values available by selecting a bar. Do not use the previous sorted horizontal list. Lane popularity includes only daily recorded values with physical lane breakdown, including recovered historical records; daily totals without lane breakdown are excluded. Missing values remain unknown, not zero. The share uses the sum of recorded lane frames for the selected club and period.


Lane FPE uses the same global year/month filters, KPI grid, year colors, comparison table and per-lane vertical chart. The 1,500 norm stays on FPE charts; the ratio is weighted (sum of matched frames / sum of matched errors), not an average of monthly ratios. Missing daily frames or lane breakdowns are never invented; zero errors produces no finite ratio. Selecting a lane exposes its error-history link for the selected period, and error types are combined from the preserved per-month breakdowns.


Stock analytics uses the shared year/month filter and line plot, current inventory KPIs, receipt/usage totals from documented operations, and a list of all items consumed during the selected period, sorted by descending consumed quantity, with current remaining quantity. Stocktaking adjustments are excluded from usage/receipt. The current stock is independent of the selected historical period. Separate `stock.analytics` permission controls report visibility.

Store analytics reuses the stock report with the global STORE inventory and STORE-only operation ledger. Store `Взято` means units sold; no revenue figures are calculated because prices are not stored in this ledger. The separate owner-managed `store.analytics` permission does not extend club manager delegation. Both warehouse and store analytics permissions are permitted by the profile constraint.

Both inventory reports also group issue operations by destination: store buyers are ranked by sale operation count and quantities, with existing phone/name normalization; club equipment is ranked by issued quantity. Exact lane ranges remain intact rather than distributing units without evidence. Expand a group to see every part and its quantity for the selected period, and open any part with its report return path. Unknown destinations are retained separately. No buyer data is requested for club inventory.
