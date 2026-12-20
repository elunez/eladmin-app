<template>
  <view class="page-root users-page" :class="appStore.themeClass">
    <!-- 吸顶搜索与部门筛选栏 -->
    <view class="sticky-filter-bar">
      <view class="el-search-bar">
        <AppIcon name="search" color="#94a3b8" :size="30" />
        <input
          v-model="blurry"
          class="el-search-input"
          placeholder="搜索姓名、账号、手机号或邮箱"
          placeholder-style="color: #94a3b8"
          confirm-type="search"
          @confirm="loadUsers(true)"
        />
        <text class="search-btn" @tap="loadUsers(true)">搜索</text>
      </view>

      <!-- 部门横向筛选胶囊 -->
      <scroll-view scroll-x class="dept-scroll" :show-scrollbar="false">
        <view class="dept-strip">
          <view
            class="dept-chip"
            :class="{ active: selectedDeptId === undefined }"
            @tap="selectDept(undefined)"
          >
            <text>全部部门</text>
          </view>
          <view
            v-for="dept in deptList"
            :key="dept.id"
            class="dept-chip"
            :class="{ active: selectedDeptId === dept.id }"
            @tap="selectDept(dept.id)"
          >
            <text>{{ dept.name }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 成员卡片列表 -->
    <view v-if="userList.length > 0" class="user-stack">
      <view v-for="u in userList" :key="u.id" class="el-card user-card">
        <view class="user-top">
          <view class="user-left">
            <image
              v-if="u.avatarName"
              :src="getAvatarUrl(u.avatarName)"
              class="user-avatar-img"
              mode="aspectFill"
            />
            <view v-else class="user-avatar" :class="{ disabled: !u.enabled }">
              <text>{{ (u.nickName || u.username || 'U').slice(0, 1) }}</text>
            </view>
            <view class="user-info">
              <view class="name-line">
                <text class="nick-text">{{ u.nickName || u.username }}</text>
                <text class="account-text mono">@{{ u.username }}</text>
              </view>
              <view class="meta-line">
                <text class="dept-text ellipsis-1">
                  {{ u.dept?.name || '未分配部门' }}{{ formatJobs(u) }}
                </text>
                <StatusBadge
                  v-if="u.roles && u.roles.length > 0"
                  :text="u.roles[0].name"
                  tone="blue"
                />
              </view>
            </view>
          </view>
          <StatusBadge :text="u.enabled ? '启用' : '已禁用'" :tone="u.enabled ? 'green' : 'slate'" />
        </view>

        <view class="contact-row tabular">
          <view class="phone-trigger" @tap="callUser(u.phone)">
            <AppIcon v-if="u.phone" name="phone" color="#1677ff" :size="24" />
            <text class="contact-text">{{ maskPhone(u.phone) }}</text>
          </view>
          <text class="contact-text ellipsis-1" @tap="copyEmail(u.email)">
            {{ u.email || '-' }}
          </text>
        </view>

        <!-- 三联快捷应急处置栏（严格校验权限码、后端行级标志与本人防误锁） -->
        <view v-if="hasRowActions(u)" class="action-grid">
          <view
            v-if="canAssignUserRole(u)"
            class="action-btn"
            @tap="openRoleSheet(u)"
          >
            <text>分配角色</text>
          </view>
          <view
            v-if="canResetUserPwd(u)"
            class="action-btn"
            @tap="confirmResetPwd(u)"
          >
            <text>重置密码</text>
          </view>
          <view
            v-if="canToggleUserEnabled(u)"
            class="action-btn"
            :class="u.enabled ? 'is-danger' : 'is-primary'"
            @tap="confirmToggleStatus(u)"
          >
            <text>{{ u.enabled ? '禁用' : '启用' }}</text>
          </view>
        </view>
      </view>

      <view class="footer-note">
        <text>已按数据权限范围过滤 · 共 {{ total }} 位成员 · 演示环境默认账号与本人账号受保护</text>
      </view>
    </view>

    <EmptyState
      v-else-if="!loading"
      title="未查询到匹配成员"
      description="尝试切换部门筛选或修改搜索关键字"
    />

    <!-- 独立分配角色弹窗（只展示可分配角色白名单） -->
    <view v-if="roleTarget" class="sheet-mask" @tap="roleTarget = null" @touchmove.stop.prevent>
      <view class="sheet-panel" @tap.stop @touchmove.stop>
        <view class="sheet-head modal-head">
          <text class="modal-title ellipsis-1">为 {{ roleTarget.nickName || roleTarget.username }} 分配角色</text>
          <view class="sheet-close" @tap="roleTarget = null">
            <AppIcon name="close" :color="appStore.isDark ? '#94a3b8' : '#64748b'" :size="28" />
          </view>
        </view>
        <text class="modal-desc">仅展示当前账号有权分配的角色</text>

        <view v-if="assignableRoles.length > 0" class="sheet-scroll role-scroll">
          <view class="role-list">
            <view
              v-for="role in assignableRoles"
              :key="role.id"
              class="role-row"
              :class="{ checked: selectedRoleIds.includes(role.id) }"
              @tap="toggleRoleId(role.id)"
            >
              <view class="role-info">
                <text class="role-name">{{ role.name }}</text>
                <text class="role-desc">{{ role.description || role.code || '标准业务角色' }}</text>
              </view>
              <view class="role-check" :class="{ checked: selectedRoleIds.includes(role.id) }">
                <text v-if="selectedRoleIds.includes(role.id)" class="check-mark">✓</text>
              </view>
            </view>
          </view>
        </view>
        <text v-else class="empty-role-tip">当前账号暂无可分配的角色白名单</text>

        <view class="modal-actions">
          <button class="el-btn-ghost modal-btn" @tap="roleTarget = null">取消</button>
          <button
            class="el-btn-primary modal-btn"
            :loading="roleSaving"
            :disabled="assignableRoles.length === 0"
            @tap="submitAssignRoles"
          >
            保存角色
          </button>
        </view>
      </view>
    </view>

    <!-- 重置密码后的一次性随机口令展示弹窗 -->
    <view v-if="resetResult" class="sheet-mask" @tap="resetResult = null" @touchmove.stop.prevent>
      <view class="sheet-panel" @tap.stop @touchmove.stop>
        <view class="sheet-head modal-head">
          <text class="modal-title">密码重置成功</text>
          <view class="sheet-close" @tap="resetResult = null">
            <AppIcon name="close" :color="appStore.isDark ? '#94a3b8' : '#64748b'" :size="28" />
          </view>
        </view>
        <text class="modal-desc">请立即复制以下一次性随机口令并安全告知对方，关闭后不再展示。</text>

        <view class="pwd-result-box">
          <text class="pwd-user">账号：{{ resetResult.username }}</text>
          <text class="pwd-val mono" selectable>{{ resetResult.password }}</text>
        </view>

        <view class="modal-actions">
          <button class="el-btn-ghost modal-btn" @tap="resetResult = null">关闭</button>
          <button class="el-btn-primary modal-btn" @tap="copyResetPassword">复制一次性密码</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppIcon from '@/components/AppIcon.vue'
import {
  assignUserRoles,
  getAssignableRoles,
  getDepts,
  getUsers,
  resetUserPwd,
  updateUser
} from '@/api/user'
import { useAppStore, useUserStore } from '@/stores'
import { hasPermission } from '@/utils/permission'
import { copyText, getAvatarUrl, maskPhone } from '@/utils/format'
import type { DeptItem, PasswordResetResult, RoleItem, SysUser } from '@/types/api'

const appStore = useAppStore()
const userStore = useUserStore()

const blurry = ref('')
const deptList = ref<DeptItem[]>([])
const selectedDeptId = ref<number | undefined>(undefined)

const userList = ref<SysUser[]>([])
const page = ref(1)
const total = ref(0)
const loading = ref(false)

const assignableRoles = ref<RoleItem[]>([])
const roleTarget = ref<SysUser | null>(null)
const selectedRoleIds = ref<number[]>([])
const roleSaving = ref(false)

const resetResult = ref<PasswordResetResult | null>(null)

function isSelf(u: SysUser): boolean {
  return u.id === userStore.user?.id
}

/** 演示环境默认账号（id <= 2，即 admin 与 test）禁止修改、分配角色与重置密码 */
function isDemoProtectedUser(u: SysUser): boolean {
  return u.id <= 2
}

function canAssignUserRole(u: SysUser): boolean {
  if (!hasPermission('user:assignRole') || isSelf(u) || isDemoProtectedUser(u)) return false
  return u.canAssignRole !== false
}

function canResetUserPwd(u: SysUser): boolean {
  if (!hasPermission('user:resetPwd') || isSelf(u) || isDemoProtectedUser(u)) return false
  return u.canResetPwd !== false
}

function canToggleUserEnabled(u: SysUser): boolean {
  if (!hasPermission('user:edit') || isSelf(u) || isDemoProtectedUser(u)) return false
  return u.canEdit !== false
}

function hasRowActions(u: SysUser): boolean {
  return canAssignUserRole(u) || canResetUserPwd(u) || canToggleUserEnabled(u)
}

function formatJobs(u: SysUser): string {
  if (!u.jobs || u.jobs.length === 0) return ''
  return ` · ${u.jobs[0].name}`
}

function callUser(phone?: string) {
  if (!phone) return
  uni.makePhoneCall({ phoneNumber: phone })
}

function copyEmail(email?: string) {
  if (!email) return
  copyText(email, '邮箱已复制')
}

async function loadDepts() {
  try {
    const res = await getDepts({ enabled: true })
    deptList.value = res?.content || []
  } catch {
    deptList.value = []
  }
}

async function loadUsers(reset = true) {
  if (loading.value) return
  if (reset) page.value = 1
  loading.value = true
  try {
    const res = await getUsers({
      blurry: blurry.value.trim() || undefined,
      deptId: selectedDeptId.value,
      page: page.value,
      size: 15
    })
    const rows = res?.content || []
    userList.value = reset ? rows : [...userList.value, ...rows]
    total.value = res?.totalElements ?? userList.value.length
  } finally {
    loading.value = false
  }
}

function selectDept(deptId?: number) {
  if (selectedDeptId.value === deptId) return
  selectedDeptId.value = deptId
  loadUsers(true)
}

async function openRoleSheet(u: SysUser) {
  if (isDemoProtectedUser(u)) {
    uni.showToast({ title: '演示环境不能操作默认账号', icon: 'none' })
    return
  }
  roleTarget.value = u
  selectedRoleIds.value = (u.roles || []).map((r) => r.id)
  if (assignableRoles.value.length === 0) {
    try {
      assignableRoles.value = await getAssignableRoles()
    } catch {
      assignableRoles.value = []
    }
  }
}

function toggleRoleId(roleId: number) {
  const idx = selectedRoleIds.value.indexOf(roleId)
  if (idx >= 0) {
    selectedRoleIds.value.splice(idx, 1)
  } else {
    selectedRoleIds.value.push(roleId)
  }
}

async function submitAssignRoles() {
  if (!roleTarget.value || roleSaving.value) return
  if (selectedRoleIds.value.length === 0) {
    uni.showToast({ title: '请至少选择一个角色', icon: 'none' })
    return
  }
  roleSaving.value = true
  try {
    await assignUserRoles(roleTarget.value.id, [...selectedRoleIds.value])
    roleTarget.value = null
    uni.showToast({ title: '角色分配已更新', icon: 'success' })
    loadUsers(true)
  } finally {
    roleSaving.value = false
  }
}

function confirmResetPwd(u: SysUser) {
  if (isDemoProtectedUser(u)) {
    uni.showToast({ title: '演示环境不能重置默认账号密码', icon: 'none' })
    return
  }
  uni.showModal({
    title: '重置用户密码',
    content: `确认为「${u.nickName || u.username}」生成新的一次性随机密码吗？`,
    confirmColor: '#1677ff',
    success: async (res) => {
      if (!res.confirm) return
      const results = await resetUserPwd([u.id])
      if (Array.isArray(results) && results.length > 0) {
        resetResult.value = results[0]
      } else {
        uni.showToast({ title: '密码已重置', icon: 'success' })
      }
    }
  })
}

function copyResetPassword() {
  if (!resetResult.value) return
  copyText(
    `账号：${resetResult.value.username}\n新密码：${resetResult.value.password}`,
    '一次性密码已复制'
  )
}

function confirmToggleStatus(u: SysUser) {
  if (isDemoProtectedUser(u)) {
    uni.showToast({ title: '演示环境不能操作默认账号', icon: 'none' })
    return
  }
  const nextState = !u.enabled
  uni.showModal({
    title: nextState ? '启用账号' : '禁用账号',
    content: `确认${nextState ? '启用' : '禁用'}用户「${u.nickName || u.username}」吗？`,
    confirmColor: nextState ? '#1677ff' : '#ef4444',
    success: async (res) => {
      if (!res.confirm) return
      await updateUser({
        ...u,
        enabled: nextState
      })
      u.enabled = nextState
      uni.showToast({ title: nextState ? '已启用账号' : '已禁用账号', icon: 'success' })
    }
  })
}

onLoad(async () => {
  const ok = await userStore.ensureAuth()
  if (!ok) return
  await Promise.allSettled([loadDepts(), loadUsers(true)])
})

onPullDownRefresh(async () => {
  await loadUsers(true)
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (userList.value.length < total.value && !loading.value) {
    page.value += 1
    loadUsers(false)
  }
})
</script>

<style scoped lang="scss">
.users-page {
  padding: 0 26rpx 48rpx;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.sticky-filter-bar {
  position: sticky;
  top: var(--window-top);
  z-index: 12;
  background-color: var(--el-bg-canvas);
  padding: 20rpx 0 10rpx;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.search-btn {
  font-size: 25rpx;
  font-weight: 600;
  color: var(--el-primary);
  padding: 8rpx 6rpx;
}

.dept-scroll {
  width: 100%;
  white-space: nowrap;
}

.dept-strip {
  display: inline-flex;
  gap: 12rpx;
  padding-bottom: 4rpx;
}

.dept-chip {
  padding: 10rpx 22rpx;
  border-radius: 16rpx;
  background-color: var(--el-bg-surface);
  border: 1px solid var(--el-border-color);
  font-size: 24rpx;
  font-weight: 600;
  color: var(--el-text-sub);
  flex-shrink: 0;
}

.dept-chip.active {
  background-color: var(--el-primary);
  border-color: var(--el-primary);
  color: #ffffff;
}

.user-stack {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.user-card {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.user-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12rpx;
}

.user-left {
  display: flex;
  align-items: center;
  gap: 18rpx;
  min-width: 0;
  flex: 1;
}

.user-avatar,
.user-avatar-img {
  width: 76rpx;
  height: 76rpx;
  border-radius: 22rpx;
  flex-shrink: 0;
}

.user-avatar {
  background-color: var(--el-primary-soft);
  color: var(--el-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  font-weight: 700;
}

.user-avatar.disabled {
  background-color: var(--el-bg-pill);
  color: var(--el-text-muted);
}

.user-info {
  min-width: 0;
  flex: 1;
}

.name-line {
  display: flex;
  align-items: baseline;
  gap: 10rpx;
}

.nick-text {
  font-size: 29rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.account-text {
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.meta-line {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin-top: 6rpx;
}

.dept-text {
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.contact-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.phone-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  flex-shrink: 0;
}

.contact-text {
  color: var(--el-text-sub);
}

.action-grid {
  display: flex;
  gap: 12rpx;
  padding-top: 14rpx;
  border-top: 1px solid var(--el-divider-color);
}

.action-btn {
  flex: 1;
  height: 60rpx;
  border-radius: 14rpx;
  background-color: var(--el-bg-subtle);
  color: var(--el-text-regular);
  font-size: 23rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-btn.is-danger {
  background-color: var(--el-danger-soft);
  color: var(--el-danger);
}

.action-btn.is-primary {
  background-color: var(--el-primary-soft);
  color: var(--el-primary);
}

.footer-note {
  text-align: center;
  padding: 12rpx 0;
  font-size: 21rpx;
  color: var(--el-text-muted);
}

.modal-head {
  margin-bottom: 8rpx;
}

.modal-title {
  flex: 1;
  min-width: 0;
  font-size: 32rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.modal-desc {
  display: block;
  font-size: 23rpx;
  color: var(--el-text-sub);
  margin: 0 0 22rpx;
}

.role-scroll {
  margin-bottom: 24rpx;
}

.role-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.role-row {
  padding: 18rpx 22rpx;
  border-radius: 18rpx;
  border: 1px solid var(--el-border-color);
  background-color: var(--el-bg-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.role-row.checked {
  border-color: var(--el-primary);
  background-color: var(--el-primary-soft);
}

.role-info {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.role-name {
  font-size: 26rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.role-desc {
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.role-check {
  width: 36rpx;
  height: 36rpx;
  border-radius: 10rpx;
  border: 1px solid var(--el-border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.role-check.checked {
  background-color: var(--el-primary);
  border-color: var(--el-primary);
}

.check-mark {
  color: #ffffff;
  font-size: 22rpx;
  font-weight: 700;
}

.empty-role-tip {
  display: block;
  text-align: center;
  padding: 28rpx 0;
  font-size: 24rpx;
  color: var(--el-text-muted);
}

.pwd-result-box {
  padding: 24rpx;
  border-radius: 20rpx;
  background-color: #141c2b;
  color: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  margin-bottom: 24rpx;
}

.pwd-user {
  font-size: 24rpx;
  color: #94a3b8;
}

.pwd-val {
  font-size: 36rpx;
  font-weight: 700;
  color: #34d399;
  letter-spacing: 2rpx;
}

.modal-actions {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 16rpx;
}

.modal-btn {
  height: 82rpx;
  font-size: 27rpx;
}
</style>
