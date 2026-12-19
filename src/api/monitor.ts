import { request } from '@/utils/request'
import type { RedisMonitorVo, ServerMonitorVo } from '@/types/api'

/** 获取服务器宿主机 + JVM 监控指标 */
export function getServerMonitor(silentError = false) {
  return request<ServerMonitorVo>({
    url: 'api/monitor',
    method: 'GET',
    silentError
  })
}

/** 获取 Redis 缓存监控指标 */
export function getRedisMonitor(silentError = false) {
  return request<RedisMonitorVo>({
    url: 'api/monitor/redis',
    method: 'GET',
    silentError
  })
}
