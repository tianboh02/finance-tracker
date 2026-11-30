export const appBase = () => `${window.location.origin}${import.meta.env.BASE_URL}`

export const inviteLink = (code: string) => `${appBase()}friend-invite/${code}`

// A full link for an in-app route such as "/friend-invite/abc" (defaults to the app home)
export const linkForPath = (path?: string) =>
    `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}${path ?? '/'}`

// Best-effort: chat apps and social apps open links in their own built-in browser
export function isInAppBrowser(ua: string = navigator.userAgent): boolean {
    return (
        /Telegram|FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly|Twitter|LinkedInApp|Pinterest/i.test(
            ua
        ) ||
        (/Android/i.test(ua) && /; wv\)/.test(ua))
    )
}

// Returns true if copied. Falls back to a prompt the person can copy from.
export async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text)
        return true
    } catch {
        window.prompt('Copy this link:', text)
        return false
    }
}