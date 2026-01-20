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

const route = useRoute()
const router = useRouter()
const openId = route.query.openId
const userName = route.query.userName

const weChatOpenId = ref(typeof openId === 'string' ? openId : '')
const weChatUserName = ref(typeof userName === 'string' ? userName : '')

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

onMounted(fetchList)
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
