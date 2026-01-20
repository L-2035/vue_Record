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
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import PhoneForm from './components/PhoneForm.vue'
import PhoneList from './components/PhoneList.vue'

const route = useRoute()
const openId = route.query.openId
const userName = route.query.userName

// 确保 openId 和 userName 为 string 类型，处理 null 情况
const weChatOpenId = ref(typeof openId === 'string' ? openId : '')
const weChatUserName = ref(typeof userName === 'string' ? userName : '')
const uploadedImages = ref([]) // 存储上传的图片

const handleSubmit = (formData) => {
  // console.log('Form submitted:', formData)
  // 提交表单数据，包括图片和用户信息
  // alert('问题已提交！')
}
</script>
