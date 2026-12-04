-- 0004_storage_policies.sql
-- Private Supabase Storage buckets for payment proofs and expense receipts.
-- Payment proofs: members may ONLY upload into their own folder; ONLY admins may read proof objects.
-- Expense receipts: ONLY admins may upload; all group members may read.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'payment-proofs',
    'payment-proofs',
    false,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  ),
  (
    'expense-receipts',
    'expense-receipts',
    false,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- Active group members can upload proof objects strictly into {group_id}/{auth.uid()}/...
CREATE POLICY payment_proofs_storage_insert_own ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'payment-proofs'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    AND (storage.foldername(name))[2] = auth.uid()::text
    AND public.is_active_group_member(((storage.foldername(name))[1])::uuid)
  );

-- STRICT RULE: Only active group admins can read or create signed URLs for payment proofs
CREATE POLICY payment_proofs_storage_select_admin_only ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'payment-proofs'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    AND public.is_group_admin(((storage.foldername(name))[1])::uuid)
  );

-- Expense receipts: admins can upload, all group members can view
CREATE POLICY expense_receipts_storage_insert_admin ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'expense-receipts'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    AND public.is_group_admin(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY expense_receipts_storage_select_member ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'expense-receipts'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    AND public.is_group_member(((storage.foldername(name))[1])::uuid)
  );
