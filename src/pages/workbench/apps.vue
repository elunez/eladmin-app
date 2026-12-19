<template>
  <view class="page-root apps-page" :class="appStore.themeClass">
    <!-- 吸顶搜索栏 -->
    <view class="sticky-search-bar">
      <view class="el-search-bar apps-search-box">
        <AppIcon name="search" :color="appStore.isDark ? '#64748b' : '#94a3b8'" :size="30" />
        <input
          v-model="keyword"
          class="el-search-input apps-search-input"
          type="text"
          confirm-type="search"
          placeholder="搜索应用名称、模块或关键词"
          placeholder-style="color: #94a3b8;"
        />
        <view v-if="keyword" class="search-clear" @tap="clearSearch">
          <AppIcon name="close" :color="appStore.isDark ? '#94a3b8' : '#64748b'" :size="26" />
        </view>
      </view>
    </view>

    <view class="apps-body">
      <!-- 首页常用置顶卡片（搜索态收起以突出搜索结果） -->
      <view v-if="!trimmedKeyword && visibleMenus.length > 0" class="el-card pinned-card">
        <view class="pinned-head">
          <view class="pinned-title-wrap">
            <text class="pinned-title">首页常用</text>
            <text class="pinned-count tabular">
              {{ activePinnedList.length }}/{{ MAX_WORKBENCH_PINNED }}
            </text>
          </view>
          <view v-if="!editMode" class="pinned-actions">
            <text class="action-link" @tap="enterEditMode">管理常用</text>
          </view>
          <view v-else class="pinned-actions">
            <text class="action-muted" @tap="handleResetDefault">恢复默认</text>
            <view class="done-pill" @tap="saveAndExitEdit">
              <text class="done-pill-text">完成</text>
            </view>
          </view>
        </view>

        <!-- 普通态：横向紧凑图标条（点击直达） -->
        <template v-if="!editMode">
          <scroll-view scroll-x class="pinned-strip-scroll" :show-scrollbar="false">
            <view class="pinned-strip">
              <view
                v-for="item in pinnedMenus"
                :key="item.key"
                class="strip-item"
                @tap="handleItemTap(item)"
              >
                <view
                  class="strip-icon"
                  :style="{ backgroundColor: appStore.isDark ? item.darkBg : item.bg }"
                >
                  <AppIcon :name="item.icon" :color="item.color" :size="32" />
                </view>
              </view>
            </view>
          </scroll-view>
          <text class="pinned-hint">点图标可快速进入，点右上角「管理常用」自定义工作台入口</text>
        </template>

        <!-- 编辑态：4 列网格，支持点击前移排序与角标移除 -->
        <template v-else>
          <text class="edit-tip">
            点图标可向前调整顺序，点红色角标移除，在下方分组点蓝色角标添加
          </text>
          <view class="apps-grid cols-4 edit-grid">
            <view
              v-for="(item, index) in draftPinnedMenus"
              :key="item.key"
              class="app-tile"
              @tap="moveDraftForward(index)"
            >
              <view class="tile-icon-wrap">
                <view
                  class="tile-icon"
                  :style="{ backgroundColor: appStore.isDark ? item.darkBg : item.bg }"
                >
                  <AppIcon :name="item.icon" :color="item.color" :size="40" />
                </view>
                <view class="corner-badge is-remove" @tap.stop="removeDraftKey(item.key)">
                  <AppIcon name="minus" color="#ffffff" :size="20" :stroke-width="2.6" />
                </view>
              </view>
              <text class="tile-name">{{ item.label }}</text>
            </view>

            <view v-if="draftPinnedMenus.length < MAX_WORKBENCH_PINNED" class="app-tile is-placeholder">
              <view class="tile-icon is-dashed">
                <AppIcon
                  name="plus"
                  :color="appStore.isDark ? '#64748b' : '#94a3b8'"
                  :size="32"
                />
              </view>
              <text class="tile-name is-muted">
                还可添 {{ MAX_WORKBENCH_PINNED - draftPinnedMenus.length }} 项
              </text>
            </view>
          </view>
        </template>
      </view>

      <!-- 分组白卡列表 -->
      <template v-if="filteredGroups.length > 0">
        <view v-for="group in filteredGroups" :key="group.id" class="el-card group-card">
          <view class="group-head">
            <text class="group-title">{{ group.name }}</text>
            <text class="group-count tabular">{{ group.items.length }} 项</text>
          </view>

          <view class="apps-grid cols-4">
            <view
              v-for="item in group.items"
              :key="item.key"
              class="app-tile"
              @tap="handleGroupItemTap(item)"
            >
              <view class="tile-icon-wrap">
                <view
                  class="tile-icon"
                  :style="{ backgroundColor: appStore.isDark ? item.darkBg : item.bg }"
                >
                  <AppIcon :name="item.icon" :color="item.color" :size="40" />
                </view>
                <view
                  v-if="editMode"
                  class="corner-badge"
                  :class="isInDraft(item.key) ? 'is-added' : 'is-add'"
                >
                  <AppIcon
                    :name="isInDraft(item.key) ? 'check' : 'plus'"
                    color="#ffffff"
                    :size="20"
                    :stroke-width="2.6"
                  />
                </view>
              </view>
              <text class="tile-name">{{ item.label }}</text>
            </view>
          </view>
        </view>
      </template>

      <!-- 搜索无结果空态 -->
      <EmptyState
        v-else
        title="未找到匹配的应用"
        :description="
          trimmedKeyword
            ? `没有与「${trimmedKeyword}」相关的可用功能入口`
            : '当前账号暂无可展示的应用模块'
        "
        :action-text="trimmedKeyword ? '清空搜索' : ''"
        glyph="○"
        @action="clearSearch"
      />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import AppIcon from '@/components/AppIcon.vue'
import EmptyState from '@/components/EmptyState.vue'
import {
  MAX_WORKBENCH_PINNED,
  filterMenuGroups,
  getDefaultPinnedMenus,
  getVisibleMenuGroups,
  getVisibleMenus,
  navigateToMenu,
  resetPinnedMenuKeys,
  resolvePinnedMenus,
  savePinnedMenuKeys,
  type MenuItemConfig
} from '@/config/menus'
import { useAppStore, useUserStore } from '@/stores'

const appStore = useAppStore()
const userStore = useUserStore()

const keyword = ref('')
const editMode = ref(false)
const draftKeys = ref<string[]>([])
const pinnedRevision = ref(0)

const trimmedKeyword = computed(() => keyword.value.trim())

const visibleGroups = computed(() => {
  void userStore.permissions
  void userStore.roles
  void userStore.user?.username
  return getVisibleMenuGroups()
})

const visibleMenus = computed(() => {
  void userStore.permissions
  void userStore.roles
  void userStore.user?.username
  return getVisibleMenus()
})

const pinnedMenus = computed<MenuItemConfig[]>(() => {
  void pinnedRevision.value
  return resolvePinnedMenus(visibleMenus.value, userStore.user?.username)
})

const draftPinnedMenus = computed<MenuItemConfig[]>(() => {
  const map = new Map(visibleMenus.value.map((item) => [item.key, item]))
  const list: MenuItemConfig[] = []
  for (const key of draftKeys.value) {
    const found = map.get(key)
    if (found) list.push(found)
  }
  return list
})

const activePinnedList = computed(() => (editMode.value ? draftPinnedMenus.value : pinnedMenus.value))

const filteredGroups = computed(() => filterMenuGroups(visibleGroups.value, keyword.value))

function isInDraft(key: string): boolean {
  return draftKeys.value.includes(key)
}

function clearSearch() {
  keyword.value = ''
}

function enterEditMode() {
  draftKeys.value = pinnedMenus.value.map((item) => item.key)
  editMode.value = true
}

function saveAndExitEdit() {
  if (draftKeys.value.length === 0) {
    uni.showToast({ title: '首页至少保留 1 个常用应用', icon: 'none' })
    return
  }
  savePinnedMenuKeys(userStore.user?.username, draftKeys.value)
  pinnedRevision.value += 1
  editMode.value = false
  uni.showToast({ title: '首页常用已更新', icon: 'success' })
}

function handleResetDefault() {
  resetPinnedMenuKeys(userStore.user?.username)
  pinnedRevision.value += 1
  draftKeys.value = getDefaultPinnedMenus(visibleMenus.value).map((item) => item.key)
  uni.showToast({ title: '已恢复默认常用', icon: 'none' })
}

function removeDraftKey(key: string) {
  if (draftKeys.value.length <= 1) {
    uni.showToast({ title: '首页至少保留 1 个常用应用', icon: 'none' })
    return
  }
  draftKeys.value = draftKeys.value.filter((k) => k !== key)
}

function moveDraftForward(index: number) {
  if (index <= 0) {
    uni.showToast({ title: '已排在第一位', icon: 'none' })
    return
  }
  const next = [...draftKeys.value]
  const current = next[index]
  next[index] = next[index - 1]
  next[index - 1] = current
  draftKeys.value = next
}

function toggleDraftKey(key: string) {
  if (isInDraft(key)) {
    removeDraftKey(key)
    return
  }
  if (draftKeys.value.length >= MAX_WORKBENCH_PINNED) {
    uni.showToast({ title: `首页常用最多添加 ${MAX_WORKBENCH_PINNED} 个应用`, icon: 'none' })
    return
  }
  draftKeys.value = [...draftKeys.value, key]
}

function handleItemTap(item: MenuItemConfig) {
  navigateToMenu(item)
}

function handleGroupItemTap(item: MenuItemConfig) {
  if (editMode.value) {
    toggleDraftKey(item.key)
    return
  }
  navigateToMenu(item)
}

onShow(async () => {
  const authed = await userStore.ensureAuth()
  if (!authed) return
  pinnedRevision.value += 1
})
</script>

<style scoped lang="scss">
.apps-page {
  padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
}

.sticky-search-bar {
  position: sticky;
  top: var(--window-top);
  z-index: 20;
  background-color: var(--el-bg-canvas);
  padding: 20rpx 28rpx 16rpx;
}

.apps-search-box {
  height: 76rpx;
  padding: 0 22rpx;
}

.apps-search-input {
  font-size: 28rpx;
}

.search-clear {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background-color: var(--el-bg-pill);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.apps-body {
  padding: 6rpx 28rpx 0;
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.pinned-card {
  padding: 24rpx 24rpx 22rpx;
}

.pinned-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.pinned-title-wrap {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.pinned-title {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.pinned-count {
  font-size: 21rpx;
  font-weight: 600;
  color: var(--el-primary);
  background-color: var(--el-primary-soft);
  padding: 2rpx 12rpx;
  border-radius: 99rpx;
}

.pinned-actions {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.action-link {
  font-size: 24rpx;
  font-weight: 600;
  color: var(--el-primary);
}

.action-muted {
  font-size: 24rpx;
  color: var(--el-text-sub);
}

.done-pill {
  padding: 8rpx 22rpx;
  border-radius: 99rpx;
  background-color: var(--el-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.done-pill-text {
  font-size: 23rpx;
  font-weight: 600;
  color: #ffffff;
}

.pinned-strip-scroll {
  width: 100%;
  margin-top: 20rpx;
}

.pinned-strip {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.strip-item {
  flex-shrink: 0;
}

.strip-item:active {
  opacity: 0.72;
}

.strip-icon {
  width: 68rpx;
  height: 68rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pinned-hint {
  display: block;
  margin-top: 16rpx;
  font-size: 21rpx;
  color: var(--el-text-muted);
}

.edit-tip {
  display: block;
  margin-top: 12rpx;
  font-size: 22rpx;
  color: var(--el-text-sub);
  line-height: 1.5;
}

.edit-grid {
  margin-top: 22rpx;
}

.group-card {
  padding: 24rpx 18rpx 28rpx;
}

.group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10rpx 22rpx;
}

.group-title {
  font-size: 28rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.group-count {
  font-size: 22rpx;
  color: var(--el-text-muted);
}

.apps-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 28rpx 10rpx;
}

.app-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
}

.app-tile:active {
  opacity: 0.72;
}

.app-tile.is-placeholder:active {
  opacity: 1;
}

.tile-icon-wrap {
  position: relative;
}

.tile-icon {
  width: 84rpx;
  height: 84rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

.tile-icon.is-dashed {
  background-color: var(--el-bg-subtle);
  border: 1.5px dashed var(--el-border-color);
}

.corner-badge {
  position: absolute;
  top: -10rpx;
  right: -10rpx;
  width: 34rpx;
  height: 34rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3rpx solid var(--el-bg-surface);
  box-sizing: border-box;
}

.corner-badge.is-remove {
  background-color: #ef4444;
}

.corner-badge.is-add {
  background-color: #1677ff;
}

.corner-badge.is-added {
  background-color: #10b981;
}

.tile-name {
  font-size: 23rpx;
  font-weight: 500;
  color: var(--el-text-regular);
  white-space: nowrap;
}

.tile-name.is-muted {
  color: var(--el-text-muted);
  font-size: 21rpx;
}
</style>
