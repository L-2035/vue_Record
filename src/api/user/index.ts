import request from '@/axios'
import type { IdsParams } from './types'

export const getTableListApi = (params: any) => {
  return request.get({ url: '/api/Auth/userTable', params })
}

export const saveTableApi = (data: any): Promise<IResponse> => {
  return request.post({ url: '/api/Auth/saveUser', data })
}

export const delTableListApi = (ids: string[] | number[]): Promise<IResponse> => {
  return request.post({ url: '/api/Auth/deleteUsers', data: { ids } })
}
