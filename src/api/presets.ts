import { supabase } from '../lib/supabase'
import { HOME_CURRENCY } from '../lib/format'

export type Preset = {
    id: string
    name: string
    amount: number | null
    category: string
    note: string | null
    currency: string
}

export async function listPresets(): Promise<Preset[]> {
    const { data, error } = await supabase
        .from('presets')
        .select('id, name, amount, category, note, currency')
        .eq('currency', HOME_CURRENCY)
        .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map((p) => ({ ...p, amount: p.amount === null ? null : Number(p.amount) }))
}

type NewPreset = {
    name: string
    amount: number | null
    category: string
    note: string | null
    currency?: string
}

export async function addPreset(p: NewPreset) {
    const { error } = await supabase.from('presets').insert({ currency: HOME_CURRENCY, ...p })
    if (error) throw error
}

export async function deletePreset(id: string) {
    const { error } = await supabase.from('presets').delete().eq('id', id)
    if (error) throw error
}