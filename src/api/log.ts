import { request } from '@/utils/request'
import type { PageResult, SysLog, SysLoginLog } from '@/types/api'

/** 分页查询系统异常日志 */
export function getErrorLogs(params: { blurry?: string; page: number; size: number }, silentError = false) {
  return request<PageResult<SysLog>>({
    url: 'api/logs/error',
    method: 'GET',
    params,
    silentError
  })
}

/** 获取单条异常日志完整堆栈详情 */
export function getErrorDetail(id: number) {
  return request<{ exception?: string }>({
    url: `api/logs/error/${id}`,
    method: 'GET'
  })
}

/** 分页查询系统登录日志 */
export function getLoginLogs(params: { blurry?: string; status?: boolean; page: number; size: number }, silentError = false) {
  return request<PageResult<SysLoginLog>>({
    url: 'api/login-logs',
    method: 'GET',
    params,
    silentError
  })
}

/** 管理员手动解锁被登录失败锁定的账号 */
export function unlockAccount(username: string) {
  return request<void>({
    url: 'api/login-logs/unlock',
    method: 'DELETE',
    params: { username }
  })
}

/** 查询当前登录用户的个人操作日志 */
export function getUserLogs(params: { blurry?: string; page: number; size: number }) {
  return request<PageResult<SysLog>>({
    url: 'api/logs/user',
    method: 'GET',
    params
  })
}

/** 查询当前登录用户的个人登录记录 */
export function getUserLoginLogs(params: { blurry?: string; status?: boolean; page: number; size: number }) {
  return request<PageResult<SysLoginLog>>({
    url: 'api/login-logs/user',
    method: 'GET',
    params
  })
}
