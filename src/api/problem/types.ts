export type TableData = {
  id: string
  content: string
  importance: number
  imageUrls?: string[] // 列表中图片地址
  replyImageUrls?: string[] // 回复中的图片地址
  replyContent?: string // 富文本内容（用于回填/提交）
  problemContent?: string // 问题内容（只读显示）
  askTime?: string // 提问时间（只读显示）
  createTime?: string // 创建时间（只读显示）
  weChatOpenId: string // 用户微信OpenId
  weChatUserName?: string // 用户名（只读显示）
  replyUserId?: string // 回复用户ID
  replyUserName?: string // 回复用户名
  historicalContents?: string // 历史记录
}

export interface PhoneFormData {
  weChatUserName: string
  weChatOpenId: string
  importance: number
  content: string
  uploadedImages: string[]
}

export interface UploadedImage {
  url: string
  id: string
}
