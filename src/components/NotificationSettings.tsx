import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
    createTelegramLink, disconnectTelegram, getNotifySettings, removePushSubscription,
    saveNotifySettings, savePushSubscription, sendTest, type NotifyPrefs,
} from '../api/notifications'
import {
    currentSubscription, isIOS, isStandalone, pushConfigured, pushSupported, subscribeThisDevice,
    unsubscribeThisDevice,
} from '../lib/push'
import { stagger } from '../lib/stagger'
import { useToast } from '../lib/toast'

const BOT = ((import.meta.env.VITE_TELEGRAM_BOT as string | undefined) ?? '').trim().replace(/^@/, '')
const browserZone = () => {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    } catch {
        return 'UTC'
    }
}

function Toggle({
    on, onChange, label, hint,
}: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={on}
            onClick={() => onChange(!on)}
            className="flex w-full items-center gap-3 text-left"
        >
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{label}</span>
                {hint && <span className="block text-xs text-slate-400">{hint}</span>}
            </span>
            <span
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? 'bg-accent-600' : 'bg-slate-300'}`}
            >
                <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'
                        }`}
                />
            </span>
        </button>
    )
}

export default function NotificationSettings() {
    const qc = useQueryClient()
    const toast = useToast()
    const [waiting, setWaiting] = useState(false)
    const q = useQuery({
        queryKey: ['notify'],
        queryFn: getNotifySettings,
        refetchInterval: waiting ? 3000 : false,
    })
    const s = q.data

    const [draft, setDraft] = useState<NotifyPrefs | null>(null)
    const [tgLink, setTgLink] = useState('')
    const [hasSub, setHasSub] = useState<boolean | null>(null)
    const [busy, setBusy] = useState('')
    const [error, setError] = useState('')

    const server: NotifyPrefs = {
        daily_enabled: s?.daily_enabled ?? false,
        daily_time: s?.daily_time ?? '21:00',
        budget_enabled: s?.budget_enabled ?? true,
        recurring_enabled: s?.recurring_enabled ?? true,
        trip_enabled: s?.trip_enabled ?? true,
    }
    const prefs = draft ?? server
    const changed = !!draft && JSON.stringify(draft) !== JSON.stringify(server)
    const edit = (patch: Partial<NotifyPrefs>) => setDraft({ ...prefs, ...patch })

    useEffect(() => {
        if (s?.telegram) {
            setWaiting(false)
            setTgLink('')
        }
    }, [s?.telegram])

    useEffect(() => {
        if (!pushSupported()) return
        currentSubscription().then((sub) => setHasSub(!!sub)).catch(() => setHasSub(false))
    }, [])

    const refetch = () => qc.invalidateQueries({ queryKey: ['notify'] })

    const run = async (label: string, fn: () => Promise<void>) => {
        setBusy(label)
        setError('')
        try {
            await fn()
        } catch (e) {
            setError((e as Error).message)
        } finally {
            setBusy('')
        }
    }

    const saveAll = () =>
        run('save', async () => {
            await saveNotifySettings(prefs, browserZone())
            setDraft(null)
            await refetch()
            toast.show('Notification settings saved')
        })

    const connectTelegram = () =>
        run('telegram', async () => {
            await saveNotifySettings(prefs, browserZone())
            const code = await createTelegramLink()
            setTgLink(`https://t.me/${BOT}?start=${code}`)
            setWaiting(true)
            setTimeout(() => setWaiting(false), 15 * 60 * 1000)
        })

    const disconnect = () =>
        run('telegram', async () => {
            await disconnectTelegram()
            await refetch()
        })

    const enablePush = () =>
        run('push', async () => {
            const sub = await subscribeThisDevice()
            await saveNotifySettings(prefs, browserZone())
            await savePushSubscription(sub.endpoint, sub.p256dh, sub.auth)
            setHasSub(true)
            await refetch()
        })

    const disablePush = () =>
        run('push', async () => {
            const endpoint = await unsubscribeThisDevice()
            if (endpoint) await removePushSubscription(endpoint)
            setHasSub(false)
            await refetch()
        })

    const test = () =>
        run('test', async () => {
            const r = await sendTest()
            if (r.sent) toast.show('Test sent. Check Telegram and your devices.')
            else if (r.telegram || r.push > 0) {
                toast.show("A channel is connected but the test didn't arrive. Check the function logs.", { tone: 'error' })
            } else toast.show('Connect Telegram or turn on push first.', { tone: 'error' })
        })

    const pushNote = !pushConfigured
        ? 'Push is not set up yet.'
        : isIOS() && !isStandalone()
            ? 'On iPhone, add Monovra to your Home Screen first (Share, then Add to Home Screen), then open it from there.'
            : !pushSupported()
                ? "This browser doesn't support push notifications."
                : ''

    const connected = !!s && (s.telegram || s.push_devices > 0)
    const row = 'flex items-center justify-between gap-3'

    return (
        <section className="bg-card rise space-y-5 rounded-2xl p-4" style={stagger(4)}>
            <div>
                <h3 className="text-sm font-semibold text-slate-500">Notifications</h3>
                <p className="mt-1 text-xs text-slate-400">
                    Reminders and budget alerts, sent to Telegram and any device you turn push on for. Times use your
                    timezone ({browserZone()}).
                </p>
            </div>

            <div className="space-y-3">
                <p className="field-label">Where to send them</p>

                <div className={row}>
                    <span className="min-w-0 text-sm">
                        <span className="block font-medium">Telegram</span>
                        <span className="block text-xs text-slate-400">
                            {!BOT ? 'Not set up yet' : s?.telegram ? 'Connected' : `Not connected · @${BOT}`}
                        </span>
                    </span>
                    {BOT &&
                        (s?.telegram ? (
                            <button onClick={disconnect} disabled={busy === 'telegram'} className="btn btn-secondary btn-sm">
                                Disconnect
                            </button>
                        ) : (
                            <button onClick={connectTelegram} disabled={busy === 'telegram'} className="btn btn-primary btn-sm">
                                {busy === 'telegram' ? '…' : 'Connect'}
                            </button>
                        ))}
                </div>

                {tgLink && !s?.telegram && (
                    <div className="space-y-1.5 rounded-xl bg-slate-100 p-3 text-xs text-slate-500">
                        <p>Open Telegram and press Start. This page updates by itself once it connects.</p>
                        <a
                            href={tgLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-primary btn-sm inline-flex"
                        >
                            Open Telegram
                        </a>
                    </div>
                )}

                <div className={row}>
                    <span className="min-w-0 text-sm">
                        <span className="block font-medium">Push on this device</span>
                        <span className="block text-xs text-slate-400">
                            {hasSub ? 'On' : 'Off'}
                            {s && s.push_devices > 0 && ` · ${s.push_devices} device${s.push_devices === 1 ? '' : 's'} in total`}
                        </span>
                    </span>
                    {!pushNote &&
                        (hasSub ? (
                            <button onClick={disablePush} disabled={busy === 'push'} className="btn btn-secondary btn-sm">
                                Turn off
                            </button>
                        ) : (
                            <button onClick={enablePush} disabled={busy === 'push'} className="btn btn-primary btn-sm">
                                {busy === 'push' ? '…' : 'Turn on'}
                            </button>
                        ))}
                </div>
                {pushNote && <p className="text-xs text-slate-400">{pushNote}</p>}
            </div>

            <div className="space-y-4 border-t border-slate-100 pt-4">
                <p className="field-label">What to send</p>

                <div className="space-y-2">
                    <Toggle
                        on={prefs.daily_enabled}
                        onChange={(v) => edit({ daily_enabled: v })}
                        label="Daily reminder"
                        hint="Only if you haven't logged anything that day"
                    />
                    {prefs.daily_enabled && (
                        <div className="flex items-center gap-3 pl-0.5">
                            <label className="text-xs text-slate-500">Remind me at</label>
                            <input
                                type="time"
                                value={prefs.daily_time}
                                onChange={(e) => e.target.value && edit({ daily_time: e.target.value })}
                                className="field w-auto py-2"
                            />
                        </div>
                    )}
                </div>

                <Toggle
                    on={prefs.budget_enabled}
                    onChange={(v) => edit({ budget_enabled: v })}
                    label="Budget alerts"
                    hint="At 80% and 100% of your monthly budget"
                />
                <Toggle
                    on={prefs.recurring_enabled}
                    onChange={(v) => edit({ recurring_enabled: v })}
                    label="Recurring expenses"
                    hint="A heads-up the evening before one is due"
                />
                <Toggle
                    on={prefs.trip_enabled}
                    onChange={(v) => edit({ trip_enabled: v })}
                    label="Trip summary"
                    hint="Daily spending update while a trip is in progress"
                />
            </div>

            {error && <p className="text-sm text-rose-600">{error}</p>}
            {q.error && <p className="text-sm text-rose-600">{(q.error as Error).message}</p>}

            <div className="flex gap-2">
                <button onClick={test} disabled={!connected || busy === 'test'} className="btn btn-secondary">
                    {busy === 'test' ? 'Sending…' : 'Send test'}
                </button>
                <button onClick={saveAll} disabled={!changed || busy === 'save'} className="btn btn-primary flex-1">
                    {busy === 'save' ? 'Saving…' : 'Save'}
                </button>
            </div>
        </section>
    )
}