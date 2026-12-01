// deno-lint-ignore-file no-explicit-any
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SERVICE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const BOT = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? ''
const CRON_SECRET = Deno.env.get('CRON_SECRET') ?? ''
const APP_URL = Deno.env.get('APP_URL') ?? ''
const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com'

const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
const pushReady = !!(VAPID_PUBLIC && VAPID_PRIVATE)
if (pushReady) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE)

const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type Settings = {
    user_id: string
    timezone: string
    daily_enabled: boolean
    daily_time: string
    budget_enabled: boolean
    recurring_enabled: boolean
    trip_enabled: boolean
    telegram_chat_id: number | null
}
type Sub = { id: string; user_id: string; endpoint: string; p256dh: string; auth_key: string }

// ---------- dates (plain YYYY-MM-DD strings) ----------
const addDays = (d: string, n: number) => {
    const t = new Date(`${d}T00:00:00Z`)
    t.setUTCDate(t.getUTCDate() + n)
    return t.toISOString().slice(0, 10)
}
const daysBetween = (a: string, b: string) =>
    Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()

function localParts(now: Date, timeZone: string) {
    const f = new Intl.DateTimeFormat('en-CA', {
        timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })
    const p: Record<string, string> = {}
    for (const x of f.formatToParts(now)) p[x.type] = x.value
    return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) }
}

// Same rules as run_recurring() in the database
function dueOn(r: any, day: string): boolean {
    if (day < r.start_date) return false
    if (r.end_date && day > r.end_date) return false
    const [y, m, d] = day.split('-').map(Number)
    const sd = Number(r.start_date.split('-')[2])
    const sm = Number(r.start_date.split('-')[1])
    if (r.frequency === 'weekly') return daysBetween(r.start_date, day) % 7 === 0
    if (r.frequency === 'monthly') return d === Math.min(sd, daysInMonth(y, m))
    return m === sm && d === Math.min(sd, daysInMonth(y, m))
}

const money = (n: number, cur: string) => {
    try {
        return new Intl.NumberFormat('en-SG', { style: 'currency', currency: cur }).format(n)
    } catch {
        return `${cur} ${n.toFixed(2)}`
    }
}

// ---------- sending ----------
async function deliver(
    s: Pick<Settings, 'user_id' | 'telegram_chat_id'>,
    subs: Sub[],
    title: string,
    body: string
): Promise<boolean> {
    let ok = false

    if (s.telegram_chat_id && BOT) {
        try {
            const r = await fetch(`https://api.telegram.org/bot${BOT}/sendMessage`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    chat_id: s.telegram_chat_id,
                    text: `${title}\n${body}`,
                    disable_web_page_preview: true,
                }),
            })
            if (r.ok) ok = true
            else if (r.status === 403) {
                // The person blocked the bot or deleted the chat
                await db.from('notification_settings').update({ telegram_chat_id: null }).eq('user_id', s.user_id)
            } else {
                console.warn('Telegram send failed', r.status, await r.text())
            }
        } catch (e) {
            console.warn('Telegram error', e)
        }
    }

    if (pushReady) {
        const payload = JSON.stringify({ title, body, url: APP_URL })
        for (const sub of subs) {
            try {
                await webpush.sendNotification(
                    { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
                    payload
                )
                ok = true
            } catch (e: any) {
                if (e?.statusCode === 404 || e?.statusCode === 410) {
                    await db.from('push_subscriptions').delete().eq('id', sub.id)
                } else {
                    console.warn('Push error', e?.statusCode ?? e)
                }
            }
        }
    }
    return ok
}

async function claim(userId: string, kind: string, ref: string) {
    const { error } = await db.from('notification_log').insert({ user_id: userId, kind, ref })
    return !error
}
const release = (userId: string, kind: string, ref: string) =>
    db.from('notification_log').delete().match({ user_id: userId, kind, ref })

// ---------- what to send ----------
async function processUser(s: Settings, subs: Sub[], homeCur: string | undefined, now: Date): Promise<number> {
    const { date: today, minutes } = localParts(now, s.timezone)
    let sent = 0

    const send = async (kind: string, ref: string, title: string, body: string) => {
        if (!(await claim(s.user_id, kind, ref))) return
        if (await deliver(s, subs, title, body)) sent++
        else await release(s.user_id, kind, ref)
    }

    const [h, m] = s.daily_time.split(':').map(Number)
    const sinceDaily = minutes - (h * 60 + m)
    const inDailyWindow = sinceDaily >= 0 && sinceDaily < 60
    const daytime = minutes >= 8 * 60 && minutes < 22 * 60

    // Budget alerts: once at 80% and once at 100% each month
    if (s.budget_enabled && daytime) {
        const monthStart = `${today.slice(0, 7)}-01`
        const { data: bs } = await db
            .from('budgets').select('month, amount, currency')
            .eq('user_id', s.user_id).lte('month', monthStart)
            .order('month', { ascending: false }).limit(1)
        const b = bs?.[0]
        if (b && Number(b.amount) > 0 && (!homeCur || b.currency === homeCur)) {
            const [y, mo] = today.split('-').map(Number)
            const monthEnd = `${today.slice(0, 7)}-${String(daysInMonth(y, mo)).padStart(2, '0')}`
            const { data: tx } = await db
                .from('transactions').select('amount')
                .eq('user_id', s.user_id).eq('currency', b.currency)
                .gte('date', monthStart).lte('date', monthEnd)
            const spent = (tx ?? []).reduce((a: number, r: any) => a + Number(r.amount), 0)
            const budget = Number(b.amount)
            const pct = (spent / budget) * 100

            if (pct >= 100) {
                const over = spent - budget
                await send(
                    'budget_100', monthStart, 'Monthly budget reached',
                    over > 0
                        ? `You are over budget by ${money(over, b.currency)} (${money(spent, b.currency)} of ${money(budget, b.currency)}).`
                        : `You have used all of your ${money(budget, b.currency)} budget.`
                )
            } else if (pct >= 80) {
                await send(
                    'budget_80', monthStart, 'Budget heads-up',
                    `You have used ${Math.floor(pct)}% of this month's budget: ${money(spent, b.currency)} of ${money(budget, b.currency)}. ${money(budget - spent, b.currency)} left.`
                )
            }
        }
    }

    // Daily reminder, only if nothing was logged today
    if (s.daily_enabled && inDailyWindow) {
        const { count } = await db
            .from('transactions').select('id', { count: 'exact', head: true })
            .eq('user_id', s.user_id).eq('date', today)
        if (!count) {
            await send('daily', today, 'Log today\'s spending', 'You have not added any expenses today. It only takes a few seconds.')
        }
    }

    // Recurring expenses due tomorrow, sent in the evening
    if (s.recurring_enabled && minutes >= 18 * 60 && minutes < 22 * 60) {
        const tomorrow = addDays(today, 1)
        const { data: rules } = await db
            .from('recurring_expenses')
            .select('amount, currency, note, category, frequency, start_date, end_date')
            .eq('user_id', s.user_id).eq('active', true)
        const due = (rules ?? []).filter((r: any) => dueOn(r, tomorrow))
        if (due.length > 0) {
            await send(
                'recurring', tomorrow, 'Coming up tomorrow',
                due.map((r: any) => `${r.note || r.category}: ${money(Number(r.amount), r.currency)}`).join('\n')
            )
        }
    }

    // Trip summary for trips in progress
    if (s.trip_enabled && inDailyWindow) {
        const { data: trips } = await db
            .from('trips').select('id, name, flag, currency, start_date, end_date, budget')
            .eq('user_id', s.user_id).lte('start_date', today).gte('end_date', today)
        for (const t of trips ?? []) {
            const { data: ex } = await db.from('trip_expenses').select('amount, date').eq('trip_id', t.id)
            const rows = ex ?? []
            const spent = rows.reduce((a: number, r: any) => a + Number(r.amount), 0)
            const todaySpent = rows.filter((r: any) => r.date === today).reduce((a: number, r: any) => a + Number(r.amount), 0)
            const day = daysBetween(t.start_date, today) + 1
            const total = daysBetween(t.start_date, t.end_date) + 1
            let body = `Today: ${money(todaySpent, t.currency)}\nSpent so far: ${money(spent, t.currency)}`
            if (t.budget) {
                body += `\nLeft: ${money(Number(t.budget) - spent, t.currency)} of ${money(Number(t.budget), t.currency)}`
            }
            await send('trip', `${t.id}:${today}`, `${t.flag} ${t.name} · Day ${day} of ${total}`, body)
        }
    }

    return sent
}

// ---------- entry point ----------
Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
    const json = (b: unknown, status = 200) =>
        new Response(JSON.stringify(b), { status, headers: { ...cors, 'content-type': 'application/json' } })

    let body: any = {}
    try {
        body = await req.json()
    } catch {
        // empty body
    }

    // Test mode: a signed-in person sends themselves a message
    if (body?.test) {
        const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
        if (!token) return json({ error: 'Not signed in' }, 401)
        const { data: u, error } = await db.auth.getUser(token)
        if (error || !u?.user) return json({ error: 'Not signed in' }, 401)

        const { data: s } = await db.from('notification_settings').select('*').eq('user_id', u.user.id).maybeSingle()
        const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', u.user.id)
        const chat = s?.telegram_chat_id ?? null
        if (!chat && !(subs?.length)) return json({ sent: false, telegram: false, push: 0 })

        const ok = await deliver({ user_id: u.user.id, telegram_chat_id: chat }, subs ?? [], 'Monovra', 'Notifications are working ✅')
        return json({ sent: ok, telegram: !!chat, push: subs?.length ?? 0 })
    }

    // Scheduled mode (called by pg_cron)
    if (!CRON_SECRET || req.headers.get('x-cron-secret') !== CRON_SECRET) {
        return json({ error: 'forbidden' }, 403)
    }

    const { data: all } = await db.from('notification_settings').select('*')
    const { data: subsAll } = await db.from('push_subscriptions').select('*')
    const { data: profs } = await db.from('profiles').select('user_id, home_currency')

    const subsBy = new Map<string, Sub[]>()
    for (const sub of (subsAll ?? []) as Sub[]) subsBy.set(sub.user_id, [...(subsBy.get(sub.user_id) ?? []), sub])
    const currencyBy = new Map<string, string>((profs ?? []).map((p: any) => [p.user_id, p.home_currency]))

    const now = new Date()
    let users = 0
    let sent = 0
    for (const s of (all ?? []) as Settings[]) {
        const subs = subsBy.get(s.user_id) ?? []
        if (!s.telegram_chat_id && subs.length === 0) continue
        users++
        try {
            sent += await processUser(s, subs, currencyBy.get(s.user_id), now)
        } catch (e) {
            console.error('notify failed for a user', e)
        }
    }
    return json({ users, sent })
})