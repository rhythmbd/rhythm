# Supabase design references

- API key responsibilities and Dashboard navigation: https://supabase.com/docs/guides/getting-started/api-keys — publishable keys are intended for browser use with RLS; secret keys bypass RLS and remain server-side; find keys under Dashboard > Settings > API Keys.
- RLS and grants: https://supabase.com/docs/guides/database/postgres/row-level-security — enable RLS for exposed tables; grants and policies are separate checks; secret/service-role access bypasses RLS.
- RLS performance: https://supabase.com/docs/guides/database/postgres/row-level-security-performance — index policy/query filters, specify roles, and filter queries rather than reading unfiltered full tables.
- PostgreSQL indexes: https://supabase.com/docs/guides/database/postgres/indexes — B-tree indexes aid equality/range filters; verify with query plans and account for index write/storage overhead.
- Supabase JS range pagination: https://supabase.com/docs/reference/javascript/using-modifiers-range — `range(from,to)` is 0-based and inclusive, follows explicit query ordering; exact count can be returned with pagination.
