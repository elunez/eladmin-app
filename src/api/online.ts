import { request } from '@/utils/request'
import type { OnlineUserDto, PageResult } from '@/types/api'

/** 分页查询在线用户列表 */
export function getOnlineUsers(params: { username?: string; page: number; size: number }, silentError = false) {
  return request<PageResult<OnlineUserDto>>({
    url: 'auth/online',
    method: 'GET',
    params,
    silentError
  })
}

/** 强退指定在线会话（sessionId 集合） */
export function kickOutUsers(sessionIds: string[]) {
  return request<void>({
    url: 'auth/online',
    method: 'DELETE',
    data: sessionIds
  })
}
