import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn("Supabase credentials are missing. Production database operations will fail.");
}

// Create a single Supabase client for interacting with your database
// IMPORTANT: This uses the SERVICE ROLE KEY, which has admin privileges.
// This must NEVER be exposed to the client-side (frontend).
export const supabaseAdmin = createClient(
  supabaseUrl || '',
  supabaseServiceKey || '',
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    }
  }
);
