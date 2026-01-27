<template>
  <div class="phone-list-page">
    <div class="list-header">
      <div class="user-info">
        <span class="user-name">{{ weChatUserName }}</span>
        <span class="user-id">ID: {{ weChatOpenId }}</span>
      </div>
    </div>

    <div class="list-scroll">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else>
        <div v-if="problems.length === 0" class="empty">暂无问题记录</div>
        <div v-else class="problem-list">
          <div
            v-for="item in problems"
            :key="item.id"
            class="problem-item"
            @click="viewDetail(item)"
          >
            <div class="status">
              <span :class="['badge', item.status === 2 ? 'answered' : 'pending']">
                {{ item.status === 2 ? '已回复' : '待回复' }}
              </span>
            </div>
            <div class="content">{{ item.content || item.problemContent || '（无内容）' }}</div>
            <div class="time">
              {{ formatTime(item.display_time || item.createTime || item.create_time) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getUserProblemListApi } from '@/api/problem'
import { formatToDateTime } from '@/utils/dateUtil'
import { getWeChatUserInfoApi } from '@/api/wechat'

const route = useRoute()
const router = useRouter()
// 通过后端接口根据微信 OAuth code 获取用户信息，更适合服务号菜单跳转
const weChatOpenId = ref('')
const weChatUserName = ref('')

const loading = ref(false)
const problems = ref<any[]>([])

const fetchList = async () => {
  if (!weChatOpenId.value) return
  loading.value = true
  try {
    const res = await getUserProblemListApi(weChatOpenId.value)
    // 兼容返回结构：IResponse<{ data: any[] }> 或 IResponse<any[]>
    const list = (res as any)?.data.list ?? []
    problems.value = Array.isArray(list)
      ? list.map((x: any) => ({
          id: x.id || x.problemId || x.Id,
          status: x.status || x.problemStatus || (x.isAnswer ? '已回复' : '待回复'),
          content: x.content || x.problemContent || x.title || '',
          display_time: x.display_time || x.createTime || x.create_time || x.time
        }))
      : []
  } finally {
    loading.value = false
  }
}

const formatTime = (val: any) => {
  return val ? formatToDateTime(val) : ''
}

const viewDetail = (item: any) => {
  // 详情暂未开发，先跳转到提问题页面并附带当前问题id
  router.push({
    path: '/problem/phone-detail',
    query: { id: item.id, openId: weChatOpenId.value, userName: weChatUserName.value }
  })
}

// 基础配置：你的服务号 AppID（用于 OAuth 授权）
const APP_ID = 'wxeebba24597b1b64b'
//测试服务号
//const APP_ID = 'wx040ac9c8dee6f03d'

const isWeChatBrowser = () => /MicroMessenger/i.test(window.navigator.userAgent)

const buildOAuthUrl = (
  appId: string,
  redirectUri: string,
  scope: 'snsapi_base' | 'snsapi_userinfo' = 'snsapi_base',
  state = 'STATE'
) => {
  const encoded = encodeURIComponent(redirectUri)
  return `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${appId}&redirect_uri=${encoded}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`
}

onMounted(async () => {
  const code = typeof route.query.code === 'string' ? route.query.code : undefined
  console.log('OAuth code:', code)
  try {
    if (code) {
      const res = await getWeChatUserInfoApi(code)
      const data = (res as any)?.data || {}
      weChatOpenId.value = data.openId || ''
      weChatUserName.value = data.userName || ''
      await fetchList()
    } else {
      // 兜底：兼容旧的通过 URL 直接携带 openId/userName 的方式
      const openIdQ = route.query.openId
      const userNameQ = route.query.userName
      weChatOpenId.value = typeof openIdQ === 'string' ? openIdQ : ''
      weChatUserName.value = typeof userNameQ === 'string' ? userNameQ : ''

      console.log('WeChat OpenID:', weChatOpenId.value)
      // 若既没有 code 也没有显式参数，在微信内置浏览器中自动发起授权以获取 code
      if (!weChatOpenId.value && !weChatUserName.value && isWeChatBrowser()) {
        console.log('Initiating WeChat OAuth authorization...')
        console.log('Current URL:', window.location.href)
        // const redirectUri = window.location.href.split('#')[0]
        const redirectUri = window.location.href
        console.log('Redirect URI:', redirectUri)
        // 如需昵称等用户信息，改为 'snsapi_userinfo'；仅需 openId 使用 'snsapi_base'
        const oauthUrl = buildOAuthUrl(APP_ID, redirectUri, 'snsapi_base', 'phone_list')
        window.location.replace(oauthUrl)
        return
      }
      await fetchList()
    }
  } catch (e) {
    console.error('获取微信用户信息失败：', e)
  }
})
</script>

<style scoped>
.phone-list-page {
  padding: 12px;
}
.list-header {
  margin-bottom: 8px;
}
.user-info {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: #666;
}
.list-scroll {
  max-height: calc(100vh - 80px);
  overflow-y: auto;
}
.loading,
.empty {
  text-align: center;
  color: #888;
  padding: 16px 0;
}
.problem-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.problem-item {
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}
.status {
  margin-bottom: 6px;
}
.badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
}
.badge.pending {
  background: #fff3cd;
  color: #856404;
}
.badge.answered {
  background: #d4edda;
  color: #155724;
}
.content {
  font-size: 14px;
  color: #333;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-clamp: 2;
}
.time {
  margin-top: 6px;
  font-size: 12px;
  color: #999;
}
</style>
