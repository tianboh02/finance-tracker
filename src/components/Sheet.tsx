import { useEffect, useId } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'

type Props = {
    title: string
    subtitle?: string
    onClose: () => void
    onSubmit: (e: React.FormEvent) => void
    children: React.ReactNode
}

export default function Sheet({ title, subtitle, onClose, onSubmit, children }: Props) {
    const titleId = useId()

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        const prev = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            window.removeEventListener('keydown', onKey)
            document.body.style.overflow = prev
        }
    }, [onClose])

    return createPortal(
        <div
            className="anim-fade fixed inset-0 z-50 flex items-end bg-black/50 lg:items-center lg:justify-center lg:p-6"
            // Only a press that starts on the backdrop closes the sheet, so dragging
            // to select text and releasing outside the form no longer loses your input
            onPointerDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <form
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onSubmit={onSubmit}
                className="anim-sheet bg-card max-h-[92vh] w-full space-y-4 overflow-y-auto rounded-t-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:mx-auto sm:max-w-md lg:max-w-lg lg:rounded-2xl lg:pb-5"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 id={titleId} className="font-display text-xl font-semibold">{title}</h2>
                        {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="-mr-1 rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    >
                        <Icon name="close" />
                    </button>
                </div>
                {children}
            </form>
        </div>,
        document.body
    )
}