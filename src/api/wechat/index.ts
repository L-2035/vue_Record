import request from '@/axios'

export interface WeChatUserInfo {
  openId: string
  userName: string
}

// 通过微信 OAuth 回调中的 code 从后端获取用户信息
// 注意：请根据后端实际路由调整 url 路径
export const getWeChatUserInfoApi = (code: string): Promise<IResponse<WeChatUserInfo>> => {
  return request.get({ url: '/api/Auth/GetWeChatUserByCode', params: { code } })
}
