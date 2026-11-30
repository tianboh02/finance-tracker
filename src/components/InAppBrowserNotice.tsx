import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { copyText, isInAppBrowser, linkForPath } from '../lib/links'

export default function InAppBrowserNotice() {
    const location = useLocation()
    const from = (location.state as { from?: string } | null)?.from
    const inApp = isInAppBrowser()
    const fromChat = !!from && (from.startsWith('/friend-invite/') || from.startsWith('/join/'))
    const [copied, setCopied] = useState(false)

    if (!inApp && !fromChat) return null

    const copy = async () => {
        const ok = await copyText(linkForPath(from))
        if (ok) {
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
        }
    }

    return (
        <div
            className={`mt-4 space-y-2 rounded-xl p-3 text-sm ${inApp ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200' : 'bg-slate-100 text-slate-600'
                }`}
        >
            {inApp && <p className="font-semibold">This looks like a built-in browser</p>}
            <p>
                Google sign-in often fails inside chat apps like Telegram. Tap the ⋯ menu and choose "Open in browser", or
                copy the link and open it in Safari or Chrome.
            </p>
            <button
                type="button"
                onClick={copy}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#17372f] ring-1 ring-slate-200"
            >
                {copied ? 'Copied' : 'Copy link'}
            </button>
        </div>
    )
}