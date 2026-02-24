<template>
  <div class="reply-page">
    <div class="header">
      <div class="title">问题回复</div>
    </div>

    <!-- 历史记录 -->
    <section v-if="historyText" class="history-card">
      <div class="history-title">历史记录</div>
      <div class="history-content" v-html="historyText"></div>
    </section>

    <div class="scroll-content">
      <!-- 问题信息 -->
      <section class="card">
        <div class="card-title">问题信息</div>
        <div class="field">
          <div class="label">提问时间</div>
          <div class="value">{{ formatTime(problemDetail.askTime) }}</div>
        </div>
        <div class="field">
          <div class="label">内容</div>
          <div class="value content">{{ problemDetail.content || '（无内容）' }}</div>
        </div>
      </section>

      <!-- 问题附件 -->
      <section class="file-card" v-if="problemDetail.images && problemDetail.images.length">
        <div class="card-title">问题附件</div>
        <div class="images">
          <img
            v-for="(image, index) in problemDetail.images"
            :key="index"
            :src="image"
            class="thumb"
            alt="问题附件"
          />
        </div>
      </section>

      <!-- 回复表单 -->
      <!-- <section class="card"> </section> -->
      <div class="card-title">填写回复</div>
      <Form :rules="rules" @register="formRegister" :schema="schema" />
    </div>

    <!-- 底部操作栏 -->
    <div class="bottom-bar">
      <BaseButton type="primary" v-if="isEnabled" :loading="loading" @click="save">
        {{ t('exampleDemo.save') }}
      </BaseButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/hooks/web/useI18n'
import { getTableDetailApi, saveReplyProblemApi, saveImageApi } from '@/api/problem'
import { Form, FormSchema } from '@/components/Form'
import { useForm } from '@/hooks/web/useForm'
import { useValidator } from '@/hooks/web/useValidator'
import { formatToDateTime } from '@/utils/dateUtil'
import type { UploadFile } from 'element-plus'
import { is } from '@/utils/is'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const { query } = route
const loading = ref(false)
const historyText = ref('')
const uploadedImageUrls = ref<string[]>([])

const problemDetail = ref({
  content: '',
  askTime: '',
  images: [] as string[]
})

const { required } = useValidator()
const { formRegister, formMethods } = useForm()
const { getFormData, getElFormExpose, setValues } = formMethods

const formatTime = (val: any) => (val ? formatToDateTime(val) : '')

const isEnabled = ref(true) // 可根据需要添加条件控制按钮显示

// 过滤临时地址
const toRealUrl = (u: unknown): string => {
  const s = String(u || '')
  if (!s) return ''
  if (s.startsWith('blob:') || s.startsWith('data:')) return ''
  return s
}

// 表单结构
const schema = reactive<FormSchema[]>([
  {
    field: 'replyContent',
    label: '回复内容',
    component: 'Input',
    colProps: { span: 24 },
    componentProps: {
      type: 'textarea',
      rows: 5,
      placeholder: '请输入回复内容'
    },
    formItemProps: { rules: [required()] }
  },
  {
    field: 'replyImageUrls',
    label: '上传回复图片',
    component: 'Upload',
    colProps: {
      span: 24
    },
    formItemProps: {
      // 如需强制必须上传图片，可取消注释下行
      // rules: [required()]
    },
    componentProps: {
      multiple: true,
      listType: 'picture-card',
      accept: 'image/*',
      name: 'file',
      // 使用自定义上传以复用 axios 封装与鉴权等
      httpRequest: async (option: any) => {
        try {
          const res = await saveImageApi(option.file as File)
          // 将后端返回的图片地址写入 file 对象，便于缩略图预览
          const url = toRealUrl((res as any)?.data)
          if (url) {
            // 覆盖临时地址为服务器地址，保证后续读取一致
            option.file.url = url
            if (!uploadedImageUrls.value.includes(url)) {
              uploadedImageUrls.value.push(url)
            }
            // element-plus 会在 onChange 时携带 response，可在 onChange 中统一映射 url
            option.onSuccess?.(res, option.file)
          } else {
            option.onError?.(new Error('上传成功但未返回图片地址'))
          }
        } catch (e) {
          option.onError?.(e)
        }
      },
      // 上传成功：将服务器返回的地址写入独立集合，避免使用临时地址
      onSuccess: (response: any, file: UploadFile, _fileList: UploadFile[]) => {
        const real = toRealUrl((response as any)?.data) || toRealUrl(file?.url)
        if (real && !uploadedImageUrls.value.includes(real)) {
          uploadedImageUrls.value.push(real)
        }
        // 仅以已上传的真实地址集合为准，避免 onChange 覆盖
        setValues({ replyImageUrls: uploadedImageUrls.value.slice() })
      },
      // 选择/上传状态变更：把服务器返回的地址映射到缩略图，并同步到表单
      onChange: (
        _file: UploadFile & { response?: any },
        _fileList: (UploadFile & { response?: any })[]
      ) => {
        // 避免在 ready/uploading 阶段把值重置为空
        const status = (_file as any)?.status
        if (status !== 'success') return
        setValues({ replyImageUrls: uploadedImageUrls.value.slice() })
      },
      onRemove: (file, _fileList) => {
        const removedUrl = toRealUrl((file as any)?.raw?.url || file?.url)
        if (removedUrl) {
          uploadedImageUrls.value = uploadedImageUrls.value.filter((u) => u !== removedUrl)
        }
        setValues({ replyImageUrls: uploadedImageUrls.value.slice() })
      }
    }
  }
])

const rules = {
  replyContent: [required()]
}

// 获取问题详情
const getTableDet = async () => {
  if (!query.id) return
  const res = await getTableDetailApi(query.id as string)
  if (res && res.data) {
    const data = res.data
    problemDetail.value = {
      content: data.problemContent || data.content || '',
      askTime: data.askTime || data.createTime || '',
      images: Array.isArray(data.imageUrls) ? data.imageUrls : []
    }
    historyText.value = (data.historicalContents || '').replace(/\n/g, '<br/>')
  }
}

// 保存回复
const save = async () => {
  const elForm = await getElFormExpose()
  const valid = await elForm?.validate().catch((err) => console.log(err))

  if (valid) {
    const formData = await getFormData()
    const replyUserId = (query.replyUserId as string) || ''
    const replyUserName = (query.replyUserName as string) || ''

    if (!replyUserId || !replyUserName) {
      alert('缺少回复人信息，无法保存')
      return
    }

    const payload = {
      Id: query.id,
      ...formData,
      replyImageUrls: uploadedImageUrls.value,
      replyUserId,
      replyUserName
    }
    loading.value = true
    try {
      const res = await saveReplyProblemApi(payload as any)
      if (res) {
        alert('回复成功')
        router.back()
      }
    } catch (error) {
      console.error('Failed to save reply:', error)
      alert('回复失败，请稍后重试')
    } finally {
      loading.value = false
      isEnabled.value = false
    }
  }
}

onMounted(() => {
  getTableDet()
})
</script>

<style scoped>
.reply-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f5f5;
}

.header {
  padding: 12px;
  background: #fff;
  border-bottom: 1px solid #eee;
}

.header .title {
  color: #333;
  font-size: 18px;
  font-weight: 600;
}

.history-card {
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  margin: 12px;
}

.history-title {
  color: #333;
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 16px;
}

.history-content {
  white-space: pre-wrap;
  word-break: break-all;
  color: #666;
  font-size: 14px;
  line-height: 1.6;
}

.scroll-content {
  flex: 1;
  overflow-y: auto;
  padding: 0 12px 12px;
  padding-bottom: 80px; /* 预留底部按钮空间 */
}

.card,
.file-card {
  background: #fff;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  margin-bottom: 12px;
}

.card-title {
  color: #333;
  font-weight: 600;
  margin-bottom: 10px;
  font-size: 16px;
}

.field {
  display: flex;
  align-items: flex-start;
  margin-bottom: 8px;
}

.label {
  width: 72px;
  color: #666;
  font-size: 13px;
  flex-shrink: 0;
}

.value {
  flex: 1;
  color: #333;
  font-size: 14px;
}

.content {
  white-space: pre-wrap;
}

.images {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 8px;
}

.thumb {
  width: 100%;
  height: 80px;
  object-fit: cover;
  border-radius: 6px;
}

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
  background: #ffffff;
  box-shadow: 0 -1px 4px rgba(0, 0, 0, 0.05);
  text-align: center;
}

.bottom-bar > :deep(.el-button) {
  width: 100%;
  height: 44px;
  font-size: 16px;
}
</style>
