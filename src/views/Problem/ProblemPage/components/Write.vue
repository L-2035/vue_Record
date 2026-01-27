<script setup lang="ts">
import { Form, FormSchema } from '@/components/Form'
import { useForm } from '@/hooks/web/useForm'
import { PropType, reactive, watch, ref } from 'vue'
import { TableData } from '@/api/problem/types'
import { useI18n } from '@/hooks/web/useI18n'
import { useValidator } from '@/hooks/web/useValidator'
// import { IDomEditor } from '@wangeditor/editor'
import type { UploadFile } from 'element-plus'
import { saveImageEditApi, saveImageApi } from '@/api/problem' // 新增：图片上传接口
import { ro } from 'element-plus/es/locale'
import { formatToDateTime } from '@/utils/dateUtil'
import { placeholderSign } from 'element-plus/es/components/table-v2/src/private'

const { required } = useValidator()

const props = defineProps({
  currentRow: {
    type: Object as PropType<Nullable<TableData>>,
    default: () => null
  }
})

const { t } = useI18n()

const { formRegister, formMethods } = useForm()
const { setValues, getFormData, getElFormExpose, setSchema } = formMethods

// 构造稳定的 Upload fileList
const buildUploadList = (urls: string[] = []) =>
  urls.map((url: string, index: number) => ({
    uid: `${index}`,
    name: `image-${index + 1}`,
    status: 'done',
    url
  }))

const schema = reactive<FormSchema[]>([
  {
    field: 'weChatUserName',
    label: t('problem.userName'),
    component: 'Input',
    componentProps: { disabled: true },
    colProps: { span: 6 },
    formItemProps: {}
  },
  {
    field: 'createTime',
    label: t('phone.askTime'),
    component: 'DatePicker',
    componentProps: { disabled: true },
    colProps: { span: 6 }
  },
  {
    field: 'historicalContents',
    component: 'Input',
    colProps: { span: 24 },
    componentProps: {
      type: 'textarea',
      rows: 5,
      placeholder: '暂无历史记录',
      disabled: true
    },
    formItemProps: {},
    label: t('phone.historyRecords')
  },
  {
    field: 'problemContent',
    component: 'Input',
    colProps: { span: 24 },
    componentProps: {
      type: 'textarea',
      rows: 5,
      placeholder: '请输入问题内容',
      disabled: true
    },
    formItemProps: {},
    label: t('phone.problemContent')
  },
  {
    field: 'imageUrls',
    label: t('phone.imageUrls'),
    component: 'Upload',
    colProps: { span: 24 },
    componentProps: {
      multiple: true,
      disabled: true,
      accept: 'image/*',
      listType: 'picture-card',
      fileList: [], // 初始化为空，改为由 watch 统一注入，防止闪烁
      onPreview: (file: any) => {
        window.open(file.url || file.response?.url)
      }
    },
    formItemProps: { label: t('phone.imageUrls') }
  },
  {
    field: 'replyContent', // 改为与 rules / watch 一致的字段名
    // component: 'Editor',
    component: 'Input',
    colProps: { span: 24 },
    componentProps: {
      type: 'textarea',
      rows: 10,
      placeholder: '请输入回复内容'
      // uploadImage: {
      //   async customUpload(file: File, insertFn: (url: string, alt: string, href: string) => void) {
      //     try {
      //       const res = await saveImageEditApi(file)
      //       if (res?.code === 200 && res.data) {
      //         // console.log('图片上传成功:', res.data)
      //         insertFn(res.data.url, res.data.alt, res.data.herf)
      //       } else {
      //         console.error('图片上传失败:', res || '未知错误')
      //       }
      //     } catch (e) {
      //       console.error('图片上传错误:', e)
      //     }
      //   }
      // }
    },
    label: t('phone.replyContent')
  },
  {
    field: 'replyImageUrls',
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
            console.log('上传成功，图片地址：', url)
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

// 独立存储上传成功后的服务器图片地址集合（避免临时地址）
const uploadedImageUrls = ref<string[]>([])

// 过滤临时地址，仅保留真实服务器 URL
const toRealUrl = (u: unknown): string => {
  const s = String(u || '')
  if (!s) return ''
  if (s.startsWith('blob:')) return ''
  if (s.startsWith('data:')) return ''
  return s
}

const rules = reactive({
  title: [required()],
  author: [required()],
  importance: [required()],
  pageviews: [required()],
  display_time: [required()],
  replyContent: [required()] // 与 Editor 的 field 一致
})

const submit = async () => {
  const elForm = await getElFormExpose()
  const valid = await elForm?.validate().catch((err) => {
    console.log(err)
  })
  if (valid) {
    const formData = await getFormData()
    return formData
  }
}

watch(
  () => props.currentRow,
  (currentRow) => {
    if (!currentRow) return
    // 设置表单模型的值（让 Editor 通过 v-model 接收到初始内容）
    setValues({
      ...currentRow,
      // createTime: formatToDateTime((currentRow as any).createTime, 'YYYY-MM-DD HH:mm'),
      replyContent: (currentRow as any).replyContent || (currentRow as any).replycontent || ''
    })
    // 初始化回复图片地址集合（如果后端已存在）
    const initialReplyImages = (currentRow as any)?.replyImageUrls || []
    setValues({ replyImageUrls: initialReplyImages })
    // 同步到上传地址源，确保后续提交不会丢失已有图片
    uploadedImageUrls.value = Array.isArray(initialReplyImages) ? [...initialReplyImages] : []
    // 同步 Upload 的 fileList，避免首次渲染数据未到导致空白
    setSchema([
      {
        field: 'imageUrls',
        path: 'componentProps.fileList',
        value: buildUploadList(currentRow.imageUrls || [])
      },
      {
        field: 'replyImageUrls',
        path: 'componentProps.fileList',
        value: buildUploadList(initialReplyImages || [])
      }
    ])
  },
  { deep: true, immediate: true }
)

defineExpose({ submit })
</script>

<template>
  <Form :rules="rules" @register="formRegister" :schema="schema" />
</template>
