/** 后端通用分页响应体 */
export interface PageResult<T> {
  content: T[]
  totalElements: number
}

/** 验证码接口响应 */
export interface CaptchaResponse {
  captchaEnabled?: boolean
  img?: string
  uuid?: string
}

/** 当前登录用户基本信息 */
export interface UserProfile {
  id: number
  username: string
  nickName: string
  gender?: string
  phone?: string
  email?: string
  avatarName?: string
  pwdResetTime?: string
  isAdmin?: boolean
  dept?: {
    id?: number
    name?: string
  }
}

/** /auth/info 返回结构 */
export interface AuthInfoResponse {
  user: UserProfile
  roles: string[]
  permissions: string[]
  authorities?: Array<{ authority: string }>
}

/** /auth/login 返回结构 */
export interface LoginResponse {
  token: string
  user: AuthInfoResponse
}

/** 角色实体 */
export interface RoleItem {
  id: number
  name: string
  code?: string
  dataScope?: string
  description?: string
}

/** 岗位实体 */
export interface JobItem {
  id: number
  name: string
}

/** 部门实体 */
export interface DeptItem {
  id: number
  pid?: number | null
  name: string
  enabled?: boolean
  subCount?: number
  hasChildren?: boolean
  leaf?: boolean
}

/** 用户管理列表项 */
export interface SysUser {
  id: number
  username: string
  nickName: string
  gender?: string
  phone?: string
  email?: string
  avatarName?: string
  enabled: boolean
  deptId?: number
  dept?: DeptItem
  roles?: RoleItem[]
  jobs?: JobItem[]
  createTime?: string
  canEdit?: boolean
  canDelete?: boolean
  canAssignRole?: boolean
  canResetPwd?: boolean
}

/** 重置密码结果 */
export interface PasswordResetResult {
  username: string
  password: string
}

/** 个人站内信与通知公告视图对象 */
export interface UserNoticeVo {
  id: number
  title: string
  type: 'NOTICE' | 'ANNOUNCEMENT' | string
  level: 'NORMAL' | 'IMPORTANT' | 'URGENT' | string
  content: string
  targetType: 'ALL' | 'USER' | string
  publishTime?: string
  createBy?: string
  read: boolean
  readTime?: string
}

/** 新增/发布公告请求体 */
export interface NoticeSaveReq {
  id?: number
  title: string
  type: 'NOTICE' | 'ANNOUNCEMENT'
  level: 'NORMAL' | 'IMPORTANT' | 'URGENT'
  content: string
  targetType: 'ALL' | 'USER'
  targetUserIds?: number[]
}

/** 服务监控响应体（ServerMonitorVo） */
export interface ServerMonitorVo {
  sys?: {
    os?: string
    arch?: string
    ip?: string
    day?: string
    osUptime?: string
    startTime?: string
  }
  cpu?: {
    name?: string
    coreNumber?: number
    logicNumber?: number
    used?: number
    user?: number
    sys?: number
    iowait?: number
    idle?: number
    loadAverage?: number[]
  }
  memory?: {
    total?: string
    used?: string
    available?: string
    usageRate?: number
  }
  swap?: {
    total?: string
    used?: string
    available?: string
    usageRate?: number
  }
  disk?: {
    total?: string
    used?: string
    available?: string
    usageRate?: number
  }
  disks?: Array<{
    mount?: string
    type?: string
    total?: string
    used?: string
    available?: string
    usageRate?: number
  }>
  jvm?: {
    name?: string
    version?: string
    uptime?: string
    heapTotal?: string
    heapMax?: string
    heapUsed?: string
    heapFree?: string
    heapUsageRate?: number
    nonHeapUsed?: string
    threadCount?: number
    gcCount?: number
    gcTimeMs?: number
  }
  time?: string
  timestamp?: number
}

/** Redis 缓存监控响应体（RedisMonitorVo） */
export interface RedisMonitorVo {
  server?: {
    version?: string
    mode?: string
    port?: string
    role?: string
    uptime?: string
    aofEnabled?: boolean
    rdbLastStatus?: string
  }
  memory?: {
    used?: string
    usedMb?: number
    peak?: string
    max?: string
    usageRate?: number
    rss?: string
    fragmentationRatio?: number
    policy?: string
  }
  stats?: {
    dbSize?: number
    connectedClients?: number
    blockedClients?: number
    maxClients?: number
    instantaneousOpsPerSec?: number
    inputKbps?: number
    outputKbps?: number
    keyspaceHits?: number
    keyspaceMisses?: number
    hitRate?: number
    expiredKeys?: number
    evictedKeys?: number
    totalCommandsProcessed?: number
    totalConnectionsReceived?: number
  }
  keyspaces?: Array<{
    db: string
    keys: number
    expires: number
    avgTtlMs: number
  }>
  commandStats?: Array<{
    name: string
    calls: number
    usec: number
    usecPerCall: number
  }>
  time?: string
  timestamp?: number
}

/** 在线用户项（OnlineUserDto） */
export interface OnlineUserDto {
  sessionId: string
  userName: string
  nickName?: string
  dept?: string
  browser?: string
  ip?: string
  address?: string
  loginTime?: string
}

/** 定时任务实体（QuartzJob） */
export interface QuartzJob {
  id: number
  jobName: string
  beanName: string
  methodName: string
  params?: string
  cronExpression: string
  isPause: boolean
  personInCharge?: string
  email?: string
  subTask?: string
  pauseAfterFailure?: boolean
  description?: string
  createTime?: string
}

/** 定时任务执行日志（QuartzLog） */
export interface QuartzLog {
  id: number
  jobName: string
  beanName: string
  methodName: string
  params?: string
  cronExpression?: string
  isSuccess: boolean
  exceptionDetail?: string
  time: number
  createTime?: string
}

/** 系统操作/异常日志（SysLog） */
export interface SysLog {
  id: number
  username?: string
  description?: string
  method?: string
  params?: string
  logType?: string
  requestIp?: string
  address?: string
  browser?: string
  time?: number
  exceptionDetail?: string
  createTime?: string
}

/** 系统登录日志（SysLoginLog） */
export interface SysLoginLog {
  id: number
  username?: string
  status: boolean
  msg?: string
  requestIp?: string
  address?: string
  browser?: string
  os?: string
  createTime?: string
  locked?: boolean
}
