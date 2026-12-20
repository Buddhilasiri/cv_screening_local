import { API_MODE } from '../config'
import { liveApi } from './live'
import { mockApi } from './mock'

export const api = API_MODE === 'live' ? liveApi : mockApi
export * from './types'
