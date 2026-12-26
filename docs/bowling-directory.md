# Bowling centre directory

The `#bowling-centers` route is independent of the access-control list in Settings. It starts empty, is global across the user's active SMB centres, and is available to the owner and enabled staff explicitly granted directory access. Records are stored in `public.smb_bowling_directory` with shared owner-scoped RLS with explicit per-action access checked against `smb_my_profile_row()`. Adding, changing or deleting a directory record does not modify employees, permissions, or any operating-centre data. The existing simplified map and address search are reused; a mark can be added directly on the overview map or through the add form. Contact names, roles, and phone numbers are stored as an atomic array with each club; never render them in public pages. Addresses alone are sent to the existing geocoder. 

The optional Instagram link is normalized to a canonical HTTPS Instagram URL; the link is stored in the same permission-protected directory row and opened only when clicked.

The directory uses a single owner's shared records. Staff require bowling-centers.read plus create/edit/delete as appropriate. These permissions never grant access to Settings or managing employees.

The overview counts open and closed records in the visible map/list (including the current search filter). Optional public `website_url` and `public_phone` fields are independent of the staff `contacts` array. Links accept HTTP(S) only and calls use a validated tel link. Beta reset copies both public fields while preserving existing access isolation.
