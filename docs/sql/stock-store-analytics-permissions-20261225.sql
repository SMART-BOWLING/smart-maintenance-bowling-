-- Only extend the existing permission allow-list. No user grants are changed.
DO $migration$
DECLARE def text; updated text;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO def
  FROM pg_constraint
  WHERE conrelid='smb_private.profiles'::regclass AND conname='profiles_permissions_check';
  IF def IS NULL OR position('permissions <@ ARRAY[' in def)=0 THEN
    RAISE EXCEPTION 'Unexpected profile permission constraint';
  END IF;
  updated:=def;
  IF position('''stock.analytics''' in updated)=0 THEN
    updated:=replace(updated,'''stock.delete''::text','''stock.delete''::text, ''stock.analytics''::text');
  END IF;
  IF position('''store.analytics''' in updated)=0 THEN
    updated:=replace(updated,'''store.delete''::text','''store.delete''::text, ''store.analytics''::text');
  END IF;
  IF position('''stock.analytics''' in updated)=0 OR position('''store.analytics''' in updated)=0 THEN
    RAISE EXCEPTION 'Could not extend permission allow-list';
  END IF;
  IF updated<>def THEN
    ALTER TABLE smb_private.profiles DROP CONSTRAINT profiles_permissions_check;
    EXECUTE 'ALTER TABLE smb_private.profiles ADD CONSTRAINT profiles_permissions_check '||updated;
  END IF;
END
$migration$;
-- store.analytics remains a global permission, owner-managed only.
