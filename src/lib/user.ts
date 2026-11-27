import type { User } from '@supabase/supabase-js'

// The name you set in Settings is stored as display_name, so Google sign-ins never overwrite it
export function currentName(user: User | null): string {
    const m = user?.user_metadata ?? {}
    return (m.display_name || m.full_name || m.name || '') as string
}

export function greetingName(user: User | null): string {
    const m = user?.user_metadata ?? {}
    if (m.display_name) return m.display_name as string
    const base = (m.full_name || m.name || user?.email?.split('@')[0] || 'there') as string
    return base.split(' ')[0]
}