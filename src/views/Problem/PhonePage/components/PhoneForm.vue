<template>
  <div>
    <Form :rules="rules" @register="formRegister" :schema="schema" />

    <div style="margin-top: 16px; text-align: center; position: fixed; bottom: 16px; width: 100%">
      <BaseButton v-if="isEnabled" type="primary" @click="submit"
        >{{ t('phone.save') }}
      </BaseButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { Form, FormSchema } from '@/components/Form'
import { useForm } from '@/hooks/web/useForm'
import { useValidator } from '@/hooks/web/useValidator'
import type { UploadFile } from 'element-plus'
import { useI18n } from '@/hooks/web/useI18n'
import { saveImageApi, saveUserProblemApi } from '@/api/problem'

const { t } = useI18n()

const { required } = useValidator()

const props = defineProps({
  weChatOpenId: {
    type: String,
    required: true
  },
  weChatUserName: {
    type: String,
    required: true
  }
})

const { formRegister, formMethods } = useForm()
const { setValues, getFormData, getElFormExpose } = formMethods

// 表单结构（使用内置 schema 渲染，避免不必要的导入与报错）
const schema = reactive<FormSchema[]>([
  {
    field: 'weChatOpenId',
    label: '微信ID',
    component: 'Input',
    hidden: true,
    formItemProps: {
      rules: [required()]
    },
    componentProps: {
      disabled: true
    }
  },
  {
    field: 'weChatUserName',
    label: '昵称',
    component: 'Input',
    hidden: true,
    formItemProps: {
      rules: [required()]
    },
    componentProps: {
      disabled: true
    }
  },
  // {
  //   field: 'importance',
  //   label: '问题重要性',
  //   component: 'Select',
  //   formItemProps: {
  //     rules: [required()]
  //   },
  //   componentProps: {
  //     options: [
  //       { label: '重要', value: 3 },
  //       { label: '良好', value: 2 },
  //       { label: '一般', value: 1 }
  //     ]
  //   }
  // },
  {
    field: 'problemContent',
    label: '问题内容',
    component: 'Input',
    colProps: {
      span: 24
    },
    componentProps: {
      type: 'textarea',
      rows: 5,
      placeholder: '请输入问题内容'
    },
    formItemProps: {
      rules: [required()]
    }
  },
  {
    field: 'images',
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
          const url = (res as any)?.data
          if (url) {
            // 覆盖临时地址为服务器地址，保证后续读取一致
            if (url && !String(url).startsWith('blob:')) {
              option.file.url = String(url)
              if (!uploadedImageUrls.value.includes(url)) {
                uploadedImageUrls.value.push(url)
              }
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
      onSuccess: (response: any, file: UploadFile, fileList: UploadFile[]) => {
        const url = (response as any)?.data ?? file.url
        if (url) {
          const real = String(url)
          if (!uploadedImageUrls.value.includes(real)) {
            console.log('添加已上传图片地址：', real)
          }
        }
        const mapped = fileList.map((f) => {
          const respData = (f as any)?.response?.data
          return { ...f, url: respData || f.url || '' }
        })
        setValues({ images: mapped })
      },
      // 选择/上传状态变更：把服务器返回的地址映射到缩略图，并同步到表单
      onChange: (
        _file: UploadFile & { response?: any },
        fileList: (UploadFile & { response?: any })[]
      ) => {
        const mapped = fileList
          .filter((f) => f.status === 'success' && f.url && !f.url.startsWith('blob:'))
          .map((f) => {
            const respData = (f as any)?.response?.data
            return { ...f, url: respData || f.url || '' }
          })
        setValues({ images: mapped })
      },
      onRemove: (file, fileList) => {
        console.log('当前实际地址：', file.raw.url)
        const removedUrl = file.raw.url
        if (removedUrl && !removedUrl.startsWith('blob:')) {
          uploadedImageUrls.value = uploadedImageUrls.value.filter((u) => u !== removedUrl)
        }
        setValues({ images: fileList })
      }
    }
  }
])

const rules = {
  weChatOpenId: [required()],
  weChatUserName: [required()],
  // importance: [required()],
  problemContent: [required()]
}

const isEnabled = ref(true) // 可根据需要添加条件控制按钮显示
// 独立存储上传成功后的服务器图片地址集合（避免临时地址）
const uploadedImageUrls = ref<string[]>([])

// 初始化绑定微信信息（从父级 props 传入）
setValues({
  weChatOpenId: props.weChatOpenId,
  weChatUserName: props.weChatUserName
})

// 监听 props 变化以同步到表单（页面加载后通过后端获取到用户信息时需要同步）
watch(
  () => [props.weChatOpenId, props.weChatUserName],
  ([openId, userName]) => {
    setValues({ weChatOpenId: openId, weChatUserName: userName })
  }
)

const submit = async () => {
  const elForm = await getElFormExpose()
  const valid = await elForm?.validate().catch((err) => console.log(err))
  if (valid) {
    const data = await getFormData()
    const imageUrls = [...uploadedImageUrls.value]
    const payload = { ...data, imageUrls }
    // console.log('最终提交数据：', payload)

    const response = await saveUserProblemApi(payload)
      .catch(() => {})
      .finally(() => {
        isEnabled.value = false
        // 可在此处添加提交后的清理工作
      })
    if (response) {
      // 提交成功后的处理，如提示或跳转
      // console.log('提交成功：', response)
      alert('问题已提交！')
    }

    // 提交保存处：请在此处调用你的 API 进行保存
    // 重点：图片保存建议将图片单独上传得到 URL/文件ID，再与问题记录的唯一ID进行关联
    // 如：先创建问题记录 -> 获得 problemId -> 上传图片并保存 {problemId, imageUrl[]}
    // await saveProblem(data)
    return payload
  }
}
</script>
