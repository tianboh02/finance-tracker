import { useOutletContext } from 'react-router-dom'
import type { Trip } from '../types'
import type { LayoutContext } from './useLayout'

export type TripCtx = { trip: Trip; openSheet: LayoutContext['openSheet'] }
export const useTripCtx = () => useOutletContext<TripCtx>()