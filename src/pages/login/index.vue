<template>
  <view class="minimal-login" :class="appStore.themeClass">
    <view class="login-body">
      <view class="top-spacer" />

      <view class="main-block">
        <!-- 主副标题 -->
        <text class="page-heading">欢迎回来</text>
        <text class="page-sub">登录 {{ appStore.siteTitle }}</text>

        <!-- 无界极简表单 -->
        <view class="form-wrap">
          <view class="field-block">
            <text class="field-label">账号</text>
            <view class="field-ctrl" :class="{ 'is-focus': focusedField === 'username' }">
              <input
                v-model="form.username"
                class="field-input"
                type="text"
                placeholder="输入登录账号"
                placeholder-class="field-placeholder"
                confirm-type="next"
                @focus="focusedField = 'username'"
                @blur="focusedField = ''"
              />
              <view
                v-if="form.username"
                class="ctrl-icon-hit"
                @tap="form.username = ''"
              >
                <AppIcon name="close" color="#94a3b8" :size="30" :stroke-width="2.1" />
              </view>
            </view>
          </view>

          <view class="field-block">
            <text class="field-label">密码</text>
            <view class="field-ctrl" :class="{ 'is-focus': focusedField === 'password' }">
              <input
                v-model="form.password"
                class="field-input"
                :password="!showPassword"
                placeholder="输入登录密码"
                placeholder-class="field-placeholder"
                confirm-type="done"
                @focus="focusedField = 'password'"
                @blur="focusedField = ''"
                @confirm="handleLogin"
              />
              <view class="ctrl-icon-hit" @tap="showPassword = !showPassword">
                <AppIcon
                  :name="showPassword ? 'eye' : 'eye-off'"
                  :color="showPassword ? '#334155' : '#94a3b8'"
                  :size="34"
                />
              </view>
            </view>
          </view>

          <view v-if="captchaEnabled" class="field-block">
            <text class="field-label">验证码</text>
            <view class="captcha-row">
              <view class="field-ctrl captcha-input-ctrl" :class="{ 'is-focus': focusedField === 'code' }">
                <input
                  v-model="form.code"
                  class="field-input"
                  type="text"
                  placeholder="输入验证码"
                  placeholder-class="field-placeholder"
                  confirm-type="done"
                  @focus="focusedField = 'code'"
                  @blur="focusedField = ''"
                  @confirm="handleLogin"
                />
              </view>
              <view class="captcha-box" @tap="loadCaptcha">
                <image v-if="codeImg" :src="codeImg" class="captcha-img" mode="aspectFit" />
                <text v-else class="captcha-tip">{{ codeLoading ? '加载中' : '重试' }}</text>
              </view>
            </view>
          </view>

          <view class="aux-row">
            <view class="remember-wrap" @tap="form.rememberMe = !form.rememberMe">
              <view class="check-box" :class="{ checked: form.rememberMe }">
                <text v-if="form.rememberMe" class="check-tick">✓</text>
              </view>
              <text class="remember-text">记住账号</text>
            </view>
            <text v-if="captchaEnabled" class="refresh-tip" @tap="loadCaptcha">点击图片刷新</text>
          </view>

          <button
            class="flat-submit-btn"
            :loading="submitting"
            :disabled="submitting"
            @tap="handleLogin"
          >
            {{ submitting ? '登录中...' : '登录' }}
          </button>

          <view class="demo-account-bar">
            <text class="demo-account-item" @tap="fillDemoAccount('admin')">管理员 admin / 123456</text>
            <text class="demo-account-sep">·</text>
            <text class="demo-account-item" @tap="fillDemoAccount('test')">普通用户 test / 123456</text>
          </view>
        </view>
      </view>

      <view class="bottom-spacer" />

      <!-- 底部极简落款 -->
      <view class="page-footer">
        <text class="footer-text">ELADMIN Mobile · {{ appVersion }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import AppIcon from '@/components/AppIcon.vue'
import { APP_CONFIG } from '@/config/settings'
import { getCodeImg } from '@/api/auth'
import { useAppStore, useNoticeStore, useUserStore } from '@/stores'
import { getStorage } from '@/utils/storage'

const appStore = useAppStore()
const userStore = useUserStore()
const noticeStore = useNoticeStore()

const appVersion = APP_CONFIG.appVersion

const form = reactive({
  username: 'admin',
  password: '',
  code: '',
  uuid: '',
  rememberMe: true
})

function fillDemoAccount(username: 'admin' | 'test') {
  form.username = username
  form.password = '123456'
}

const focusedField = ref('')
const showPassword = ref(false)
const captchaEnabled = ref(true)
const codeImg = ref('')
const codeLoading = ref(false)
const submitting = ref(false)

onLoad(() => {
  const remembered = getStorage<{ username?: string; rememberMe?: boolean } | null>(
    APP_CONFIG.storageKeys.remember,
    null
  )
  if (remembered?.username) {
    form.username = remembered.username
    form.rememberMe = Boolean(remembered.rememberMe)
  }
  appStore.loadSiteConfig()
  loadCaptcha()
})

async function loadCaptcha() {
  if (codeLoading.value) return
  codeLoading.value = true
  try {
    const res = await getCodeImg()
    const enabled = res.captchaEnabled !== false
    captchaEnabled.value = enabled
    if (enabled) {
      codeImg.value = res.img || ''
      form.uuid = res.uuid || ''
    } else {
      codeImg.value = ''
      form.uuid = ''
      form.code = ''
    }
  } catch {
    codeImg.value = ''
  } finally {
    codeLoading.value = false
  }
}

async function handleLogin() {
  if (submitting.value || (captchaEnabled.value && codeLoading.value)) return
  if (!form.username.trim()) {
    uni.showToast({ title: '请输入登录账号', icon: 'none' })
    return
  }
  if (!form.password) {
    uni.showToast({ title: '请输入登录密码', icon: 'none' })
    return
  }
  if (captchaEnabled.value && !form.code.trim()) {
    uni.showToast({ title: '请输入验证码', icon: 'none' })
    return
  }

  submitting.value = true
  let loginSucceeded = false
  try {
    await userStore.loginWithPassword({
      username: form.username,
      password: form.password,
      code: form.code,
      uuid: form.uuid,
      rememberMe: form.rememberMe
    })
    loginSucceeded = true
    noticeStore.refreshUnreadCount()
    noticeStore.initRealtime()
    uni.showToast({ title: '登录成功', icon: 'success', duration: 1100 })
    setTimeout(() => {
      uni.switchTab({
        url: '/pages/workbench/index',
        fail: () => {
          submitting.value = false
        }
      })
    }, 300)
  } catch {
    form.code = ''
    loadCaptcha()
  } finally {
    if (!loginSucceeded) {
      submitting.value = false
    }
  }
}
</script>

<style scoped lang="scss">
.minimal-login {
  min-height: 100vh;
  min-height: 100dvh;
  background-color: var(--el-bg-surface);
  display: flex;
  flex-direction: column;
}

.login-body {
  flex: 1;
  width: 100%;
  max-width: 750rpx;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  padding: calc(var(--status-bar-height) + 20rpx) 44rpx calc(28rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.top-spacer {
  flex: 0.65;
  min-height: 36rpx;
}

.bottom-spacer {
  flex: 1;
  min-height: 44rpx;
}

.main-block {
  display: flex;
  flex-direction: column;
}

.page-heading {
  font-size: 52rpx;
  font-weight: 700;
  color: var(--el-text-main);
  letter-spacing: -0.6rpx;
  line-height: 1.22;
}

.page-sub {
  font-size: 27rpx;
  color: var(--el-text-sub);
  margin-top: 10rpx;
  margin-bottom: 46rpx;
}

.form-wrap {
  display: flex;
  flex-direction: column;
}

.field-block {
  margin-bottom: 24rpx;
}

.field-label {
  display: block;
  font-size: 25rpx;
  font-weight: 600;
  color: var(--el-text-regular);
  margin-bottom: 10rpx;
}

.field-ctrl {
  height: 84rpx;
  padding: 0 24rpx;
  border-radius: 16rpx;
  border: 1px solid #dce3ec;
  background-color: var(--el-bg-surface);
  box-shadow: 0 2rpx 6rpx rgba(15, 23, 42, 0.025);
  display: flex;
  align-items: center;
  gap: 12rpx;
  box-sizing: border-box;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.theme-dark .field-ctrl {
  border-color: var(--el-border-color);
  box-shadow: none;
}

.field-ctrl.is-focus {
  border-color: var(--el-primary);
  box-shadow: 0 0 0 6rpx rgba(22, 119, 255, 0.12);
}

.field-input {
  flex: 1;
  height: 80rpx;
  font-size: 32rpx;
  color: var(--el-text-main);
  min-width: 0;
}

.field-placeholder {
  color: #9ca3af;
  font-size: 28rpx;
}

.ctrl-icon-hit {
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.captcha-row {
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.captcha-input-ctrl {
  flex: 1;
  min-width: 0;
}

.captcha-box {
  width: 196rpx;
  height: 84rpx;
  padding: 4rpx 8rpx;
  border-radius: 16rpx;
  border: 1px solid #dce3ec;
  background-color: #ffffff;
  box-shadow: 0 2rpx 6rpx rgba(15, 23, 42, 0.025);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  box-sizing: border-box;
  flex-shrink: 0;
}

.captcha-img {
  width: 100%;
  height: 100%;
}

.captcha-tip {
  font-size: 24rpx;
  color: #6b7280;
}

.aux-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 2rpx 0 36rpx;
}

.remember-wrap {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.check-box {
  width: 32rpx;
  height: 32rpx;
  border-radius: 8rpx;
  border: 1.5px solid #cbd5e1;
  background-color: var(--el-bg-surface);
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

.check-box.checked {
  border-color: var(--el-primary);
  background-color: var(--el-primary);
}

.check-tick {
  color: #ffffff;
  font-size: 20rpx;
  font-weight: 700;
}

.remember-text {
  font-size: 26rpx;
  color: var(--el-text-sub);
}

.refresh-tip {
  font-size: 24rpx;
  color: var(--el-text-muted);
}

.flat-submit-btn {
  width: 100%;
  height: 86rpx;
  margin: 0;
  border-radius: 16rpx;
  border: none;
  background-color: var(--el-primary);
  color: #ffffff;
  font-size: 30rpx;
  font-weight: 600;
  letter-spacing: 2rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 20rpx -8rpx rgba(22, 119, 255, 0.36);
}

.flat-submit-btn::after {
  border: none;
}

.flat-submit-btn:active {
  background-color: #0f62d8;
  transform: scale(0.99);
}

.page-footer {
  padding-bottom: 8rpx;
  text-align: center;
}

.footer-text {
  font-size: 22rpx;
  color: var(--el-text-muted);
}

.demo-account-bar {
  margin-top: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10rpx;
  font-size: 22rpx;
  color: var(--el-text-muted);
}

.demo-account-item:active {
  color: var(--el-primary);
}

.demo-account-sep {
  opacity: 0.6;
}
</style>
