-- 0005_schema_grants.sql
-- Explicit Postgres role privileges for Supabase API roles.
-- Table/view row access remains strictly enforced by RLS and security_invoker views.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Authenticated users can SELECT via RLS policies and security_invoker views
GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;

-- Direct table updates permitted by RLS policies
GRANT UPDATE ON public.profiles TO authenticated;
GRANT UPDATE ON public.groups TO authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Service role (server-side admin client / bootstrap)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
