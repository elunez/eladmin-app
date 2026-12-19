import { request } from '@/utils/request'
import type { AuthInfoResponse, CaptchaResponse, LoginResponse } from '@/types/api'
import type { SitePublicConfig } from '@/types/settings'

/** 获取登录图形验证码及验证码开关状态 */
export function getCodeImg() {
  return request<CaptchaResponse>({
    url: 'auth/code',
    method: 'GET',
    skipAuth: true
  })
}

/** 账号密码登录（password 需先经 RSA 加密） */
export function login(data: { username: string; password: string; code: string; uuid: string }) {
  return request<LoginResponse>({
    url: 'auth/login',
    method: 'POST',
    data,
    skipAuth: true
  })
}

/** 获取当前登录用户信息、角色与权限列表 */
export function getInfo() {
  return request<AuthInfoResponse>({
    url: 'auth/info',
    method: 'GET'
  })
}

/** 注销当前服务端登录会话 */
export function logout() {
  return request<void>({
    url: 'auth/logout',
    method: 'DELETE',
    silentError: true
  })
}

/** 获取站点公开配置（标题、页脚、备案号） */
export function getSiteConfig() {
  return request<SitePublicConfig>({
    url: 'api/config/site',
    method: 'GET',
    skipAuth: true,
    silentError: true
  })
}
