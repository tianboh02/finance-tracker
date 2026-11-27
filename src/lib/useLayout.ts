import { useOutletContext } from 'react-router-dom'
import type { Transaction } from '../types'

export type LayoutContext = {
    // open the add/edit sheet. Pass a transaction to edit it, or a date to prefill
    openSheet: (tx?: Transaction, date?: string) => void
}

export const useLayout = () => useOutletContext<LayoutContext>()