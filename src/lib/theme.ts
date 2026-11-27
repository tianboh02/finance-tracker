import { useEffect, useState } from 'react'

type Mode = 'system' | 'light' | 'dark'
const KEY = 'theme'
const query = () => window.matchMedia('(prefers-color-scheme: dark)')

function apply(mode: Mode) {
    const dark = mode === 'dark' || (mode === 'system' && query().matches)
    document.documentElement.classList.toggle('dark', dark)
}

export function useTheme() {
    const [mode, setMode] = useState<Mode>(() => (localStorage.getItem(KEY) as Mode) || 'system')

    useEffect(() => {
        localStorage.setItem(KEY, mode)
        apply(mode)
        if (mode !== 'system') return
        const mq = query()
        const onChange = () => apply('system')
        mq.addEventListener('change', onChange)
        return () => mq.removeEventListener('change', onChange)
    }, [mode])

    const cycle = () => setMode((m) => (m === 'system' ? 'light' : m === 'light' ? 'dark' : 'system'))
    return { mode, cycle }
}