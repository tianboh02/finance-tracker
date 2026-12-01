import { supabase } from '../lib/supabase'

export type NotifySettings = {
    timezone: string
    daily_enabled: boolean
    daily_time: string
    budget_enabled: boolean
    recurring_enabled: boolean
    trip_enabled: boolean
    telegram: boolean
    push_devices: number
}

export type NotifyPrefs = Pick<
    NotifySettings,
    'daily_enabled' | 'daily_time' | 'budget_enabled' | 'recurring_enabled' | 'trip_enabled'
>

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
    const { data, error } = await supabase.rpc(fn, args)
    if (error) {
        const m = error.message.toLowerCase()
        if (m.includes('failed to fetch') || m.includes('networkerror')) {
            throw new Error('Network problem. Check your connection and try again.')
        }
        throw new Error(error.message)
    }
    return data as T
}

export const getNotifySettings = () => call<NotifySettings>('my_notification_settings')

export const saveNotifySettings = (p: NotifyPrefs, timezone: string) =>
    call<void>('save_notification_settings', {
        p_timezone: timezone,
        p_daily_enabled: p.daily_enabled,
        p_daily_time: p.daily_time,
        p_budget: p.budget_enabled,
        p_recurring: p.recurring_enabled,
        p_trip: p.trip_enabled,
    })

export const createTelegramLink = () => call<string>('create_telegram_link')
export const disconnectTelegram = () => call<void>('disconnect_telegram')

export const savePushSubscription = (endpoint: string, p256dh: string, auth: string) =>
    call<void>('save_push_subscription', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth })

export const removePushSubscription = (endpoint: string) =>
    call<void>('remove_push_subscription', { p_endpoint: endpoint })

export async function sendTest(): Promise<{ sent: boolean; telegram: boolean; push: number }> {
    const { data, error } = await supabase.functions.invoke('notify', { body: { test: true } })
    if (error) {
        throw new Error("Couldn't reach the notification service. Check that the function is deployed.")
    }
    return data as { sent: boolean; telegram: boolean; push: number }
}