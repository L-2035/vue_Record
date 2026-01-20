<script setup lang="tsx">
import { PropType, reactive } from 'vue'
import type { TableData } from '@/api/problem/types'
import { Descriptions, DescriptionsSchema } from '@/components/Descriptions'
import { useI18n } from '@/hooks/web/useI18n'
import { ElTag, ElImage } from 'element-plus'
import { formatToDateTime } from '@/utils/dateUtil'

const { t } = useI18n()

const formatTime = (val: any) => (val ? formatToDateTime(val) : '')

defineProps({
  currentRow: {
    type: Object as PropType<Nullable<TableData>>,
    default: () => null
  }
})

const schema = reactive<DescriptionsSchema[]>([
  {
    field: 'weChatUserName',
    label: t('problem.userName')
  },
  {
    field: 'problemStatus',
    label: t('problem.feedStatus'),
    slots: {
      default: (data: any) => {
        return (
          <ElTag
            type={
              data.problemStatus === 1 ? 'warning' : data.problemStatus === 2 ? 'success' : 'danger'
            }
          >
            {data.problemStatus === 1
              ? t('phone.unreply')
              : data.problemStatus === 2
                ? t('phone.reply')
                : t('phone.unknown')}
          </ElTag>
        )
      }
    }
  },
  {
    field: 'createTime',
    label: t('phone.askTime'),
    slots: {
      default: (data: any) => {
        return <span>{formatTime(data.createTime)}</span>
      }
    }
  },
  {
    field: 'replyTime',
    label: t('phone.replyTime'),
    slots: {
      default: (data: any) => {
        return <span>{formatTime(data.replyTime)}</span>
      }
    }
  },
  {
    field: 'replyUserName',
    label: t('phone.replyName'),
    slots: {
      default: (data: any) => {
        return <span>{data.replyUserName}</span>
      }
    }
  },
  {
    field: 'problemContent',
    label: t('phone.problemContent'),
    span: 24,
    slots: {
      default: (data: any) => {
        return <div innerHTML={data.problemContent}></div>
      }
    }
  },
  {
    field: 'imageUrls',
    label: t('phone.imageUrls'),
    span: 24,
    slots: {
      default: (data: any) => {
        const urls = Array.isArray(data?.imageUrls)
          ? (data.imageUrls as string[])
          : data?.imageUrls
            ? [data.imageUrls as string]
            : []

        if (!urls.length) return <span>-</span>

        return (
          <div class="img-list">
            {urls.map((url: string) => (
              <div class="img-item" key={url}>
                <ElImage
                  src={url}
                  previewSrcList={urls}
                  fit="cover"
                  lazy
                  hideOnClickModal={false}
                />
              </div>
            ))}
          </div>
        )
      }
    }
  },
  {
    field: 'replyContent',
    label: t('phone.replyContent'),
    span: 24,
    slots: {
      default: (data: any) => {
        return <div innerHTML={data.replyContent}></div>
      }
    }
  },
  {
    field: 'replyImageUrls',
    label: t('phone.imageUrls'),
    span: 24,
    slots: {
      default: (data: any) => {
        const urls = Array.isArray(data?.replyImageUrls)
          ? (data.replyImageUrls as string[])
          : data?.replyImageUrls
            ? [data.replyImageUrls as string]
            : []

        if (!urls.length) return <span>-</span>

        return (
          <div class="img-list">
            {urls.map((url: string) => (
              <div class="img-item" key={url}>
                <ElImage
                  src={url}
                  previewSrcList={urls}
                  fit="cover"
                  lazy
                  hideOnClickModal={false}
                />
              </div>
            ))}
          </div>
        )
      }
    }
  }
])
</script>

<template>
  <Descriptions :schema="schema" :data="currentRow || {}" />
</template>

<style scoped lang="less">
.img-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.img-item {
  width: 100px;
  height: 100px;
  border-radius: 6px;
  overflow: hidden;
  box-shadow: var(--el-box-shadow-light);
}
.img-item :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
