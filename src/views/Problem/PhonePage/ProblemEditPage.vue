<template>
  <div class="edit-page">
    <!-- 历史记录（仅当有值时显示） -->
    <section v-if="historyText" class="history-card">
      <div class="history-title">历史记录</div>
      <div class="history-content">{{ historyText }}</div>
    </section>

    <Form :rules="rules" @register="formRegister" :schema="schema" />

    <div class="bottom-bar">
      <BaseButton v-if="isEnabled" type="primary" @click="submit"> 保存提交 </BaseButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted, PropType } from 'vue'
import { TableData } from '@/api/problem/types'
import { useRoute, useRouter } from 'vue-router'
import { Form, FormSchema } from '@/components/Form'
import { useForm } from '@/hooks/web/useForm'
import { useI18n } from '@/hooks/web/useI18n'
import { useValidator } from '@/hooks/web/useValidator'
import type { UploadFile } from 'element-plus'
import { saveImageApi, saveUserProblemApi, getProblemDetailApi } from '@/api/problem'

const route = useRoute()
const router = useRouter()

const { t } = useI18n()

const { required } = useValidator()
const { formRegister, formMethods } = useForm()
const { setValues, getFormData, getElFormExpose, setSchema } = formMethods

const isEnabled = ref(true)
const uploadedImageUrls = ref<string[]>([])
const historyText = ref('')

// 从路由获取必要参数
const idParam = ref<string>(typeof route.query.id === 'string' ? route.query.id : '')
const openIdParam = ref<string>(typeof route.query.openId === 'string' ? route.query.openId : '')
const userNameParam = ref<string>(
  typeof route.query.userName === 'string' ? route.query.userName : ''
)

const buildUploadList = (urls: string[] = []) =>
  urls.map((url: string, index: number) => ({
    uid: `${Date.now()}-${index}`,
    name: `image-${index + 1}`,
    status: 'success',
    url
  }))

const props = defineProps({
  currentRow: {
    type: Object as PropType<Nullable<TableData>>,
    default: () => null
  }
})

// 过滤临时地址，仅保留真实服务器 URL
const toRealUrl = (u: unknown): string => {
  const s = String(u || '')
  if (!s) return ''
  if (s.startsWith('blob:')) return ''
  if (s.startsWith('data:')) return ''
  return s
}

// 表单结构
const schema = reactive<FormSchema[]>([
  {
    field: 'weChatOpenId',
    label: '微信ID',
    component: 'Input',
    hidden: true,
    formItemProps: { rules: [required()] },
    componentProps: { disabled: true }
  },
  {
    field: 'weChatUserName',
    label: '昵称',
    component: 'Input',
    hidden: true,
    formItemProps: { rules: [required()] },
    componentProps: { disabled: true }
  },
  {
    field: 'problemContent',
    label: '问题内容',
    component: 'Input',
    colProps: { span: 24 },
    componentProps: {
      type: 'textarea',
      rows: 5,
      placeholder: '请输入问题内容'
    },
    formItemProps: { rules: [required()] }
  },
  {
    field: 'imageUrls',
    label: '上传图片',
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
        setValues({ imageUrls: uploadedImageUrls.value.slice() })
      },
      // 选择/上传状态变更：把服务器返回的地址映射到缩略图，并同步到表单
      onChange: (
        _file: UploadFile & { response?: any },
        _fileList: (UploadFile & { response?: any })[]
      ) => {
        // 避免在 ready/uploading 阶段把值重置为空
        const status = (_file as any)?.status
        if (status !== 'success') return
        setValues({ imageUrls: uploadedImageUrls.value.slice() })
      },
      onRemove: (file, _fileList) => {
        const removedUrl = toRealUrl((file as any)?.raw?.url || file?.url)
        if (removedUrl) {
          uploadedImageUrls.value = uploadedImageUrls.value.filter((u) => u !== removedUrl)
        }
        setValues({ imageUrls: uploadedImageUrls.value.slice() })
      }
    }
  }
])

const rules = {
  weChatOpenId: [required()],
  weChatUserName: [required()],
  problemContent: [required()]
}

const fetchDetail = async () => {
  if (!idParam.value) return
  const res = await getProblemDetailApi(idParam.value)
  const data = (res as any)?.data || {}
  // 历史记录显示（只读、多行）
  historyText.value = data.historicalContents || ''

  const content = data.problemContent || data.content || ''
  const imgs: string[] = Array.isArray(data.imageUrls) ? data.imageUrls : []

  // 初始化上传集合与表单文件列表
  uploadedImageUrls.value = imgs.slice()
  setValues({
    weChatOpenId: openIdParam.value || data.weChatOpenId || '',
    weChatUserName: userNameParam.value || data.weChatUserName || '',
    problemContent: content,
    imageUrls: imgs
  })

  // 设置上传组件默认文件列表以显示历史图片
  const initialFileList = buildUploadList(imgs)
  setSchema([
    {
      field: 'imageUrls',
      path: 'componentProps.fileList',
      value: initialFileList
    }
  ])
}

// 初始化隐藏字段
setValues({
  weChatOpenId: openIdParam.value,
  weChatUserName: userNameParam.value
})

// 进入页面在 fetchDetail 中一次性设置上传组件的 fileList

onMounted(fetchDetail)

const submit = async () => {
  const elForm = await getElFormExpose()
  const valid = await elForm?.validate().catch((err) => console.log(err))
  if (valid) {
    const data = await getFormData()
    // 使用上传集合作为最终图片地址
    const imageUrls = [...uploadedImageUrls.value]
    const payload = { id: idParam.value, ...data, imageUrls }
    // TODO: 若编辑与新增使用不同接口，可替换为专用编辑接口
    const response = await saveUserProblemApi(payload).catch(() => {})
    if (response) {
      alert('保存成功')
      router.back()
    }
  }
}
</script>

<style scoped>
.edit-page {
  padding: 12px;
  padding-bottom: 80px; /* 预留底部按钮空间 */
  height: 100vh;
  overflow-y: auto;
}
.history-card {
  background: #fff;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  margin-bottom: 12px;
}
.history-title {
  color: #333;
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 16px;
}
.history-content {
  white-space: pre-wrap;
  color: #333;
  font-size: 14px;
  line-height: 1.6;
}
.bottom-bar {
  /* position: fixed; */
  /* left: 0;
  right: 0; */
  /* bottom: 0;
  padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
  background: transparent; */

  margin-top: 16px;
  text-align: center;
  position: fixed;
  bottom: 16px;
  width: 100%;
}
</style>
