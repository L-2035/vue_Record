<template>
  <div style="padding-top: 1%">
    <PhoneForm
      :weChatOpenId="weChatOpenId"
      :weChatUserName="weChatUserName"
      @submit="handleSubmit"
    />
    <!-- <PhoneList :images="uploadedImages" /> -->
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import PhoneForm from './components/PhoneForm.vue'
import { getWeChatUserInfoApi } from '@/api/wechat'

const route = useRoute()
// 通过后端接口根据微信 OAuth code 获取用户信息，更适合服务号菜单跳转
const weChatOpenId = ref('')
const weChatUserName = ref('')

const handleSubmit = () => {
  // console.log('Form submitted:', formData)
  // 提交表单数据，包括图片和用户信息
  // alert('问题已提交！')
}

// // 基础配置：你的服务号 AppID（用于 OAuth 授权）
// const APP_ID = 'wxeebba24597b1b64b'

// const isWeChatBrowser = () => /MicroMessenger/i.test(window.navigator.userAgent)

// const buildOAuthUrl = (
//   appId: string,
//   redirectUri: string,
//   scope: 'snsapi_base' | 'snsapi_userinfo' = 'snsapi_base',
//   state = 'STATE'
// ) => {
//   const encoded = encodeURIComponent(redirectUri)
//   return `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${appId}&redirect_uri=${encoded}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`
// }

// 解析 search 参数（兼容 hash 路由 code）
function getQueryFromSearch(key: string): string | undefined {
  const search = window.location.search
  if (!search) return undefined
  const params = new URLSearchParams(search)
  const val = params.get(key)
  return val || undefined
}

onMounted(async () => {
  // 优先从 window.location.search 获取 code
  console.log('Current URL search:', window.location.search)
  let code = getQueryFromSearch('code')
  if (!code) {
    // 兜底：再从 vue-router query 获取
    code = typeof route.query.code === 'string' ? route.query.code : undefined
  }
  console.log('OAuth code:', code)
  if (code) {
    try {
      const res = await getWeChatUserInfoApi(code)
      const data = (res as any)?.data || {}
      weChatOpenId.value = data.openId || ''
      weChatUserName.value = data.userName || ''
      // 清理 URL 上的 code，避免泄露
      if (window.history.replaceState) {
        const url = window.location.origin + window.location.pathname + window.location.hash
        window.history.replaceState(null, '', url)
      }
    } catch (e) {
      console.error('获取微信用户信息失败：', e)
      const appDiv = document.querySelector('div')
      if (appDiv) {
        appDiv.style.display = 'none'
      }
    }
  } else {
    weChatOpenId.value = ''
    weChatUserName.value = ''
    // 可选：弹窗或页面提示
    alert('请通过微信服务号菜单进入本页面。')
    // 隐藏页面控件
    const appDiv = document.querySelector('div')
    if (appDiv) {
      appDiv.style.display = 'none'
    }
  }
})
</script>
