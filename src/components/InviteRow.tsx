import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import QrCode from './QrCode'
import { copyText, inviteLink } from '../lib/links'
import type { Invite } from '../lib/friendTypes'

const SHARE_TEXT =
    'Join me on Monovra so we can share our spending. If the link opens inside Telegram or another app, tap the ⋯ menu and choose "Open in browser" before signing in.'

type Props = {
    invite: Invite
    defaultQr?: boolean
    busy?: boolean
    onRevoke: () => void
    onRegenerate: () => void
}

export default function InviteRow({ invite, defaultQr = false, busy = false, onRevoke, onRegenerate }: Props) {
    const link = inviteLink(invite.code)
    const [copied, setCopied] = useState(false)
    const [qr, setQr] = useState(defaultQr)
    const [note, setNote] = useState('')
    const canShare = typeof navigator.share === 'function'

    const copy = async () => {
        const ok = await copyText(link)
        if (ok) {
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
        }
    }

    const share = async () => {
        setNote('')
        try {
            await navigator.share({ title: 'Monovra friend invite', text: SHARE_TEXT, url: link })
        } catch (e) {
            // closing the share sheet counts as an AbortError, which is fine
            if ((e as DOMException).name !== 'AbortError') setNote('Sharing failed. Use Copy instead.')
        }
    }

    const outline =
        'flex flex-1 items-center justify-center rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition active:scale-[0.98]'

    return (
        <div className="space-y-3">
            <div className="flex gap-2">
                <input
                    readOnly
                    value={link}
                    onFocus={(e) => e.currentTarget.select()}
                    className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-2.5 text-xs outline-none"
                />
                <button
                    type="button"
                    onClick={copy}
                    className="shrink-0 rounded-xl bg-accent-600 px-4 text-sm font-semibold text-white"
                >
                    {copied ? 'Copied' : 'Copy'}
                </button>
            </div>

            <div className="flex gap-2">
                {canShare && (
                    <button type="button" onClick={share} className={outline}>
                        Share…
                    </button>
                )}
                <button type="button" onClick={() => setQr((v) => !v)} aria-expanded={qr} className={outline}>
                    {qr ? 'Hide QR code' : 'Show QR code'}
                </button>
            </div>

            {qr && (
                <div className="rounded-2xl bg-slate-100 p-4 text-center">
                    <QrCode value={link} />
                    <p className="mx-auto mt-3 max-w-xs text-xs text-slate-500">
                        Ask your friend to scan this with their phone's camera app. It opens in their normal browser, which
                        avoids sign-in problems inside chat apps.
                    </p>
                </div>
            )}

            {note && <p className="text-xs text-rose-600">{note}</p>}

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-400">
                <span>
                    {invite.uses} of {invite.max_uses} people joined · expires {format(parseISO(invite.expires_at), 'd MMM yyyy')}
                </span>
                <span className="flex gap-4">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                            confirm(
                                'Make a new link?\n\nThe current link and QR code stop working straight away. People who already connected stay connected.'
                            ) && onRegenerate()
                        }
                        className="font-medium text-slate-500 disabled:opacity-50"
                    >
                        New link
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                            confirm(
                                'Stop sharing this link?\n\nNobody can use it any more. People who already connected stay connected.'
                            ) && onRevoke()
                        }
                        className="font-medium text-rose-600 disabled:opacity-50"
                    >
                        Stop sharing
                    </button>
                </span>
            </div>
        </div>
    )
}