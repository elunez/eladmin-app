<template>
  <view class="page-root security-page" :class="appStore.themeClass">
    <view class="seg-bar">
      <view
        class="seg-item"
        :class="{ active: activeTab === 'password' }"
        @tap="activeTab = 'password'"
      >
        <text>修改密码</text>
      </view>
      <view
        class="seg-item"
        :class="{ active: activeTab === 'email' }"
        @tap="activeTab = 'email'"
      >
        <text>换绑邮箱</text>
      </view>
    </view>

    <!-- 修改密码 -->
    <view v-if="activeTab === 'password'" class="el-card sec-card">
      <view class="sec-tip">请妥善保管新密码，修改成功后需重新登录。</view>

      <view class="field-item">
        <text class="field-label">当前旧密码</text>
        <input
          v-model="passForm.oldPass"
          class="field-input"
          password
          placeholder="请输入旧密码"
          placeholder-style="color: #94a3b8"
        />
      </view>

      <view class="field-item">
        <text class="field-label">新密码</text>
        <input
          v-model="passForm.newPass"
          class="field-input"
          password
          placeholder="6-20 位字母与数字组合"
          placeholder-style="color: #94a3b8"
        />
      </view>

      <view class="field-item">
        <text class="field-label">确认新密码</text>
        <input
          v-model="passForm.confirmPass"
          class="field-input"
          password
          placeholder="请再次输入新密码"
          placeholder-style="color: #94a3b8"
        />
      </view>

      <button class="el-btn-primary sec-btn" :loading="submitting" @tap="submitPass">
        确认修改密码
      </button>
    </view>

    <!-- 换绑邮箱 -->
    <view v-else class="el-card sec-card">
      <view class="sec-tip">当前绑定邮箱：{{ userStore.user?.email || '尚未绑定' }}</view>

      <view class="field-item">
        <text class="field-label">新邮箱地址</text>
        <input
          v-model="emailForm.email"
          class="field-input"
          type="text"
          placeholder="请输入新的邮箱地址"
          placeholder-style="color: #94a3b8"
        />
      </view>

      <view class="field-item">
        <text class="field-label">邮箱验证码</text>
        <view class="code-row">
          <input
            v-model="emailForm.code"
            class="field-input code-input"
            type="text"
            placeholder="输入 6 位验证码"
            placeholder-style="color: #94a3b8"
          />
          <button
            class="code-btn"
            :disabled="cooldown > 0 || sendingCode"
            @tap="handleSendCode"
          >
            {{ cooldown > 0 ? `${cooldown}s` : '获取验证码' }}
          </button>
        </view>
      </view>

      <view class="field-item">
        <text class="field-label">当前登录密码</text>
        <input
          v-model="emailForm.password"
          class="field-input"
          password
          placeholder="验证当前登录密码"
          placeholder-style="color: #94a3b8"
        />
      </view>

      <button class="el-btn-primary sec-btn" :loading="submitting" @tap="submitEmail">
        确认换绑邮箱
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onUnmounted, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { sendResetEmailCode, updateEmail, updatePass } from '@/api/user'
import { useAppStore, useNoticeStore, useUserStore } from '@/stores'

const appStore = useAppStore()
const userStore = useUserStore()
const noticeStore = useNoticeStore()

const activeTab = ref<'password' | 'email'>('password')
const submitting = ref(false)
const sendingCode = ref(false)
const cooldown = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

const passForm = reactive({
  oldPass: '',
  newPass: '',
  confirmPass: ''
})

const emailForm = reactive({
  email: '',
  code: '',
  password: ''
})

onLoad((query) => {
  if (query?.tab === 'email') {
    activeTab.value = 'email'
  }
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

async function submitPass() {
  if (!passForm.oldPass || !passForm.newPass) {
    uni.showToast({ title: '请完整填写旧密码和新密码', icon: 'none' })
    return
  }
  if (passForm.newPass.length < 6 || passForm.newPass.length > 20) {
    uni.showToast({ title: '新密码长度需在 6 到 20 位之间', icon: 'none' })
    return
  }
  if (passForm.newPass !== passForm.confirmPass) {
    uni.showToast({ title: '两次输入的新密码不一致', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    await updatePass(passForm.oldPass, passForm.newPass)
    uni.showToast({ title: '密码已更新，请重新登录', icon: 'none' })
    setTimeout(async () => {
      noticeStore.stopRealtime()
      await userStore.logoutAndRedirect()
    }, 900)
  } finally {
    submitting.value = false
  }
}

async function handleSendCode() {
  const mail = emailForm.email.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    uni.showToast({ title: '请输入有效的邮箱地址', icon: 'none' })
    return
  }
  sendingCode.value = true
  try {
    await sendResetEmailCode(mail)
    uni.showToast({ title: '验证码已发送，请查收邮件', icon: 'none' })
    cooldown.value = 60
    timer = setInterval(() => {
      cooldown.value -= 1
      if (cooldown.value <= 0 && timer) {
        clearInterval(timer)
        timer = null
      }
    }, 1000)
  } finally {
    sendingCode.value = false
  }
}

async function submitEmail() {
  if (!emailForm.email.trim() || !emailForm.code.trim() || !emailForm.password) {
    uni.showToast({ title: '请完整填写邮箱、验证码和密码', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    await updateEmail(emailForm.code.trim(), emailForm.email.trim(), emailForm.password)
    await userStore.fetchUserInfo(true)
    uni.showToast({ title: '邮箱换绑成功', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 600)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.security-page {
  padding: 24rpx 28rpx;
}

.seg-bar {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12rpx;
  padding: 8rpx;
  background-color: var(--el-bg-surface);
  border: 1px solid var(--el-border-color);
  border-radius: 22rpx;
  margin-bottom: 24rpx;
}

.seg-item {
  height: 68rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.seg-item.active {
  background-color: var(--el-primary);
  color: #ffffff;
}

.sec-card {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  padding: 30rpx 28rpx;
}

.sec-tip {
  font-size: 23rpx;
  color: var(--el-text-sub);
  background-color: var(--el-bg-subtle);
  padding: 16rpx 20rpx;
  border-radius: 16rpx;
  line-height: 1.55;
}

.field-item {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.field-label {
  font-size: 25rpx;
  font-weight: 600;
  color: var(--el-text-regular);
}

.field-input {
  height: 84rpx;
  padding: 0 22rpx;
  border-radius: 18rpx;
  border: 1px solid var(--el-border-color);
  background-color: var(--el-bg-subtle);
  font-size: 27rpx;
  color: var(--el-text-main);
}

.code-row {
  display: flex;
  gap: 14rpx;
}

.code-input {
  flex: 1;
}

.code-btn {
  height: 84rpx;
  padding: 0 24rpx;
  border-radius: 18rpx;
  background-color: var(--el-primary-soft);
  color: var(--el-primary);
  font-size: 24rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  flex-shrink: 0;
}

.code-btn::after {
  border: none;
}

.sec-btn {
  margin-top: 8rpx;
}
</style>
