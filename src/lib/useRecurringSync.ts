import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { runRecurring } from '../api/recurring'
import { useAuth } from '../auth/AuthProvider'

const MIN_GAP_MS = 30 * 60 * 1000

// Adds any recurring expenses that came due since the app was last open
export function useRecurringSync() {
    const qc = useQueryClient()
    const { user } = useAuth()
    const uid = user?.id
    const last = useRef(0)

    useEffect(() => {
        if (!uid) return
        let live = true

        const run = async () => {
            if (Date.now() - last.current < MIN_GAP_MS) return
            last.current = Date.now()
            try {
                const added = await runRecurring()
                if (live && added > 0) {
                    for (const k of ['transactions', 'monthly', 'usuals']) qc.invalidateQueries({ queryKey: [k] })
                }
            } catch (e) {
                last.current = 0
                console.warn('Recurring sync failed', e)
            }
        }

        run()
        const onVisible = () => document.visibilityState === 'visible' && run()
        document.addEventListener('visibilitychange', onVisible)
        return () => {
            live = false
            document.removeEventListener('visibilitychange', onVisible)
        }
    }, [uid, qc])
}