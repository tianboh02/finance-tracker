import { supabase } from '../lib/supabase'

export type Preset = {
    id: string
    name: string
    amount: number | null
    category: string
    note: string | null
}

export async function listPresets(): Promise<Preset[]> {
    const { data, error } = await supabase
        .from('presets')
        .select('id, name, amount, category, note')
        .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map((p) => ({ ...p, amount: p.amount === null ? null : Number(p.amount) }))
}

export async function addPreset(p: Omit<Preset, 'id'>) {
    const { error } = await supabase.from('presets').insert(p)
    if (error) throw error
}

export async function deletePreset(id: string) {
    const { error } = await supabase.from('presets').delete().eq('id', id)
    if (error) throw error
}