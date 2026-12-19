<template>
  <view class="page-root ops-page" :class="appStore.themeClass">
    <!-- 顶部栏 -->
    <view class="safe-top-header">
      <view class="nav-bar-inner">
        <text class="nav-title">运维监控</text>
        <view class="nav-right">
          <view
            v-if="activeTab === 'server' || activeTab === 'cache'"
            class="poll-pill"
            @tap="cyclePollInterval"
          >
            <text class="tabular">{{ pollLabel }}</text>
          </view>
          <view
            v-if="activeTab === 'online'"
            class="count-pill tabular"
          >
            <text>共 {{ onlineTotal }} 人在线</text>
          </view>
          <text
            v-if="activeTab === 'jobs'"
            class="nav-action-link"
            @tap="openJobLogs()"
          >
            执行日志
          </text>
          <view
            v-if="activeTab === 'server' || activeTab === 'cache'"
            class="refresh-btn"
            @tap="refreshActiveTab"
          >
            <AppIcon name="refresh" color="#1677ff" :size="24" :stroke-width="2.1" />
            <text class="refresh-txt">刷新</text>
          </view>
        </view>
      </view>

      <!-- 动态权限 5 段式切换条 -->
      <view v-if="visibleTabs.length > 0" class="ops-seg-strip">
        <view
          v-for="tab in visibleTabs"
          :key="tab.key"
          class="ops-seg-btn"
          :class="{ active: activeTab === tab.key }"
          @tap="switchTab(tab.key)"
        >
          <text>{{ tab.label }}</text>
        </view>
      </view>
    </view>

    <!-- 无任何运维权限时的友好引导 -->
    <view v-if="visibleTabs.length === 0" class="ops-body">
      <EmptyState
        title="当前账号未开通运维监控权限"
        description="如需巡检服务器、缓存、在线会话或定时任务，请联系超级管理员分配对应监控权限"
        action-text="返回工作台"
        @action="backToWorkbench"
      />
    </view>

    <!-- ==================== 03 服务监控 ==================== -->
    <view v-else-if="activeTab === 'server'" class="ops-body">
      <view class="el-card host-bar">
        <view class="host-row">
          <view class="host-left">
            <view class="live-dot" :class="{ paused: pollInterval === 0 }" />
            <text class="host-title">{{ serverData?.sys?.os || '采集主机信息中...' }}</text>
          </view>
          <StatusBadge v-if="serverData?.sys?.arch" :text="serverData.sys.arch" tone="slate" />
        </view>
        <view class="host-sub tabular">
          <text class="mono">IP {{ serverData?.sys?.ip || '-' }} · 运行 {{ serverData?.sys?.day || '-' }}</text>
          <text>负载 {{ formatLoadAverage(serverData?.cpu?.loadAverage) }}</text>
        </view>
      </view>

      <!-- 2x2 四维健康带 -->
      <view class="metric-grid">
        <view class="el-card metric-card">
          <view class="metric-head">
            <text class="metric-title">CPU 使用率</text>
            <StatusBadge :text="cpuHealth.label" :tone="cpuHealth.tone" />
          </view>
          <view class="metric-mid">
            <view class="metric-left">
              <text class="metric-val tabular">{{ formatPercent(serverData?.cpu?.used) }}<text class="metric-unit">%</text></text>
              <text class="metric-sub tabular ellipsis-1">
                {{ serverData?.cpu?.coreNumber || 0 }}核 · 用户 {{ formatPercent(serverData?.cpu?.user) }}%
              </text>
            </view>
            <RingGauge :percent="serverData?.cpu?.used || 0" :color="cpuHealth.color" :size="84" />
          </view>
        </view>

        <view class="el-card metric-card">
          <view class="metric-head">
            <text class="metric-title">系统内存</text>
            <StatusBadge :text="memHealth.label" :tone="memHealth.tone" />
          </view>
          <view class="metric-mid">
            <view class="metric-left">
              <text class="metric-val tabular">{{ formatPercent(serverData?.memory?.usageRate) }}<text class="metric-unit">%</text></text>
              <text class="metric-sub tabular ellipsis-1">
                {{ serverData?.memory?.used || '-' }} / {{ serverData?.memory?.total || '-' }}
              </text>
            </view>
            <RingGauge :percent="serverData?.memory?.usageRate || 0" :color="memHealth.color" :size="84" />
          </view>
        </view>

        <view class="el-card metric-card">
          <view class="metric-head">
            <text class="metric-title">JVM 堆内存</text>
            <StatusBadge :text="jvmHealth.label" :tone="jvmHealth.tone" />
          </view>
          <view class="metric-mid">
            <view class="metric-left">
              <text class="metric-val tabular">{{ formatPercent(serverData?.jvm?.heapUsageRate) }}<text class="metric-unit">%</text></text>
              <text class="metric-sub tabular ellipsis-1">
                {{ serverData?.jvm?.heapUsed || '-' }} / {{ serverData?.jvm?.heapMax || '-' }}
              </text>
            </view>
            <RingGauge :percent="serverData?.jvm?.heapUsageRate || 0" :color="jvmHealth.color" :size="84" />
          </view>
        </view>

        <view class="el-card metric-card">
          <view class="metric-head">
            <text class="metric-title">磁盘使用率</text>
            <StatusBadge :text="diskHealth.label" :tone="diskHealth.tone" />
          </view>
          <view class="metric-mid">
            <view class="metric-left">
              <text class="metric-val tabular">{{ formatPercent(serverData?.disk?.usageRate) }}<text class="metric-unit">%</text></text>
              <text class="metric-sub tabular ellipsis-1">
                {{ serverData?.disk?.used || '-' }} / {{ serverData?.disk?.total || '-' }}
              </text>
            </view>
            <RingGauge :percent="serverData?.disk?.usageRate || 0" :color="diskHealth.color" :size="84" />
          </view>
        </view>
      </view>

      <!-- CPU 与内存实时趋势图 -->
      <view class="el-card chart-card">
        <view class="chart-head">
          <view>
            <text class="chart-title">CPU 与内存实时趋势</text>
            <text class="chart-sub tabular">最近 {{ serverHistory.labels.length }} 次采样 · {{ serverData?.time || '--:--:--' }}</text>
          </view>
          <view class="legend-row">
            <view class="legend-item">
              <view class="legend-dot" style="background-color: #1677ff" />
              <text>CPU</text>
            </view>
            <view class="legend-item">
              <view class="legend-dot" style="background-color: #0d9488" />
              <text>内存</text>
            </view>
          </view>
        </view>
        <TrendChart
          canvas-id="serverTrendCanvas"
          :labels="serverHistory.labels"
          :series="serverTrendSeries"
          :max-val="100"
          unit="%"
          :height="155"
        />
      </view>

      <!-- 交换区与 JVM 运行明细 -->
      <view class="el-card info-strip tabular">
        <text class="strip-text">
          Swap {{ formatPercent(serverData?.swap?.usageRate) }}% ({{ serverData?.swap?.used || '0' }})
        </text>
        <text class="strip-text">活跃线程 {{ serverData?.jvm?.threadCount ?? '-' }}</text>
      </view>
    </view>

    <!-- ==================== 04 Redis 缓存监控 ==================== -->
    <view v-else-if="activeTab === 'cache'" class="ops-body">
      <view class="el-card host-bar">
        <view class="host-row">
          <view class="host-left">
            <view class="live-dot" :class="{ paused: pollInterval === 0 }" />
            <text class="host-title">Redis {{ redisData?.server?.version || '-' }}</text>
            <StatusBadge :text="redisModeLabel" tone="slate" />
            <StatusBadge :text="redisData?.server?.role === 'slave' ? '从节点' : '主节点'" tone="blue" />
          </view>
          <text v-if="redisData?.server?.port" class="mono host-ip">:{{ redisData.server.port }}</text>
        </view>
        <view class="host-sub tabular">
          <text>运行 {{ redisData?.server?.uptime || '-' }} · AOF {{ redisData?.server?.aofEnabled ? '已开启' : '未开启' }}</text>
          <text class="mono">{{ redisData?.memory?.policy || '-' }}</text>
        </view>
      </view>

      <!-- 2x2 Redis 指标卡 -->
      <view class="metric-grid">
        <view class="el-card metric-card">
          <view class="metric-head">
            <text class="metric-title">Redis 内存</text>
            <StatusBadge :text="redisMemHealth.label" :tone="redisMemHealth.tone" />
          </view>
          <view class="metric-mid">
            <view class="metric-left">
              <text class="metric-val metric-val--sm tabular">{{ redisData?.memory?.used || '-' }}</text>
              <text class="metric-sub tabular ellipsis-1">
                碎片率 {{ (redisData?.memory?.fragmentationRatio ?? 0).toFixed(2) }}
              </text>
            </view>
            <RingGauge :percent="redisData?.memory?.usageRate || 0" :color="redisMemHealth.color" :size="80" />
          </view>
        </view>

        <view class="el-card metric-card">
          <view class="metric-head">
            <text class="metric-title">瞬时吞吐</text>
            <StatusBadge text="实时" tone="blue" />
          </view>
          <view class="metric-stack">
            <text class="metric-val metric-val--sm tabular">
              {{ formatNumber(redisData?.stats?.instantaneousOpsPerSec) }}<text class="metric-unit">ops/s</text>
            </text>
            <text class="metric-sub tabular ellipsis-1">
              入 {{ (redisData?.stats?.inputKbps ?? 0).toFixed(1) }} / 出 {{ (redisData?.stats?.outputKbps ?? 0).toFixed(1) }} KB/s
            </text>
          </view>
        </view>

        <view class="el-card metric-card">
          <view class="metric-head">
            <text class="metric-title">缓存命中率</text>
            <StatusBadge :text="hitHealth.label" :tone="hitHealth.tone" />
          </view>
          <view class="metric-mid">
            <view class="metric-left">
              <text class="metric-val tabular">{{ formatPercent(redisData?.stats?.hitRate) }}<text class="metric-unit">%</text></text>
              <text class="metric-sub tabular ellipsis-1">
                淘汰 {{ formatNumber(redisData?.stats?.evictedKeys) }} · 过期 {{ formatNumber(redisData?.stats?.expiredKeys) }}
              </text>
            </view>
            <RingGauge :percent="redisData?.stats?.hitRate || 0" :color="hitHealth.color" :size="80" />
          </view>
        </view>

        <view class="el-card metric-card">
          <view class="metric-head">
            <text class="metric-title">Key 总数</text>
            <StatusBadge
              :text="(redisData?.stats?.blockedClients || 0) > 0 ? `阻塞 ${redisData?.stats?.blockedClients}` : '连接正常'"
              :tone="(redisData?.stats?.blockedClients || 0) > 0 ? 'amber' : 'green'"
            />
          </view>
          <view class="metric-stack">
            <text class="metric-val metric-val--sm tabular">{{ formatNumber(redisData?.stats?.dbSize) }}</text>
            <text class="metric-sub tabular ellipsis-1">
              连接 {{ redisData?.stats?.connectedClients ?? 0 }} / {{ redisData?.stats?.maxClients ?? '-' }}
            </text>
          </view>
        </view>
      </view>

      <!-- 高频命令 Top 5 横向排行 -->
      <view class="el-card rank-card">
        <view class="chart-head">
          <text class="chart-title">高频命令统计 Top 5</text>
          <text class="chart-sub">调用次数 / 均耗</text>
        </view>
        <view v-if="topCommands.length > 0" class="cmd-list">
          <view v-for="(cmd, idx) in topCommands" :key="cmd.name" class="cmd-item">
            <view class="cmd-row">
              <text class="cmd-name mono">{{ cmd.name.toUpperCase() }}</text>
              <text class="cmd-val tabular">
                <text class="cmd-count">{{ formatNumber(cmd.calls) }}</text> · {{ (cmd.usecPerCall / 1000).toFixed(2) }}ms
              </text>
            </view>
            <view class="cmd-track">
              <view
                class="cmd-fill"
                :style="{ width: `${cmd.barPercent}%`, backgroundColor: cmdColors[idx % cmdColors.length] }"
              />
            </view>
          </view>
        </view>
        <text v-else class="empty-inline">暂无命令统计数据</text>
      </view>
    </view>

    <!-- ==================== 05 在线用户与强退 ==================== -->
    <view v-else-if="activeTab === 'online'" class="ops-body">
      <view class="el-search-bar">
        <AppIcon name="search" color="#94a3b8" :size="30" />
        <input
          v-model="onlineQuery"
          class="el-search-input"
          placeholder="搜索用户名查询在线会话"
          placeholder-style="color: #94a3b8"
          confirm-type="search"
          @confirm="loadOnlineUsers(true)"
        />
        <text class="search-action" @tap="loadOnlineUsers(true)">搜索</text>
      </view>

      <view v-if="onlineList.length > 0" class="card-stack">
        <view v-for="item in onlineList" :key="item.sessionId" class="el-card session-card">
          <view class="session-head">
            <view class="session-user">
              <view class="user-avatar-chip">
                <text>{{ (item.nickName || item.userName || 'U').slice(0, 1) }}</text>
              </view>
              <view class="session-meta">
                <view class="name-row">
                  <text class="session-nick">{{ item.nickName || item.userName }}</text>
                  <text class="session-account mono">@{{ item.userName }}</text>
                </view>
                <text class="session-agent ellipsis-1">
                  {{ item.dept || '未分配部门' }} · {{ item.browser || '-' }}
                </text>
              </view>
            </view>

            <StatusBadge
              v-if="isCurrentSession(item)"
              text="当前会话"
              tone="blue"
            />
            <view
              v-else-if="canKickOnline"
              class="kick-btn"
              @tap="openKickConfirm(item)"
            >
              <text>强退</text>
            </view>
          </view>

          <view class="session-foot tabular">
            <text class="mono ellipsis-1">{{ item.ip || '-' }} · {{ item.address || '-' }}</text>
            <text class="session-time">{{ formatShortTime(item.loginTime) }}</text>
          </view>
        </view>
      </view>

      <EmptyState
        v-else-if="!loadingList"
        title="未找到匹配的在线用户"
        description="尝试清空搜索词或下拉刷新当前在线会话列表"
      />
    </view>

    <!-- ==================== 异常日志与登录日志（含账号解锁） ==================== -->
    <view v-else-if="activeTab === 'logs'" class="ops-body">
      <view class="sub-seg-row">
        <view
          v-if="canViewErrorLog"
          class="sub-chip"
          :class="{ active: logSubTab === 'error' }"
          @tap="switchLogSubTab('error')"
        >
          <text>异常日志</text>
        </view>
        <view
          v-if="canViewLoginLog"
          class="sub-chip"
          :class="{ active: logSubTab === 'login' }"
          @tap="switchLogSubTab('login')"
        >
          <text>登录日志与解锁</text>
        </view>
      </view>

      <view class="el-search-bar">
        <AppIcon name="search" color="#94a3b8" :size="30" />
        <input
          v-model="logQuery"
          class="el-search-input"
          :placeholder="logSubTab === 'error' ? '搜索异常描述、用户名或 IP' : '搜索用户名、IP 或提示信息'"
          placeholder-style="color: #94a3b8"
          confirm-type="search"
          @confirm="loadLogs(true)"
        />
        <text class="search-action" @tap="loadLogs(true)">搜索</text>
      </view>

      <!-- 异常日志列表 -->
      <view v-if="logSubTab === 'error'" class="card-stack">
        <view
          v-for="err in errorLogList"
          :key="err.id"
          class="el-card log-item-card is-error"
          @tap="openErrorDetail(err)"
        >
          <view class="log-item-head">
            <view class="log-title-wrap">
              <StatusBadge text="ERROR" tone="red" />
              <text class="log-item-title ellipsis-1">{{ err.description || '接口异常' }}</text>
            </view>
            <StatusBadge :text="`${err.time || 0}ms`" tone="amber" />
          </view>
          <text class="log-method mono ellipsis-1">{{ err.method || '-' }}</text>
          <view class="log-item-foot tabular">
            <text>{{ err.username || '匿名' }} · {{ err.requestIp || '-' }}</text>
            <text>{{ formatShortTime(err.createTime) }}</text>
          </view>
        </view>

        <EmptyState
          v-if="!loadingList && errorLogList.length === 0"
          title="暂无系统异常日志"
          description="系统运行平稳，未捕获到新的接口异常"
          glyph="✓"
        />
      </view>

      <!-- 登录日志列表 + 一键解锁 -->
      <view v-else class="card-stack">
        <view v-for="lg in loginLogList" :key="lg.id" class="el-card log-item-card">
          <view class="log-item-head">
            <view class="log-title-wrap">
              <StatusBadge :text="lg.status ? '成功' : '失败'" :tone="lg.status ? 'green' : 'red'" />
              <text class="log-item-title">{{ lg.username || '-' }}</text>
              <StatusBadge v-if="lg.locked" text="已锁定" tone="amber" />
            </view>
            <view
              v-if="canUnlockAccount && (lg.locked || !lg.status) && lg.username"
              class="unlock-btn"
              @tap="handleUnlock(lg.username)"
            >
              <text>解锁账号</text>
            </view>
          </view>
          <text class="log-msg">{{ lg.msg || '-' }}</text>
          <view class="log-item-foot tabular">
            <text class="mono ellipsis-1">{{ lg.requestIp || '-' }} · {{ lg.address || '-' }}</text>
            <text>{{ formatShortTime(lg.createTime) }}</text>
          </view>
        </view>

        <EmptyState
          v-if="!loadingList && loginLogList.length === 0"
          title="暂无登录日志"
          description="下拉可刷新最新登录记录"
        />
      </view>
    </view>

    <!-- ==================== 06 定时任务管控 ==================== -->
    <view v-else-if="activeTab === 'jobs'" class="ops-body">
      <view class="sub-seg-row">
        <view
          v-for="f in jobFilters"
          :key="f.key"
          class="sub-chip"
          :class="{ active: jobFilter === f.key }"
          @tap="switchJobFilter(f.key)"
        >
          <text>{{ f.label }}</text>
        </view>
      </view>

      <view class="el-search-bar">
        <AppIcon name="search" :color="appStore.isDark ? '#64748b' : '#94a3b8'" :size="30" />
        <input
          v-model="jobQuery"
          class="el-search-input"
          placeholder="搜索定时任务名称"
          placeholder-style="color: #94a3b8"
          confirm-type="search"
          @confirm="loadJobs(true)"
        />
        <view v-if="jobQuery" class="search-clear" @tap="clearJobSearch">
          <AppIcon name="close" :color="appStore.isDark ? '#94a3b8' : '#64748b'" :size="24" />
        </view>
        <text class="search-action" @tap="loadJobs(true)">搜索</text>
      </view>

      <view v-if="displayJobList.length > 0" class="card-stack">
        <view v-for="job in displayJobList" :key="job.id" class="el-card job-card">
          <view class="job-head">
            <view class="job-name-wrap">
              <view class="job-dot" :class="{ running: !job.isPause }" />
              <text class="job-name ellipsis-1">{{ job.jobName }}</text>
            </view>
            <switch
              :checked="!job.isPause"
              :disabled="!canEditJob"
              color="#10b981"
              style="transform: scale(0.8)"
              @change="handleToggleJob(job)"
            />
          </view>

          <view class="job-tech">
            <text class="cron-pill mono">{{ job.cronExpression }}</text>
            <text class="bean-text mono ellipsis-1">{{ job.beanName }}.{{ job.methodName }}()</text>
          </view>

          <text class="job-meta ellipsis-1">
            负责人：{{ job.personInCharge || '-' }} · {{ job.description || '无备注' }}
          </text>

          <view class="job-actions">
            <text class="job-log-link" @tap="openJobLogs(job.jobName)">查看执行记录</text>
            <view
              v-if="canEditJob"
              class="exec-btn"
              @tap="handleExecJob(job)"
            >
              <AppIcon name="play" color="#1677ff" :size="22" />
              <text>立即执行</text>
            </view>
          </view>
        </view>
        <text class="pc-hint">复杂 Cron 表达式新增与子任务编排建议在 PC 端操作</text>
      </view>

      <EmptyState
        v-else-if="!loadingList"
        title="暂无符合条件的定时任务"
        :description="jobQuery.trim() ? '尝试更换任务名关键词或清空搜索' : '切换筛选状态或下拉刷新任务列表'"
        :action-text="jobQuery.trim() ? '清空搜索' : ''"
        @action="clearJobSearch"
      />
    </view>

    <!-- 在线用户强退底部二次确认弹窗 -->
    <view v-if="kickTarget" class="sheet-mask" @tap="kickTarget = null" @touchmove.stop.prevent>
      <view class="sheet-panel" @tap.stop @touchmove.stop>
        <view class="sheet-head">
          <view class="kick-modal-head">
            <view class="kick-warn-icon">
              <text>!</text>
            </view>
            <text class="kick-modal-title">确认强退该会话？</text>
          </view>
          <view class="sheet-close" @tap="kickTarget = null">
            <AppIcon name="close" :color="appStore.isDark ? '#94a3b8' : '#64748b'" :size="28" />
          </view>
        </view>
        <text class="kick-modal-desc">
          将立即终止 {{ kickTarget.userName }}（{{ kickTarget.address || '未知地点' }} · {{ kickTarget.browser || '未知终端' }}）的登录状态，对方需重新登录。
        </text>
        <view class="kick-modal-actions">
          <button class="el-btn-ghost kick-action-btn" @tap="kickTarget = null">取消</button>
          <button class="el-btn-danger kick-action-btn" :loading="kicking" @tap="confirmKickOut">
            确认强退
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onHide, onPullDownRefresh, onReachBottom, onShow } from '@dcloudio/uni-app'
import StatusBadge from '@/components/StatusBadge.vue'
import RingGauge from '@/components/RingGauge.vue'
import TrendChart, { type TrendSeries } from '@/components/TrendChart.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppIcon from '@/components/AppIcon.vue'
import { getRedisMonitor, getServerMonitor } from '@/api/monitor'
import { getOnlineUsers, kickOutUsers } from '@/api/online'
import { execJob, getJobs, toggleJobPause } from '@/api/job'
import { getErrorLogs, getLoginLogs, unlockAccount } from '@/api/log'
import { useAppStore, useUserStore } from '@/stores'
import { hasPermission } from '@/utils/permission'
import { APP_CONFIG } from '@/config/settings'
import {
  formatLoadAverage,
  formatNumber,
  formatPercent,
  formatShortTime,
  getHitRateHealth,
  getUsageHealth
} from '@/utils/format'
import type { OnlineUserDto, QuartzJob, RedisMonitorVo, ServerMonitorVo, SysLog, SysLoginLog } from '@/types/api'

type OpsTabKey = 'server' | 'cache' | 'online' | 'logs' | 'jobs'

const appStore = useAppStore()
const userStore = useUserStore()

const activeTab = ref<OpsTabKey>('server')
const pollInterval = ref<number>(APP_CONFIG.defaultPollInterval)
let pollTimer: ReturnType<typeof setInterval> | null = null

// 服务与缓存监控状态
const serverData = ref<ServerMonitorVo | null>(null)
const redisData = ref<RedisMonitorVo | null>(null)
const serverHistory = reactive<{ labels: string[]; cpu: number[]; mem: number[] }>({
  labels: [],
  cpu: [],
  mem: []
})
const cmdColors = ['#1677ff', '#2563eb', '#0d9488', '#6366f1', '#64748b']

// 在线用户状态
const onlineQuery = ref('')
const onlineList = ref<OnlineUserDto[]>([])
const onlineTotal = ref(0)
const onlinePage = ref(1)
const kickTarget = ref<OnlineUserDto | null>(null)
const kicking = ref(false)

// 日志状态
const logSubTab = ref<'error' | 'login'>('error')
const logQuery = ref('')
const errorLogList = ref<SysLog[]>([])
const loginLogList = ref<SysLoginLog[]>([])
const logPage = ref(1)
const logTotal = ref(0)

// 定时任务状态
const jobQuery = ref('')
const jobFilter = ref<'all' | 'running' | 'paused'>('all')
const jobList = ref<QuartzJob[]>([])
const jobPage = ref(1)
const jobTotal = ref(0)
const loadingList = ref(false)

const displayJobList = computed(() => {
  if (jobFilter.value === 'running') {
    return jobList.value.filter((item) => !item.isPause)
  }
  if (jobFilter.value === 'paused') {
    return jobList.value.filter((item) => Boolean(item.isPause))
  }
  return jobList.value
})

const jobFilters: Array<{ key: 'all' | 'running' | 'paused'; label: string }> = [
  { key: 'all', label: '全部任务' },
  { key: 'running', label: '运行中' },
  { key: 'paused', label: '已暂停' }
]

const canViewErrorLog = computed(() => hasPermission('errorLog:list'))
const canViewLoginLog = computed(() => hasPermission('loginLog:list'))
const canKickOnline = computed(() => hasPermission('online:del'))
const canUnlockAccount = computed(() => hasPermission('loginLog:unlock'))
const canEditJob = computed(() => hasPermission('timing:edit'))

const visibleTabs = computed(() => {
  const tabs: Array<{ key: OpsTabKey; label: string }> = []
  if (hasPermission('monitor:list')) tabs.push({ key: 'server', label: '服务' })
  if (hasPermission('cache:list')) tabs.push({ key: 'cache', label: '缓存' })
  if (hasPermission('online:list')) tabs.push({ key: 'online', label: '在线' })
  if (canViewErrorLog.value || canViewLoginLog.value) tabs.push({ key: 'logs', label: '日志' })
  if (hasPermission('timing:list')) tabs.push({ key: 'jobs', label: '任务' })
  return tabs
})

const pollLabel = computed(() => {
  if (pollInterval.value === 5000) return '每 5 秒'
  if (pollInterval.value === 10000) return '每 10 秒'
  return '仅手动'
})

const cpuHealth = computed(() => getUsageHealth(serverData.value?.cpu?.used))
const memHealth = computed(() => getUsageHealth(serverData.value?.memory?.usageRate))
const jvmHealth = computed(() => getUsageHealth(serverData.value?.jvm?.heapUsageRate))
const diskHealth = computed(() => getUsageHealth(serverData.value?.disk?.usageRate))
const redisMemHealth = computed(() => getUsageHealth(redisData.value?.memory?.usageRate))
const hitHealth = computed(() => getHitRateHealth(redisData.value?.stats?.hitRate))

const redisModeLabel = computed(() => {
  const mode = redisData.value?.server?.mode
  if (mode === 'cluster') return '集群'
  if (mode === 'sentinel') return '哨兵'
  return '单机'
})

const serverTrendSeries = computed<TrendSeries[]>(() => [
  { name: 'CPU', color: '#1677ff', fill: true, data: [...serverHistory.cpu] },
  { name: '内存', color: '#0d9488', dashed: true, data: [...serverHistory.mem] }
])

const topCommands = computed(() => {
  const raw = (redisData.value?.commandStats || []).slice(0, 5)
  const maxCalls = Math.max(1, ...raw.map((c) => c.calls || 0))
  return raw.map((c) => ({
    ...c,
    barPercent: Math.max(8, Math.round(((c.calls || 0) / maxCalls) * 100))
  }))
})

function backToWorkbench() {
  uni.switchTab({ url: '/pages/workbench/index' })
}

function clearPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function restartPolling() {
  clearPolling()
  if (pollInterval.value <= 0) return
  if (activeTab.value !== 'server' && activeTab.value !== 'cache') return
  pollTimer = setInterval(() => {
    if (activeTab.value === 'server') {
      loadServerMonitor(true)
    } else if (activeTab.value === 'cache') {
      loadRedisMonitor(true)
    }
  }, pollInterval.value)
}

function cyclePollInterval() {
  if (pollInterval.value === 10000) pollInterval.value = 5000
  else if (pollInterval.value === 5000) pollInterval.value = 0
  else pollInterval.value = 10000
  restartPolling()
  uni.showToast({ title: `采样频率已切换为：${pollLabel.value}`, icon: 'none' })
}

async function loadServerMonitor(silent = false) {
  try {
    const res = await getServerMonitor(silent)
    serverData.value = res
    const label = (res.time || '').slice(0, 5) || '--:--'
    serverHistory.labels.push(label)
    serverHistory.cpu.push(Number(res.cpu?.used) || 0)
    serverHistory.mem.push(Number(res.memory?.usageRate) || 0)
    if (serverHistory.labels.length > 12) {
      serverHistory.labels.shift()
      serverHistory.cpu.shift()
      serverHistory.mem.shift()
    }
  } catch {
    // 非静默模式已提示
  }
}

async function loadRedisMonitor(silent = false) {
  try {
    redisData.value = await getRedisMonitor(silent)
  } catch {
    // 非静默模式已提示
  }
}

async function loadOnlineUsers(reset = true) {
  if (reset) onlinePage.value = 1
  loadingList.value = true
  try {
    const res = await getOnlineUsers({
      username: onlineQuery.value.trim() || undefined,
      page: onlinePage.value,
      size: 15
    })
    const rows = res?.content || []
    onlineList.value = reset ? rows : [...onlineList.value, ...rows]
    onlineTotal.value = res?.totalElements ?? onlineList.value.length
  } finally {
    loadingList.value = false
  }
}

function isCurrentSession(item: OnlineUserDto): boolean {
  const jti = userStore.currentSessionJti
  if (jti && item.sessionId) {
    const idx = item.sessionId.lastIndexOf(':')
    const sidJti = idx >= 0 ? item.sessionId.slice(idx + 1) : item.sessionId
    return sidJti === jti
  }
  return false
}

function openKickConfirm(user: OnlineUserDto) {
  kickTarget.value = user
}

async function confirmKickOut() {
  if (!kickTarget.value || kicking.value) return
  kicking.value = true
  try {
    await kickOutUsers([kickTarget.value.sessionId])
    uni.showToast({ title: '已强退目标会话', icon: 'success' })
    kickTarget.value = null
    loadOnlineUsers(true)
  } finally {
    kicking.value = false
  }
}

async function loadLogs(reset = true) {
  if (reset) logPage.value = 1
  loadingList.value = true
  try {
    if (logSubTab.value === 'error' && canViewErrorLog.value) {
      const res = await getErrorLogs({
        blurry: logQuery.value.trim() || undefined,
        page: logPage.value,
        size: 15
      })
      const rows = res?.content || []
      errorLogList.value = reset ? rows : [...errorLogList.value, ...rows]
      logTotal.value = res?.totalElements ?? errorLogList.value.length
    } else if (canViewLoginLog.value) {
      logSubTab.value = 'login'
      const res = await getLoginLogs({
        blurry: logQuery.value.trim() || undefined,
        page: logPage.value,
        size: 15
      })
      const rows = res?.content || []
      loginLogList.value = reset ? rows : [...loginLogList.value, ...rows]
      logTotal.value = res?.totalElements ?? loginLogList.value.length
    }
  } finally {
    loadingList.value = false
  }
}

function switchLogSubTab(tab: 'error' | 'login') {
  if (logSubTab.value === tab) return
  logSubTab.value = tab
  loadLogs(true)
}

function openErrorDetail(err: SysLog) {
  uni.setStorageSync('eladmin_tmp_error_log', err)
  uni.navigateTo({ url: `/pages/ops/error-detail?id=${err.id}` })
}

function handleUnlock(username: string) {
  uni.showModal({
    title: '解锁登录账号',
    content: `确认清除账号「${username}」的登录失败锁定状态吗？`,
    success: async (res) => {
      if (!res.confirm) return
      await unlockAccount(username)
      uni.showToast({ title: '账号已解锁', icon: 'success' })
      loadLogs(true)
    }
  })
}

async function loadJobs(reset = true) {
  if (reset) jobPage.value = 1
  loadingList.value = true
  try {
    const isPause =
      jobFilter.value === 'paused' ? true : jobFilter.value === 'running' ? false : undefined
    const res = await getJobs({
      jobName: jobQuery.value.trim() || undefined,
      isPause,
      page: jobPage.value,
      size: 15
    })
    const rows = res?.content || []
    jobList.value = reset ? rows : [...jobList.value, ...rows]
    jobTotal.value = res?.totalElements ?? jobList.value.length
  } finally {
    loadingList.value = false
  }
}

function clearJobSearch() {
  if (!jobQuery.value) return
  jobQuery.value = ''
  loadJobs(true)
}

function switchJobFilter(key: 'all' | 'running' | 'paused') {
  if (jobFilter.value === key) return
  jobFilter.value = key
  loadJobs(true)
}

async function handleToggleJob(job: QuartzJob) {
  try {
    await toggleJobPause(job.id)
    job.isPause = !job.isPause
    uni.showToast({ title: job.isPause ? '任务已暂停' : '任务已恢复运行', icon: 'none' })
  } catch {
    // 失败时回刷列表还原真实开关状态
    loadJobs(true)
  }
}

function handleExecJob(job: QuartzJob) {
  uni.showModal({
    title: '立即执行任务',
    content: `确认手动触发执行一次「${job.jobName}」吗？`,
    success: async (res) => {
      if (!res.confirm) return
      await execJob(job.id)
      uni.showToast({ title: '已触发执行', icon: 'success' })
    }
  })
}

function openJobLogs(jobName?: string) {
  const qs = jobName ? `?jobName=${encodeURIComponent(jobName)}` : ''
  uni.navigateTo({ url: `/pages/ops/job-logs${qs}` })
}

async function refreshActiveTab() {
  if (activeTab.value === 'server') await loadServerMonitor(false)
  else if (activeTab.value === 'cache') await loadRedisMonitor(false)
  else if (activeTab.value === 'online') await loadOnlineUsers(true)
  else if (activeTab.value === 'logs') await loadLogs(true)
  else if (activeTab.value === 'jobs') await loadJobs(true)
}

function switchTab(key: OpsTabKey) {
  activeTab.value = key
  refreshActiveTab()
  restartPolling()
}

onShow(async () => {
  appStore.applyTabBarTheme()
  const ok = await userStore.ensureAuth()
  if (!ok) return

  const available = visibleTabs.value
  if (available.length === 0) {
    clearPolling()
    return
  }

  const pending = appStore.consumePendingOpsTab() as OpsTabKey
  const pendingLogSub = appStore.consumePendingOpsLogSubTab()
  if (pending && available.some((t) => t.key === pending)) {
    activeTab.value = pending
  } else if (!available.some((t) => t.key === activeTab.value)) {
    activeTab.value = available[0].key
  }

  if (pendingLogSub === 'login' && canViewLoginLog.value) {
    logSubTab.value = 'login'
  } else if (pendingLogSub === 'error' && canViewErrorLog.value) {
    logSubTab.value = 'error'
  } else if (!canViewErrorLog.value && canViewLoginLog.value) {
    logSubTab.value = 'login'
  } else if (canViewErrorLog.value && !canViewLoginLog.value) {
    logSubTab.value = 'error'
  }

  await refreshActiveTab()
  restartPolling()
})

onHide(() => {
  clearPolling()
})

onPullDownRefresh(async () => {
  await refreshActiveTab()
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (loadingList.value) return
  if (activeTab.value === 'online' && onlineList.value.length < onlineTotal.value) {
    onlinePage.value += 1
    loadOnlineUsers(false)
  } else if (activeTab.value === 'logs') {
    const curr = logSubTab.value === 'error' ? errorLogList.value.length : loginLogList.value.length
    if (curr < logTotal.value) {
      logPage.value += 1
      loadLogs(false)
    }
  } else if (activeTab.value === 'jobs' && jobList.value.length < jobTotal.value) {
    jobPage.value += 1
    loadJobs(false)
  }
})
</script>

<style scoped lang="scss">
.ops-page {
  padding-bottom: 44rpx;
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.poll-pill {
  padding: 6rpx 16rpx;
  border-radius: 12rpx;
  background-color: var(--el-bg-pill);
  font-size: 21rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.count-pill {
  padding: 6rpx 16rpx;
  border-radius: 12rpx;
  background-color: var(--el-primary-soft);
  font-size: 21rpx;
  font-weight: 600;
  color: var(--el-primary);
}

.nav-action-link {
  font-size: 25rpx;
  font-weight: 600;
  color: var(--el-primary);
}

.refresh-btn {
  padding: 6rpx 16rpx;
  border-radius: 12rpx;
  background-color: var(--el-primary-soft);
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
}

.refresh-txt {
  font-size: 22rpx;
  font-weight: 600;
  color: var(--el-primary);
}

.ops-seg-strip {
  display: flex;
  gap: 10rpx;
  padding: 8rpx 24rpx 18rpx;
}

.ops-seg-btn {
  flex: 1;
  height: 58rpx;
  border-radius: 14rpx;
  background-color: var(--el-bg-canvas);
  color: var(--el-text-sub);
  font-size: 24rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ops-seg-btn.active {
  background-color: var(--el-primary);
  color: #ffffff;
}

.ops-body {
  padding: 20rpx 26rpx 0;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.host-bar {
  padding: 20rpx 24rpx;
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.host-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.host-left {
  display: flex;
  align-items: center;
  gap: 10rpx;
  min-width: 0;
  flex: 1;
}

.live-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background-color: #10b981;
  flex-shrink: 0;
}

.live-dot.paused {
  background-color: #94a3b8;
}

.host-title {
  font-size: 26rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.host-ip {
  font-size: 22rpx;
  color: var(--el-text-sub);
  flex-shrink: 0;
}

.host-sub {
  display: flex;
  justify-content: space-between;
  font-size: 21rpx;
  color: var(--el-text-sub);
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16rpx;
}

.metric-card {
  padding: 20rpx 22rpx;
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.metric-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8rpx;
}

.metric-title {
  font-size: 23rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.metric-mid {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10rpx;
}

.metric-left {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.metric-stack {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.metric-val {
  font-size: 38rpx;
  font-weight: 700;
  color: var(--el-text-main);
  line-height: 1.1;
}

.metric-val--sm {
  font-size: 33rpx;
}

.metric-unit {
  font-size: 21rpx;
  font-weight: 500;
  color: var(--el-text-sub);
  margin-left: 4rpx;
}

.metric-sub {
  font-size: 20rpx;
  color: var(--el-text-sub);
}

.chart-card,
.rank-card {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.chart-title {
  display: block;
  font-size: 27rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.chart-sub {
  display: block;
  font-size: 21rpx;
  color: var(--el-text-sub);
  margin-top: 2rpx;
}

.legend-row {
  display: flex;
  gap: 16rpx;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6rpx;
  font-size: 21rpx;
  color: var(--el-text-sub);
}

.legend-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
}

.info-strip {
  padding: 18rpx 22rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.strip-text {
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.cmd-list {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.cmd-item {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.cmd-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 23rpx;
}

.cmd-name {
  font-weight: 700;
  color: var(--el-text-main);
}

.cmd-val {
  color: var(--el-text-sub);
}

.cmd-count {
  font-weight: 700;
  color: var(--el-text-main);
}

.cmd-track {
  height: 12rpx;
  border-radius: 99rpx;
  background-color: var(--el-bg-pill);
  overflow: hidden;
}

.cmd-fill {
  height: 100%;
  border-radius: 99rpx;
}

.empty-inline {
  font-size: 24rpx;
  color: var(--el-text-muted);
  text-align: center;
  padding: 20rpx 0;
}

.search-clear {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  background-color: var(--el-bg-pill);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.search-action {
  font-size: 25rpx;
  font-weight: 600;
  color: var(--el-primary);
  padding: 8rpx 6rpx;
  flex-shrink: 0;
}

.card-stack {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.session-card {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.session-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14rpx;
}

.session-user {
  display: flex;
  align-items: center;
  gap: 16rpx;
  min-width: 0;
  flex: 1;
}

.user-avatar-chip {
  width: 68rpx;
  height: 68rpx;
  border-radius: 20rpx;
  background-color: var(--el-primary-soft);
  color: var(--el-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  font-weight: 700;
  flex-shrink: 0;
}

.session-meta {
  min-width: 0;
  flex: 1;
}

.name-row {
  display: flex;
  align-items: baseline;
  gap: 8rpx;
}

.session-nick {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.session-account {
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.session-agent {
  display: block;
  font-size: 22rpx;
  color: var(--el-text-sub);
  margin-top: 4rpx;
}

.kick-btn {
  padding: 8rpx 22rpx;
  border-radius: 14rpx;
  background-color: var(--el-danger-soft);
  border: 1px solid rgba(239, 68, 68, 0.25);
  color: var(--el-danger);
  font-size: 23rpx;
  font-weight: 600;
  flex-shrink: 0;
}

.session-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12rpx;
  border-top: 1px solid var(--el-divider-color);
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.session-time {
  color: var(--el-text-muted);
  white-space: nowrap;
}

.sub-seg-row {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}

.sub-chip {
  padding: 10rpx 22rpx;
  border-radius: 16rpx;
  background-color: var(--el-bg-surface);
  border: 1px solid var(--el-border-color);
  font-size: 24rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.sub-chip.active {
  background-color: var(--el-primary);
  border-color: var(--el-primary);
  color: #ffffff;
}

.log-item-card {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.log-item-card.is-error {
  border-left: 6rpx solid var(--el-danger);
}

.log-item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.log-title-wrap {
  display: flex;
  align-items: center;
  gap: 10rpx;
  min-width: 0;
  flex: 1;
}

.log-item-title {
  font-size: 27rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.log-method {
  font-size: 21rpx;
  color: var(--el-text-sub);
}

.log-msg {
  font-size: 24rpx;
  color: var(--el-text-regular);
}

.log-item-foot {
  display: flex;
  justify-content: space-between;
  font-size: 21rpx;
  color: var(--el-text-muted);
  padding-top: 8rpx;
  border-top: 1px solid var(--el-divider-color);
}

.unlock-btn {
  padding: 6rpx 18rpx;
  border-radius: 12rpx;
  background-color: var(--el-warning-soft);
  color: var(--el-warning);
  font-size: 22rpx;
  font-weight: 600;
  flex-shrink: 0;
}

.job-card {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.job-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.job-name-wrap {
  display: flex;
  align-items: center;
  gap: 12rpx;
  min-width: 0;
  flex: 1;
}

.job-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background-color: #94a3b8;
  flex-shrink: 0;
}

.job-dot.running {
  background-color: #10b981;
}

.job-name {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.job-tech {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex-wrap: wrap;
}

.cron-pill {
  padding: 4rpx 14rpx;
  border-radius: 10rpx;
  background-color: var(--el-bg-pill);
  font-size: 21rpx;
  font-weight: 600;
  color: var(--el-text-regular);
}

.bean-text {
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.job-meta {
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.job-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 14rpx;
  border-top: 1px solid var(--el-divider-color);
}

.job-log-link {
  font-size: 24rpx;
  font-weight: 500;
  color: var(--el-text-sub);
}

.exec-btn {
  padding: 8rpx 20rpx;
  border-radius: 14rpx;
  background-color: var(--el-primary-soft);
  color: var(--el-primary);
  font-size: 23rpx;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
}

.pc-hint {
  text-align: center;
  font-size: 21rpx;
  color: var(--el-text-muted);
  padding: 10rpx 0 18rpx;
}

.kick-modal-head {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.kick-warn-icon {
  width: 60rpx;
  height: 60rpx;
  border-radius: 18rpx;
  background-color: var(--el-danger-soft);
  color: var(--el-danger);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  font-weight: 800;
}

.kick-modal-title {
  font-size: 32rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.kick-modal-desc {
  display: block;
  font-size: 25rpx;
  color: var(--el-text-sub);
  line-height: 1.65;
  margin-bottom: 28rpx;
}

.kick-modal-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18rpx;
}

.kick-action-btn {
  height: 82rpx;
  font-size: 27rpx;
}
</style>
