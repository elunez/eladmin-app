import { request } from '@/utils/request'
import type { PageResult, QuartzJob, QuartzLog } from '@/types/api'

/** 分页查询定时任务 */
export function getJobs(params: { jobName?: string; isPause?: boolean; page: number; size: number }) {
  return request<PageResult<QuartzJob>>({
    url: 'api/jobs',
    method: 'GET',
    params
  })
}

/** 切换定时任务暂停/恢复状态 */
export function toggleJobPause(id: number) {
  return request<void>({
    url: `api/jobs/${id}`,
    method: 'PUT'
  })
}

/** 立即触发执行一次指定定时任务 */
export function execJob(id: number) {
  return request<void>({
    url: `api/jobs/exec/${id}`,
    method: 'PUT'
  })
}

/** 分页查询定时任务执行日志 */
export function getJobLogs(params: { jobName?: string; isSuccess?: boolean; page: number; size: number }) {
  return request<PageResult<QuartzLog>>({
    url: 'api/jobs/logs',
    method: 'GET',
    params
  })
}
