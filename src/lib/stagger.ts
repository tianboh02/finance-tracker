import type { CSSProperties } from 'react'

export const stagger = (i: number) => ({ '--i': Math.min(i, 12) }) as CSSProperties