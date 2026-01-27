import request from '@/axios'
import type { TableData } from './types'

export const getTableListApi = (params: any) => {
  return request.get({ url: '/api/Feedback/getProblemInfo', params })
}

export const getCardTableListApi = (params: any) => {
  return request.get({ url: '/mock/card/list', params })
}

export const getTreeTableListApi = (params: any) => {
  return request.get({ url: '/mock/example/treeList', params })
}

export const saveTableApi = (data: Partial<TableData>): Promise<IResponse> => {
  return request.post({ url: '/api/Feedback/saveProblemInfo', data })
}

export const saveReplyProblemApi = (data: Partial<TableData>): Promise<IResponse> => {
  console.log('saveReplyProblemApi data:', data)
  return request.post({ url: '/api/Feedback/saveReplyProblemInfo', data })
}

//保存用户提交的问题信息
export const saveUserProblemApi = (data: any): Promise<IResponse> => {
  return request.post({ url: '/api/Feedback/saveProblemInfo', data })
}

export const getTableDetApi = (id: string): Promise<IResponse<TableData>> => {
  return request.get({ url: '/api/Feedback/GetProblemInfoDetail', params: { id } })
}

//带回复答案的接口
export const getTableDetailApi = (id: string): Promise<IResponse<TableData>> => {
  return request.get({ url: '/api/Feedback/GetProblemDetail', params: { id } })
}

export const delTableListApi = (ids: string[] | number[]): Promise<IResponse> => {
  return request.post({ url: '/mock/example/delete', data: { ids } })
}

// 上传单张图片：后端签名 SaveProblemImage([FromForm] IFormFile file)
// 需使用 multipart/form-data，字段名为 file
export const saveImageApi = (file: File): Promise<IResponse<string>> => {
  return request.post({
    url: '/api/Feedback/SaveProblemImage',
    data: { file },
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

//富文本编辑器图片上传接口
export const saveImageEditApi = (file: File): Promise<IResponse<any>> => {
  return request.post({
    url: '/api/Auth/SaveProblemImage',
    data: { file },
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

// 根据用户微信OpenId获取该用户的问题记录列表（移动端）
export const getUserProblemListApi = (weChatOpenId: string): Promise<IResponse<any[]>> => {
  return request.get({ url: '/api/Feedback/GetProblemInfoByUser', params: { weChatOpenId } })
}

// 预留：根据问题id获取详情（接口未定，先预留，返回结构暂不约束）
export const getProblemDetailApi = (id: string): Promise<IResponse<any>> => {
  // TODO: 待后端接口就绪后更新路径及字段映射
  return request.get({ url: '/api/Feedback/GetProblemDetail', params: { id } })
}

export const deleteProblemInfoApi = (id: string): Promise<IResponse<any>> => {
  // TODO: 待后端接口就绪后更新路径及字段映射
  return request.get({ url: '/api/Feedback/DeleteProblemInfo', params: { id } })
}
