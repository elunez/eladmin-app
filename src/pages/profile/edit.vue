<template>
  <view class="page-root edit-page" :class="appStore.themeClass">
    <view class="el-card form-card">
      <view class="field-group">
        <text class="field-label">用户昵称</text>
        <input
          v-model="form.nickName"
          class="field-input"
          placeholder="请输入展示昵称"
          placeholder-style="color: #94a3b8"
        />
        <text class="field-tip">用于系统内展示，不作为登录账号</text>
      </view>

      <view class="field-group">
        <text class="field-label">手机号码</text>
        <input
          v-model="form.phone"
          class="field-input tabular"
          type="number"
          maxlength="11"
          placeholder="请输入 11 位手机号码"
          placeholder-style="color: #94a3b8"
        />
        <text class="field-tip">用于账号识别与通讯录联系，不可与其他账号重复</text>
      </view>

      <view class="field-group">
        <text class="field-label">性别</text>
        <view class="gender-row">
          <view
            class="gender-pill"
            :class="{ active: form.gender === '男' }"
            @tap="form.gender = '男'"
          >
            <text>男</text>
          </view>
          <view
            class="gender-pill"
            :class="{ active: form.gender === '女' }"
            @tap="form.gender = '女'"
          >
            <text>女</text>
          </view>
        </view>
      </view>
    </view>

    <button class="el-btn-primary save-btn" :loading="saving" :disabled="saving" @tap="handleSave">
      保存资料
    </button>
  </view>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { updateCenter } from '@/api/user'
import { useAppStore, useUserStore } from '@/stores'

const appStore = useAppStore()
const userStore = useUserStore()

const saving = ref(false)
const form = reactive({
  nickName: '',
  phone: '',
  gender: '男'
})

onLoad(() => {
  form.nickName = userStore.user?.nickName || ''
  form.phone = userStore.user?.phone || ''
  form.gender = userStore.user?.gender || '男'
})

async function handleSave() {
  if (!userStore.user?.id) return
  if (!form.nickName.trim()) {
    uni.showToast({ title: '昵称不能为空', icon: 'none' })
    return
  }
  if (!/^1[3-9]\d{9}$/.test(form.phone.trim())) {
    uni.showToast({ title: '请输入正确的 11 位手机号', icon: 'none' })
    return
  }
  saving.value = true
  try {
    await updateCenter({
      id: userStore.user.id,
      nickName: form.nickName.trim(),
      phone: form.phone.trim(),
      gender: form.gender
    })
    await userStore.fetchUserInfo(true)
    uni.showToast({ title: '资料已保存', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 600)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped lang="scss">
.edit-page {
  padding: 24rpx 28rpx;
}

.form-card {
  display: flex;
  flex-direction: column;
  gap: 28rpx;
  padding: 32rpx 28rpx;
}

.field-group {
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
  font-size: 28rpx;
  color: var(--el-text-main);
}

.field-tip {
  font-size: 21rpx;
  color: var(--el-text-muted);
}

.gender-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16rpx;
}

.gender-pill {
  height: 76rpx;
  border-radius: 18rpx;
  border: 1px solid var(--el-border-color);
  background-color: var(--el-bg-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 27rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.gender-pill.active {
  border-color: var(--el-primary);
  background-color: var(--el-primary-soft);
  color: var(--el-primary);
}

.save-btn {
  margin-top: 32rpx;
}
</style>
