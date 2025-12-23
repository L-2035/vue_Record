import request from '@/axios'

export const getRoleListApi = (params?: any) => {
  //   return request.get({ url: '/mock/role/table', params })
  return request.get({ url: '/api/Auth/roleTable', params })
}

export const saveRoleApi = (data: any) => {
  // console.log('保存角色数据：', data)
  return request.post({ url: '/api/Auth/saveRole', data })
}

export const deleteRoleApi = (roleId: number) => {
  return request.delete({ url: '/api/Auth/deleteRole', params: { roleId } })
}
