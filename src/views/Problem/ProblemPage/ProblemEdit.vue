<script setup lang="ts">
import Write from './components/Write.vue'
import { ContentDetailWrap } from '@/components/ContentDetailWrap'
import { ref, unref } from 'vue'
import { useI18n } from '@/hooks/web/useI18n'
import { useRouter, useRoute } from 'vue-router'
import { saveTableApi, getTableDetailApi, saveReplyProblemApi } from '@/api/problem'
import { TableData } from '@/api/problem/types'
import { useEventBus } from '@/hooks/event/useEventBus'
import { useUserStoreWithOut } from '@/store/modules/user'

const { emit } = useEventBus()

const { push, go } = useRouter()

const { query } = useRoute()

const { t } = useI18n()

const currentRow = ref<Nullable<TableData>>(null)

const getTableDet = async () => {
  const res = await getTableDetailApi(query.id as string)
  if (res) {
    currentRow.value = res.data
  }
}

getTableDet()

const writeRef = ref<ComponentRef<typeof Write>>()
const historyText = ref('')
const loading = ref(false)

const save = async () => {
  const write = unref(writeRef)
  const formData = await write?.submit()
  if (formData) {
    const userStore = useUserStoreWithOut()
    const userInfo = (userStore.getUserInfo || ({} as any)) as any
    const replyUserId = (userInfo?.userId ?? userInfo?.id ?? userInfo?.roleId ?? '') + ''
    const replyUserName = userInfo?.username ?? userInfo?.account ?? ''
    const payload = { ...(formData as any), replyUserId, replyUserName }
    loading.value = true
    const res = await saveReplyProblemApi(payload as any)
      .catch(() => {})
      .finally(() => {
        loading.value = false
      })
    console.log('保存回复结果:', res)
    if (res) {
      emit('getList', 'editor')
      push('/problem/problem-page')
    }
  }
}
</script>

<template>
  <ContentDetailWrap :title="t('exampleDemo.edit')" @back="push('/problem/problem-page')">
    <Write ref="writeRef" :current-row="currentRow" />

    <template #header>
      <BaseButton @click="go(-1)">
        {{ t('common.back') }}
      </BaseButton>
      <BaseButton type="primary" :loading="loading" @click="save">
        {{ t('exampleDemo.save') }}
      </BaseButton>
    </template>
  </ContentDetailWrap>
</template>
@/hooks/event/useEventBus
