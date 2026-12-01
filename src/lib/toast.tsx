import { useSyncExternalStore } from 'react'

type ToastAction = { label: string; run: () => void | Promise<void> }
type Tone = 'default' | 'error'
type Options = { action?: ToastAction; tone?: Tone; duration?: number }
type Item = { id: number; message: string; action?: ToastAction; tone: Tone }

// A small global store, so a toast still shows even if the screen that raised it has closed
let items: Item[] = []
let nextId = 1
const listeners = new Set<() => void>()
const timers = new Map<number, number>()

const emit = () => listeners.forEach((l) => l())

function dismiss(id: number) {
    const t = timers.get(id)
    if (t !== undefined) window.clearTimeout(t)
    timers.delete(id)
    items = items.filter((i) => i.id !== id)
    emit()
}

export function showToast(message: string, options: Options = {}) {
    const id = nextId++
    items = [...items.slice(-2), { id, message, action: options.action, tone: options.tone ?? 'default' }]
    emit()
    timers.set(id, window.setTimeout(() => dismiss(id), options.duration ?? 6000))
}

const subscribe = (cb: () => void) => {
    listeners.add(cb)
    return () => {
        listeners.delete(cb)
    }
}
const snapshot = () => items

function Toaster() {
    const list = useSyncExternalStore(subscribe, snapshot, snapshot)

    const act = (item: Item) => {
        dismiss(item.id)
        Promise.resolve(item.action?.run()).catch((e: Error) =>
            showToast(e.message || 'Something went wrong', { tone: 'error' })
        )
    }

    return (
        <div
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6"
        >
            {list.map((i) => (
                <div
                    key={i.id}
                    role="status"
                    className={`anim-pop pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl px-4 py-3 text-sm shadow-lg ${i.tone === 'error' ? 'bg-rose-600 text-white' : 'bg-hero text-white'
                        }`}
                >
                    <span className="min-w-0 flex-1">{i.message}</span>
                    {i.action && (
                        <button onClick={() => act(i)} className="shrink-0 font-semibold text-[#9be0c4]">
                            {i.action.label}
                        </button>
                    )}
                </div>
            ))}
        </div>
    )
}

// Kept so App.tsx does not need to change
export function ToastProvider({ children }: { children: React.ReactNode }) {
    return (
        <>
            {children}
            <Toaster />
        </>
    )
}

const api = { show: showToast }
export const useToast = () => api