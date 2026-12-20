export const API_MODE: 'mock' | 'live' = import.meta.env.VITE_API_MODE === 'live' ? 'live' : 'mock'

export const WEBHOOK_PREFIX: string = (import.meta.env.VITE_WEBHOOK_PREFIX || '/webhook').replace(/\/$/, '')

/** Contract: 5 MB = 5 × 1024 × 1024 bytes per file. */
export const MAX_FILE_BYTES = 5 * 1024 * 1024
