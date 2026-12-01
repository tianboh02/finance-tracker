// deno-lint-ignore-file no-explicit-any
import { createClient } from 'npm:@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SERVICE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const BOT = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? ''
const SECRET = Deno.env.get('TELEGRAM_WEBHOOK_SECRET') ?? ''

const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })

const reply = (chatId: number, text: string) =>
    fetch(`https://api.telegram.org/bot${BOT}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
    })

Deno.serve(async (req) => {
    // Only Telegram knows this secret
    if (!SECRET || req.headers.get('x-telegram-bot-api-secret-token') !== SECRET) {
        return new Response('forbidden', { status: 403 })
    }

    const update: any = await req.json().catch(() => null)
    const msg = update?.message
    if (!msg?.text || msg.chat?.type !== 'private') return new Response('ok')

    const chatId: number = msg.chat.id
    const text = String(msg.text).trim()

    if (text.startsWith('/start')) {
        const code = text.split(/\s+/)[1]?.trim()
        if (!code) {
            await reply(chatId, 'To connect this chat, open Monovra, go to Settings, Notifications, and tap Connect Telegram.')
            return new Response('ok')
        }
        const { data } = await db
            .from('notification_settings').select('user_id')
            .eq('telegram_link_code', code)
            .gt('telegram_link_expires', new Date().toISOString())
            .maybeSingle()

        if (!data) {
            await reply(chatId, 'That link has expired. Go back to Monovra and tap Connect Telegram again.')
        } else {
            // One chat belongs to one account
            await db.from('notification_settings').update({ telegram_chat_id: null }).eq('telegram_chat_id', chatId)
            await db
                .from('notification_settings')
                .update({ telegram_chat_id: chatId, telegram_link_code: null, telegram_link_expires: null })
                .eq('user_id', data.user_id)
            await reply(chatId, 'Connected ✅ You will get your Monovra reminders and budget alerts here. Send /stop to turn them off.')
        }
    } else if (text === '/stop') {
        await db.from('notification_settings').update({ telegram_chat_id: null }).eq('telegram_chat_id', chatId)
        await reply(chatId, 'Notifications are off for this chat. You can reconnect any time from Monovra settings.')
    } else {
        await reply(chatId, 'I only send notifications. Send /stop to turn them off, or manage everything in Monovra under Settings.')
    }
    return new Response('ok')
})