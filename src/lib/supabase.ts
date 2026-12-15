import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://oddypojquhkloaiakbqa.supabase.co";
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const hasSupabaseConfig = Boolean(publishableKey);
export const supabase = createClient(
  supabaseUrl,
  publishableKey || "missing-browser-publishable-key",
  {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
    },
  },
);
