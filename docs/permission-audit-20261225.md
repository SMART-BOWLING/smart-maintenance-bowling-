# Permission audit — 2026-12-25

- All 72 personal permissions in 19 sections match the database's profile constraint. The manager's grant catalogue matches the UI (50 per Kyiv centre, 54 for Lucky Strike KH). The store and stock analytics switches are separate and require their corresponding read access. No existing employee grants were changed.
- Manuals, illustrated parts and videos, as well as tasks, all tasks and instructions, retain independent permissions after navigation grouping. The group entry selects an authorized child; cross-navigation checks the intended destination. Global sections remain owner-managed.
- Order receiving or editing that legitimately needs a new part can open only the validated order-specific creation form, without requiring or granting stock browsing or independent stock creation. The existing order RPC validates the user, club, order revision and quantities. The special form route requires the appropriate order permission and matching account/club context.
- Manual marker orders require order creation; stock balances require stock viewing. These controls are hidden independently.
- Task-only users may open linked maintenance instructions but cannot browse the standalone library. A targeted query and restrictive RLS preserve linked access; scheduling editors retain the metadata necessary to assign instructions.
- The shared permission check requires the relevant read permission for every non-settings action, matching `smb_private.can_user`.
