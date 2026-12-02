import { useState } from 'react'
import QrCode from './QrCode'
import { copyText } from '../lib/links'

const SHARE_TEXT =
    'Join my group on Monovra to split our expenses. If the link opens inside Telegram or another app, tap the ⋯ menu and choose "Open in browser" before signing in.'

type Props = {
    link: string
    code: string
    canReset: boolean
    resetting: boolean
    onReset: () => void
}

export default function GroupInvite({ link, code, canReset, resetting, onReset }: Props) {
    const [copied, setCopied] = useState(false)
    const [qr, setQr] = useState(false)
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
            await navigator.share({ title: 'Join my Monovra group', text: SHARE_TEXT, url: link })
        } catch (e) {
            // closing the share sheet counts as an AbortError, which is fine
            if ((e as DOMException).name !== 'AbortError') setNote('Sharing failed. Use Copy instead.')
        }
    }

    const outline =
        'flex flex-1 items-center justify-center rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 active:scale-[0.98]'

    return (
        <div className="space-y-3">
            <div className="flex gap-2">
                <input
                    readOnly
                    value={link}
                    onFocus={(e) => e.currentTarget.select()}
                    className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-2.5 text-xs outline-none"
                />
                <button type="button" onClick={copy} className="btn btn-primary shrink-0">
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

            <div className="space-y-1.5 text-xs text-slate-400">
                <p>
                    Or share the code: <code className="break-all font-semibold text-slate-600">{code}</code>
                </p>
                {canReset && (
                    <button
                        type="button"
                        disabled={resetting}
                        onClick={() =>
                            confirm(
                                'Reset the invite link?\n\nThe current link, code and QR code stop working straight away. People already in the group stay.'
                            ) && onReset()
                        }
                        className="font-medium text-slate-500 disabled:opacity-50"
                    >
                        {resetting ? 'Resetting…' : 'Reset link'}
                    </button>
                )}
            </div>
        </div>
    )
}