import request from '@/axios'

export const getThermalListApi = () => {
  //   return request.get({ url: '/mock/role/table', params })
  return request.get({ url: '/api/Mes/GetSHThermalData' })
}
