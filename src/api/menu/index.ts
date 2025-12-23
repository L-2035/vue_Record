import request from '@/axios'

export const getMenuListApi = () => {
  //   return request.get({ url: '/mock/menu/list' })
  return request.get({ url: '/api/Auth/menuList' })
}
