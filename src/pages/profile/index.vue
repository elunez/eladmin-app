<template>
  <view class="page-root profile-page" :class="appStore.themeClass">
    <!-- 顶部曜石个人资料卡 -->
    <view class="profile-hero">
      <view class="hero-row">
        <view class="avatar-box" @tap="handleChangeAvatar">
          <image v-if="avatarUrl" :src="avatarUrl" class="hero-avatar" mode="aspectFill" />
          <view v-else class="hero-avatar-fallback">
            <text class="hero-initial">{{ userInitial }}</text>
          </view>
          <view class="cam-badge">
            <AppIcon name="camera" color="#ffffff" :size="22" :stroke-width="2.1" />
          </view>
        </view>
        <view class="hero-info">
          <view class="name-line">
            <text class="hero-name">{{ userStore.displayName }}</text>
            <text class="hero-username mono">@{{ userStore.user?.username || '-' }}</text>
          </view>
          <view class="badge-line">
            <text class="hero-tag">{{ userStore.deptName }}</text>
            <text v-if="userStore.isSuperAdmin" class="hero-tag is-blue">超级管理员</text>
          </view>
        </view>
      </view>

      <view class="latest-login-bar tabular">
        <text class="latest-text">最近登录：{{ latestLoginTime }}</text>
        <text class="latest-ip mono">{{ latestLoginIp }}</text>
      </view>
    </view>

    <!-- 分组设置菜单 -->
    <view class="profile-body">
      <view class="el-card el-card--flush">
        <view class="menu-row" @tap="go('/pages/profile/edit')">
          <view class="menu-left">
            <view class="menu-icon-box" style="background-color: #ebf3ff">
              <AppIcon name="user" color="#1677ff" :size="30" />
            </view>
            <text class="menu-label">基本资料</text>
          </view>
          <view class="menu-right">
            <text class="menu-val">昵称 / 手机 / 性别</text>
            <AppIcon name="chevron-right" color="#94a3b8" :size="28" />
          </view>
        </view>
        <view class="menu-row bordered" @tap="go('/pages/profile/security?tab=password')">
          <view class="menu-left">
            <view class="menu-icon-box" style="background-color: #ecfdf5">
              <AppIcon name="shield" color="#10b981" :size="30" />
            </view>
            <text class="menu-label">修改登录密码</text>
          </view>
          <view class="menu-right">
            <text class="menu-val">保障账号安全</text>
            <AppIcon name="chevron-right" color="#94a3b8" :size="28" />
          </view>
        </view>
        <view class="menu-row bordered" @tap="go('/pages/profile/security?tab=email')">
          <view class="menu-left">
            <view class="menu-icon-box" style="background-color: #f0f9ff">
              <AppIcon name="mail" color="#0284c7" :size="30" />
            </view>
            <text class="menu-label">绑定邮箱</text>
          </view>
          <view class="menu-right">
            <text class="menu-val mono ellipsis-1">{{ userStore.user?.email || '未绑定' }}</text>
            <AppIcon name="chevron-right" color="#94a3b8" :size="28" />
          </view>
        </view>
      </view>

      <view class="el-card el-card--flush">
        <view class="menu-row" @tap="go('/pages/profile/audit?tab=op')">
          <view class="menu-left">
            <view class="menu-icon-box" style="background-color: #eef2ff">
              <AppIcon name="file-text" color="#4f46e5" :size="30" />
            </view>
            <text class="menu-label">我的操作日志</text>
          </view>
          <view class="menu-right">
            <text class="menu-val">查看近期行为</text>
            <AppIcon name="chevron-right" color="#94a3b8" :size="28" />
          </view>
        </view>
        <view class="menu-row bordered" @tap="go('/pages/profile/audit?tab=login')">
          <view class="menu-left">
            <view class="menu-icon-box" style="background-color: #fffbeb">
              <AppIcon name="log-in" color="#d97706" :size="30" />
            </view>
            <text class="menu-label">我的登录记录</text>
          </view>
          <view class="menu-right">
            <text class="menu-val">异地安全核查</text>
            <AppIcon name="chevron-right" color="#94a3b8" :size="28" />
          </view>
        </view>
      </view>

      <view class="el-card el-card--flush">
        <view class="menu-row">
          <view class="menu-left">
            <view class="menu-icon-box" style="background-color: #f1f5f9">
              <AppIcon name="moon" color="#475569" :size="30" />
            </view>
            <text class="menu-label">深色模式</text>
          </view>
          <switch
            :checked="appStore.isDark"
            color="#1677ff"
            style="transform: scale(0.82)"
            @change="onToggleDark"
          />
        </view>
        <view class="menu-row bordered" @tap="showAbout">
          <view class="menu-left">
            <view class="menu-icon-box" style="background-color: #f0fdfa">
              <AppIcon name="info" color="#0d9488" :size="30" />
            </view>
            <text class="menu-label">关于 {{ appStore.siteTitle }}</text>
          </view>
          <view class="menu-right">
            <text class="menu-val tabular">{{ appVersion }}</text>
            <AppIcon name="chevron-right" color="#94a3b8" :size="28" />
          </view>
        </view>
      </view>

      <view class="el-card logout-card" @tap="handleLogout">
        <text class="logout-text">退出当前账号</text>
      </view>
    </view>

    <!-- 关于应用弹窗 -->
    <view
      v-if="aboutVisible"
      class="about-mask"
      @tap="aboutVisible = false"
      @touchmove.stop.prevent
    >
      <view class="about-dialog" @tap.stop @touchmove.stop>
        <view class="sheet-close about-close" @tap="aboutVisible = false">
          <AppIcon name="close" :color="appStore.isDark ? '#94a3b8' : '#64748b'" :size="26" />
        </view>

        <view class="about-brand">
          <text class="about-title">ELADMIN 移动控制台</text>
        </view>

        <view class="about-meta-list">
          <view class="about-meta-row">
            <text class="about-meta-key">当前版本</text>
            <text class="about-meta-val tabular">{{ appVersion }}</text>
          </view>
          <view class="about-meta-row bordered">
            <text class="about-meta-key">开源协议</text>
            <text class="about-meta-val">Apache License 2.0</text>
          </view>
        </view>

        <text v-if="aboutCopyrightText" class="about-copyright">
          {{ aboutCopyrightText }}
        </text>

        <button class="el-btn-primary about-confirm-btn" @tap="aboutVisible = false">
          我知道了
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import AppIcon from '@/components/AppIcon.vue'
import { APP_CONFIG } from '@/config/settings'
import { getUserLoginLogs } from '@/api/log'
import { uploadAvatar } from '@/api/user'
import { useAppStore, useNoticeStore, useUserStore } from '@/stores'
import { formatShortTime, getAvatarUrl, stripHtml } from '@/utils/format'
import type { SysLoginLog } from '@/types/api'

const appStore = useAppStore()
const userStore = useUserStore()
const noticeStore = useNoticeStore()

const appVersion = APP_CONFIG.appVersion
const latestLogin = ref<SysLoginLog | null>(null)
const aboutVisible = ref(false)

const aboutCopyrightText = computed(() => {
  const plain = stripHtml(appStore.siteConfig.footerTxt)
    .replace(/\s*[·|-]?\s*Apache\s+License\s+2\.0\s*$/i, '')
    .trim()
  const caseNo = (appStore.siteConfig.caseNumber || '').trim()
  if (plain && caseNo) return `${plain} · ${caseNo}`
  return plain || caseNo
})

const avatarUrl = computed(() => getAvatarUrl(userStore.user?.avatarName))
const userInitial = computed(() => (userStore.displayName || '管').slice(0, 1))

const latestLoginTime = computed(() => {
  if (!latestLogin.value) return '暂无记录'
  const addr = latestLogin.value.address ? ` · ${latestLogin.value.address}` : ''
  return `${formatShortTime(latestLogin.value.createTime)}${addr}`
})

const latestLoginIp = computed(() => latestLogin.value?.requestIp || '-')

function go(url: string) {
  uni.navigateTo({ url })
}

function onToggleDark(e: Event | { detail?: { value?: boolean } }) {
  const detail = (e as { detail?: { value?: boolean } })?.detail
  const checked = typeof detail?.value === 'boolean' ? detail.value : !appStore.isDark
  appStore.setThemeMode(checked ? 'dark' : 'light')
}

function handleChangeAvatar() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const filePath = res.tempFilePaths?.[0]
      if (!filePath) return
      uni.showLoading({ title: '上传头像中...' })
      try {
        await uploadAvatar(filePath)
        await userStore.fetchUserInfo(true)
        uni.showToast({ title: '头像已更新', icon: 'success' })
      } finally {
        uni.hideLoading()
      }
    }
  })
}

function showAbout() {
  aboutVisible.value = true
}

function handleLogout() {
  uni.showModal({
    title: '退出登录',
    content: '确认退出当前账号吗？',
    confirmColor: '#ef4444',
    success: async (res) => {
      if (res.confirm) {
        noticeStore.stopRealtime()
        await userStore.logoutAndRedirect()
      }
    }
  })
}

onShow(async () => {
  appStore.applyTabBarTheme()
  const ok = await userStore.ensureAuth()
  if (!ok) return
  appStore.syncOpsTabVisibility()
  getUserLoginLogs({ page: 1, size: 1 })
    .then((res) => {
      latestLogin.value = res?.content?.[0] || null
    })
    .catch(() => {})
})
</script>

<style scoped lang="scss">
.profile-page {
  padding-bottom: 48rpx;
}

.profile-hero {
  background: linear-gradient(150deg, #111827 0%, #172236 100%);
  color: #ffffff;
  padding: calc(var(--status-bar-height) + 32rpx) 32rpx 34rpx;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.hero-row {
  display: flex;
  align-items: center;
  gap: 26rpx;
}

.avatar-box {
  position: relative;
  flex-shrink: 0;
}

.hero-avatar,
.hero-avatar-fallback {
  width: 112rpx;
  height: 112rpx;
  border-radius: 34rpx;
  border: 3rpx solid rgba(255, 255, 255, 0.28);
  background-color: #1e293b;
}

.hero-avatar-fallback {
  background: linear-gradient(135deg, #2563eb 0%, #0d9488 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-initial {
  font-size: 42rpx;
  font-weight: 700;
  color: #ffffff;
}

.cam-badge {
  position: absolute;
  right: -6rpx;
  bottom: -6rpx;
  width: 38rpx;
  height: 38rpx;
  border-radius: 50%;
  background-color: #1677ff;
  border: 3rpx solid #141c2b;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cam-text {
  font-size: 18rpx;
  color: #ffffff;
  font-weight: 700;
}

.hero-info {
  flex: 1;
  min-width: 0;
}

.name-line {
  display: flex;
  align-items: baseline;
  gap: 12rpx;
}

.hero-name {
  font-size: 36rpx;
  font-weight: 700;
}

.hero-username {
  font-size: 23rpx;
  color: #94a3b8;
}

.badge-line {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-top: 12rpx;
  flex-wrap: wrap;
}

.hero-tag {
  font-size: 21rpx;
  padding: 4rpx 16rpx;
  border-radius: 12rpx;
  background-color: rgba(255, 255, 255, 0.1);
  color: #e2e8f0;
}

.hero-tag.is-blue {
  background-color: rgba(22, 119, 255, 0.28);
  color: #93c5fd;
  font-weight: 600;
}

.latest-login-bar {
  margin-top: 26rpx;
  padding: 16rpx 22rpx;
  border-radius: 20rpx;
  background-color: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 22rpx;
  color: #cbd5e1;
}

.latest-ip {
  color: #94a3b8;
}

.profile-body {
  padding: 24rpx 28rpx 0;
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.menu-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  padding: 24rpx 26rpx;
}

.menu-row.bordered {
  border-top: 1px solid var(--el-divider-color);
}

.menu-left {
  display: flex;
  align-items: center;
  gap: 18rpx;
  flex-shrink: 0;
}

.menu-icon-box {
  width: 56rpx;
  height: 56rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.menu-right {
  display: flex;
  align-items: center;
  gap: 8rpx;
  min-width: 0;
}

.menu-label {
  font-size: 28rpx;
  font-weight: 600;
  color: var(--el-text-main);
  flex-shrink: 0;
}

.menu-val {
  font-size: 24rpx;
  color: var(--el-text-sub);
  text-align: right;
}

.logout-card {
  text-align: center;
  padding: 26rpx;
}

.logout-text {
  font-size: 29rpx;
  font-weight: 600;
  color: var(--el-danger);
}

.about-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(4px);
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 48rpx;
  box-sizing: border-box;
}

.about-dialog {
  position: relative;
  width: 100%;
  max-width: 590rpx;
  background-color: var(--el-bg-surface);
  border: 1px solid var(--el-border-color);
  border-radius: 32rpx;
  padding: 36rpx 34rpx 32rpx;
  box-sizing: border-box;
  box-shadow: 0 24rpx 64rpx rgba(15, 23, 42, 0.16);
}

.theme-dark .about-dialog {
  box-shadow: 0 24rpx 64rpx rgba(0, 0, 0, 0.45);
}

.about-close {
  position: absolute;
  top: 24rpx;
  right: 24rpx;
}

.about-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6rpx 52rpx 0;
}

.about-title {
  font-size: 32rpx;
  font-weight: 700;
  color: var(--el-text-main);
  letter-spacing: -0.3rpx;
}

.about-meta-list {
  margin-top: 26rpx;
  background-color: var(--el-bg-subtle);
  border: 1px solid var(--el-divider-color);
  border-radius: 22rpx;
  padding: 4rpx 22rpx;
}

.about-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 0;
  gap: 16rpx;
}

.about-meta-row.bordered {
  border-top: 1px solid var(--el-divider-color);
}

.about-meta-key {
  font-size: 24rpx;
  color: var(--el-text-sub);
}

.about-meta-val {
  font-size: 25rpx;
  font-weight: 600;
  color: var(--el-text-main);
}

.about-copyright {
  display: block;
  margin-top: 18rpx;
  text-align: center;
  font-size: 21rpx;
  color: var(--el-text-muted);
  line-height: 1.5;
}

.about-confirm-btn {
  margin-top: 24rpx;
  height: 82rpx;
  border-radius: 18rpx;
  font-size: 28rpx;
}
</style>
