import { request, uploadFile } from '@/utils/request'
import { encrypt } from '@/utils/rsaEncrypt'
import type { DeptItem, PageResult, PasswordResetResult, RoleItem, SysUser } from '@/types/api'

/** 分页查询用户列表 */
export function getUsers(params: { blurry?: string; deptId?: number; enabled?: boolean; page: number; size: number }) {
  return request<PageResult<SysUser>>({
    url: 'api/users',
    method: 'GET',
    params
  })
}

/** 查询部门列表（默认取顶级或全部启用部门） */
export function getDepts(params?: { enabled?: boolean; pid?: number; name?: string }) {
  return request<PageResult<DeptItem>>({
    url: 'api/dept',
    method: 'GET',
    params: params || { enabled: true }
  })
}

/** 修改用户信息（用于启停账号等） */
export function updateUser(data: Partial<SysUser> & { id: number }) {
  return request<void>({
    url: 'api/users',
    method: 'PUT',
    data
  })
}

/** 管理员重置指定用户密码，返回一次性随机口令 */
export function resetUserPwd(ids: number[]) {
  return request<PasswordResetResult[]>({
    url: 'api/users/resetPwd',
    method: 'PUT',
    data: ids
  })
}

/** 获取当前账号允许分配的角色白名单 */
export function getAssignableRoles() {
  return request<RoleItem[]>({
    url: 'api/roles/assignable',
    method: 'GET'
  })
}

/** 独立为指定用户分配角色 */
export function assignUserRoles(id: number, roleIds: number[]) {
  return request<void>({
    url: `api/users/${id}/roles`,
    method: 'PUT',
    data: { roleIds }
  })
}

/** 个人中心修改基本资料 */
export function updateCenter(data: { id: number; nickName: string; phone: string; gender: string }) {
  return request<void>({
    url: 'api/users/center',
    method: 'PUT',
    data
  })
}

/** 个人中心修改密码（RSA 加密） */
export function updatePass(oldPass: string, newPass: string) {
  return request<void>({
    url: 'api/users/updatePass',
    method: 'POST',
    data: {
      oldPass: encrypt(oldPass),
      newPass: encrypt(newPass)
    }
  })
}

/** 发送邮箱换绑验证码 */
export function sendResetEmailCode(email: string) {
  return request<void>({
    url: 'api/code/resetEmail',
    method: 'POST',
    params: { email }
  })
}

/** 通过邮箱验证码修改绑定邮箱 */
export function updateEmail(code: string, email: string, password: string) {
  return request<void>({
    url: `api/users/updateEmail/${encodeURIComponent(code)}`,
    method: 'POST',
    data: {
      email,
      password: encrypt(password)
    }
  })
}

/** 个人中心上传头像 */
export function uploadAvatar(filePath: string) {
  return uploadFile<{ avatar?: string }>('api/users/updateAvatar', filePath, 'avatar')
}
