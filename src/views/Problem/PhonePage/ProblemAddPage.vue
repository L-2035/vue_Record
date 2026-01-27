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

// 基础配置：你的服务号 AppID（用于 OAuth 授权）
const APP_ID = 'wxeebba24597b1b64b'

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
  try {
    if (code) {
      const res = await getWeChatUserInfoApi(code)
      const data = (res as any)?.data || {}
      weChatOpenId.value = data.openId || ''
      weChatUserName.value = data.userName || ''
    } else {
      // 兜底：兼容旧的通过 URL 直接携带 openId/userName 的方式
      const openIdQ = route.query.openId
      const userNameQ = route.query.userName
      weChatOpenId.value = typeof openIdQ === 'string' ? openIdQ : ''
      weChatUserName.value = typeof userNameQ === 'string' ? userNameQ : ''
      // 若既没有 code 也没有显式参数，在微信内置浏览器中自动发起授权以获取 code
      if (!weChatOpenId.value && !weChatUserName.value && isWeChatBrowser()) {
        const redirectUri = window.location.href.split('#')[0]
        // 如需昵称等用户信息，改为 'snsapi_userinfo'；仅需 openId 使用 'snsapi_base'
        const oauthUrl = buildOAuthUrl(APP_ID, redirectUri, 'snsapi_base', 'phone_add')
        window.location.replace(oauthUrl)
        return
      }
    }
  } catch (e) {
    console.error('获取微信用户信息失败：', e)
  }
})
</script>
