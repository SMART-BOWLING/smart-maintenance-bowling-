# Bowling centre directory

The `#bowling-centers` route is independent of the access-control list in Settings. It starts empty, is global across the user's active SMB centres, and is available only to an enabled personal owner. Records are stored in `public.smb_bowling_directory` with owner-scoped RLS checked against `smb_my_profile_row()`. Adding, changing or deleting a directory record does not modify employees, permissions, or any operating-centre data. The existing simplified map and address search are reused; a mark can be added directly on the overview map or through the add form. Contact names, roles, and phone numbers are stored as an atomic array with each club; never render them in public pages. Addresses alone are sent to the existing geocoder. 

The optional Instagram link is normalized to a canonical HTTPS Instagram URL; the link is stored in the same owner-protected directory row and opened only when clicked.
