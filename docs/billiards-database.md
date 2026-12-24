# Billiards reservation storage

SMB now reads and writes Supabase `public.smb_billiard_bookings` through authenticated permission-scoped Edge Functions. Google Sheets is a preserved historical snapshot, no sync or write-back. Imported 2469 records (2220 not canceled, 249 canceled). Existing historical overlaps are preserved; new or rescheduled active bookings cannot intersect an occupied table/time. Cancel marks `deleted=true`, retaining reporting history. The original booking site is separate and must not be used concurrently without an explicit integration.

`smb-billiards-bookings` handles get/create/create_batch/update/cancel; optimistic updated_at prevents stale edits. `smb-billiards-analytics` reads all pages from the same table, calculates guest counts server-side, returns aggregates only. Historical website/hall counts remain the original report; no unknown source counts are invented. Owner or explicitly authorized staff identity and live profile/session are enforced by RLS and endpoint checks.

Database: unique sheet source_row (import idempotence), date/table/minute validation, GiST exclusion for active non-legacy bookings, trigger guarding legacy intersections. No guest data in GitHub.

Staff access is limited to an active membership of LUCKY STRIKE KH, with reserve.read plus reserve.create, reserve.edit, reserve.delete or reserve.analytics as explicitly granted. Cancellation and editing are checked separately in the database. Owner access remains unchanged. New permissions are opt-in.
