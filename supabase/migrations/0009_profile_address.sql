-- Add optional postal/residential address on user profiles.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS address TEXT;
