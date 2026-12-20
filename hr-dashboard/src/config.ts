export const API_MODE: 'mock' | 'live' = import.meta.env.VITE_API_MODE === 'live' ? 'live' : 'mock'

export const WEBHOOK_PREFIX: string = (import.meta.env.VITE_WEBHOOK_PREFIX || '/webhook').replace(/\/$/, '')

/** Score spread (max − min) at which the dashboard warns that the agents disagree. */
export const DISAGREEMENT_SPREAD = 2

/** How often the list refreshes itself, so new and processed candidates show up. */
export const LIST_REFRESH_MS = 15_000
