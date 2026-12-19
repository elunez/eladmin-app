import { request } from '@/utils/request'
import type { NoticeSaveReq, PageResult, UserNoticeVo } from '@/types/api'

/** 分页查询当前用户站内信与公告 */
export function getMyNotices(
  params: { read?: boolean; type?: string; page: number; size: number },
  silentError = false
) {
  return request<PageResult<UserNoticeVo>>({
    url: 'api/notices/mine',
    method: 'GET',
    params,
    silentError
  })
}

/** 获取当前用户未读消息数量 */
export function getUnreadCount() {
  return request<{ count: number }>({
    url: 'api/notices/mine/unread-count',
    method: 'GET',
    silentError: true
  })
}

/** 获取单条消息详情并自动标为已读 */
export function getMyNoticeDetail(id: number) {
  return request<UserNoticeVo>({
    url: `api/notices/mine/${id}`,
    method: 'GET'
  })
}

/** 标记单条消息已读 */
export function markNoticeRead(id: number) {
  return request<void>({
    url: `api/notices/mine/${id}/read`,
    method: 'PUT'
  })
}

/** 全部消息一键标为已读 */
export function markAllNoticeRead() {
  return request<void>({
    url: 'api/notices/mine/read-all',
    method: 'PUT'
  })
}

/** 管理员新增并立即发布通知公告 */
export function createAndPublishNotice(data: NoticeSaveReq) {
  return request<void>({
    url: 'api/notices/publish',
    method: 'POST',
    data
  })
}

/** 获取一次性 WebSocket 握手票据 */
export function getNoticeSocketTicket() {
  return request<{ ticket: string }>({
    url: 'auth/websocket-ticket',
    method: 'POST',
    params: { channel: 'notice' },
    silentError: true
  })
}
