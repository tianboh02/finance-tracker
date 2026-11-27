import { useSyncExternalStore } from 'react'

export type Mode = 'system' | 'light' | 'dark'

const KEY = 'theme'
const mq = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

let mode: Mode = 'system'
try {
    mode = (localStorage.getItem(KEY) as Mode) || 'system'
} catch {
    mode = 'system'
}

function apply() {
    const dark = mode === 'dark' || (mode === 'system' && mq.matches)
    document.documentElement.classList.toggle('dark', dark)
}

mq.addEventListener('change', () => {
    if (mode === 'system') apply()
})
apply()

export function setMode(m: Mode) {
    mode = m
    try {
        localStorage.setItem(KEY, m)
    } catch {
        // storage unavailable, the choice just won't persist
    }
    apply()
    listeners.forEach((l) => l())
}

const subscribe = (cb: () => void) => {
    listeners.add(cb)
    return () => {
        listeners.delete(cb)
    }
}

export function useTheme() {
    const current = useSyncExternalStore(subscribe, () => mode)
    const cycle = () => setMode(current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system')
    return { mode: current, cycle }
}