import { createPinia } from 'pinia'

export const pinia = createPinia()

export { useAppStore } from './app'
export { useUserStore } from './user'
export { useNoticeStore } from './notice'
