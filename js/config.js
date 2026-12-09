// Database connection (Supabase). Find both values in Supabase: Project Settings → API.
//
// Leave them empty to run in test mode: reports are saved only in your own browser.
//
// The "anon public" key is MEANT to be public — the database rules in supabase/schema.sql
// decide what it can do (submit reports, read the name-free map data). NEVER put the
// "service_role" key here or anywhere else in this repo: it bypasses all of those rules.
const SUPABASE_URL = "https://tjhbebuqxmknseomnfub.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_CNPggy8f8Y-VyUw2hy0uPQ_cMy3q5gc";
