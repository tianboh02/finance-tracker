import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_ANON_KEY,
    {
        auth: {
            persistSession: true,     // stays logged in across visits
            autoRefreshToken: true,   // silently renews the session
            detectSessionInUrl: true,
            flowType: 'pkce',         // more secure OAuth flow
        },
    }
)