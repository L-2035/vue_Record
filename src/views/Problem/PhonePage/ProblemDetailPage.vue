<template>
  <div class="detail-page">
    <div class="header">
      <div class="title">问题详情</div>
      <div class="sub">用户：{{ weChatUserName }}（ID: {{ weChatOpenId }}）</div>
    </div>
    <section v-if="historyText" class="history-card">
      <div class="history-title">历史记录</div>
      <div class="history-content">{{ historyText }}</div>
    </section>

    <div class="scroll">
      <section class="card">
        <div class="card-title">问题信息</div>
        <div class="field">
          <div class="label">状态</div>
          <div class="value">
            <span :class="['badge', detail.status === 2 ? 'answered' : 'pending']">
              {{ detail.status === 2 ? '已回复' : '待回复' }}
            </span>
          </div>
        </div>
        <div class="field">
          <div class="label">提问时间</div>
          <div class="value">{{ formatTime(detail.askTime) }}</div>
        </div>
        <div class="field">
          <div class="label">内容</div>
          <div class="value content">{{ detail.content || '（无内容）' }}</div>
        </div>
      </section>
      <section class="file-card" v-if="detail.images && detail.images.length">
        <div class="card-title">问题附件</div>
        <div class="images">
          <img
            v-for="(image, index) in detail.images"
            :key="index"
            :src="image"
            class="thumb"
            @click="openViewer(detail.images, index)"
            @error="handleImageError"
            alt="问题附件"
          />
        </div>
      </section>

      <section class="card">
        <div class="card-title">回复信息</div>
        <div class="field">
          <div class="label">回复人</div>
          <div class="value">{{ detail.replyUserName || '—' }}</div>
        </div>
        <div class="field">
          <div class="label">回复时间</div>
          <div class="value">{{ formatTime(detail.replyTime) || '—' }}</div>
        </div>
        <div class="field">
          <div class="label">回复内容</div>
          <div class="value rich" v-html="detail.replyContent || '（暂无回复）'"></div>
        </div>
      </section>

      <section class="file-card" v-if="detail.replyImages && detail.replyImages.length">
        <div class="card-title">回复附件</div>
        <div class="images">
          <img
            v-for="(img, idx) in detail.replyImages"
            :key="idx"
            :src="img"
            class="thumb"
            @click="openViewer(detail.replyImages, idx)"
            @error="handleImageError"
            alt="回复附件"
          />
        </div>
      </section>

      <div v-if="loading" class="loading">加载中...</div>
    </div>

    <!-- 自定义全屏图片查看器（居中、可缩放与拖拽） -->
    <div v-if="viewerVisible" class="viewer-overlay" @click.self="viewerVisible = false">
      <div class="viewer-toolbar">
        <button class="viewer-btn" @click.stop="prevImage">上一张</button>
        <button class="viewer-btn" @click.stop="resetViewer">重置</button>
        <button class="viewer-btn" @click.stop="nextImage">下一张</button>
        <button class="viewer-btn" @click.stop="viewerVisible = false">关闭</button>
      </div>
      <div
        class="viewer-stage"
        @touchstart="onTouchStart"
        @touchmove.prevent="onTouchMove"
        @touchend="onTouchEnd"
      >
        <img
          :src="viewerList[viewerIndex]"
          class="viewer-img"
          :style="{ transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})` }"
          alt="图片预览"
        />
      </div>
    </div>

    <!-- 底部操作栏（根据状态显示） -->
    <div v-if="detail.status === 1 || detail.status === 2" class="action-bar">
      <div class="action-wrap">
        <button v-if="detail.status === 1" class="action-btn primary" @click="onModify">
          修改问题
        </button>
        <button v-if="detail.status === 1" class="action-btn danger" @click="onDelete">
          删除问题
        </button>
        <button v-if="detail.status === 2" class="action-btn primary" @click="onSupplement">
          补充问题
        </button>
      </div>
    </div>

    <!-- 删除确认对话框（简易移动端弹窗） -->
    <div v-if="showDeleteConfirm" class="confirm-overlay">
      <div class="confirm-dialog">
        <div class="confirm-title">确认删除</div>
        <div class="confirm-body">确定要删除该问题吗？此操作不可恢复。</div>
        <div class="confirm-actions">
          <button class="confirm-btn" @click="cancelDelete">取消</button>
          <button class="confirm-btn danger" @click="confirmDelete">确认删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getProblemDetailApi, deleteProblemInfoApi } from '@/api/problem'
import { formatToDateTime } from '@/utils/dateUtil'

const route = useRoute()
const router = useRouter()

const id = computed(() => String(route.query.id || ''))
const weChatOpenId = computed(() => String(route.query.openId || ''))
const weChatUserName = computed(() => String(route.query.userName || ''))

const loading = ref(false)
const viewerVisible = ref(false)
const viewerIndex = ref(0)
const viewerList = ref<string[]>([])
const showDeleteConfirm = ref(false)
const historyText = ref('')

// 查看器交互状态
const scale = ref(1)
const offsetX = ref(0)
const offsetY = ref(0)
let startX = 0
let startY = 0
let isPanning = false
let initialDistance = 0
let initialScale = 1

// 详情数据结构
const detail = ref({
  content: '',
  askTime: '',
  status: 1,
  images: [] as string[],
  replyUserName: '',
  replyTime: '',
  replyContent: '',
  replyImages: [] as string[]
})

const formatTime = (val: any) => (val ? formatToDateTime(val) : '')

const fetchDetail = async () => {
  if (!id.value) return
  loading.value = true
  try {
    // 占位：等待后端真实接口
    const res = await getProblemDetailApi(id.value)
    const data = (res as any)?.data || {}

    //历史记录显示（只读、多行）
    console.log('data', data)
    historyText.value = data.historicalContents || ''
    console.log('历史记录', historyText.value)

    // console.log('dataImage', data.imageUrls)
    // 字段兼容映射，统一状态为数值：1=待回复，2=已回复
    const statusVal = (() => {
      if (data.problemStatus != null) return Number(data.problemStatus)
      if (data.status != null) return Number(data.status)
      if (typeof data.isAnswer !== 'undefined') return data.isAnswer ? 2 : 1
      return 1
    })()
    detail.value = {
      content: data.content || data.problemContent || '',
      askTime: data.askTime || data.display_time || data.createTime || data.create_time || '',
      status: statusVal,
      images: Array.isArray(data.imageUrls) ? data.imageUrls : [],
      replyUserName: data.replyUserName || data.answerUserName || '',
      replyTime: data.replyTime || data.answerTime || '',
      replyContent: data.replyContent || data.answerContent || '',
      replyImages: Array.isArray(data.replyImageUrls) ? data.replyImageUrls : []
    }
    // console.log('detail.images:', detail.value.images)
  } finally {
    loading.value = false
  }
}

const openViewer = (urls: string[], index: number) => {
  viewerList.value = urls || []
  viewerIndex.value = index || 0
  viewerVisible.value = true
  // 进入查看器重置状态
  scale.value = 1
  offsetX.value = 0
  offsetY.value = 0
}

const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.src = '/path/to/placeholder.png' // 替换为占位图路径
}

// 查看器：上一/下一/重置
const prevImage = () => {
  if (!viewerList.value.length) return
  viewerIndex.value = (viewerIndex.value - 1 + viewerList.value.length) % viewerList.value.length
  resetViewer()
}
const nextImage = () => {
  if (!viewerList.value.length) return
  viewerIndex.value = (viewerIndex.value + 1) % viewerList.value.length
  resetViewer()
}
const resetViewer = () => {
  scale.value = 1
  offsetX.value = 0
  offsetY.value = 0
}

// 触摸缩放与拖拽
const getDistance = (touches: TouchList) => {
  const [t1, t2] = [touches[0], touches[1]]
  const dx = t2.clientX - t1.clientX
  const dy = t2.clientY - t1.clientY
  return Math.sqrt(dx * dx + dy * dy)
}

const onTouchStart = (e: TouchEvent) => {
  if (e.touches.length === 2) {
    initialDistance = getDistance(e.touches)
    initialScale = scale.value
  } else if (e.touches.length === 1) {
    isPanning = true
    startX = e.touches[0].clientX - offsetX.value
    startY = e.touches[0].clientY - offsetY.value
  }
}

const onTouchMove = (e: TouchEvent) => {
  if (e.touches.length === 2) {
    const current = getDistance(e.touches)
    const ratio = current / (initialDistance || 1)
    let next = initialScale * ratio
    next = Math.max(1, Math.min(4, next))
    scale.value = next
  } else if (e.touches.length === 1 && isPanning && scale.value > 1) {
    offsetX.value = e.touches[0].clientX - startX
    offsetY.value = e.touches[0].clientY - startY
  }
}

const onTouchEnd = () => {
  isPanning = false
}

onMounted(fetchDetail)

// 操作按钮事件（预留接口位置）
const onModify = () => {
  // TODO: 调用“修改问题”接口或前置校验（如需），待接入
  router.push({
    path: '/problem/phone-edit', // TODO: 待确认最终路由
    query: {
      id: id.value,
      openId: weChatOpenId.value,
      userName: weChatUserName.value
    }
  })
}

const onSupplement = () => {
  // TODO: 调用“补充问题”接口或前置校验（如需），待接入
  router.push({
    path: '/problem/phone-edit', // TODO: 可能与修改为同一页面
    query: {
      id: id.value,
      openId: weChatOpenId.value,
      userName: weChatUserName.value
    }
  })
}

const onDelete = () => {
  showDeleteConfirm.value = true
}

const cancelDelete = () => {
  showDeleteConfirm.value = false
}

const confirmDelete = async () => {
  try {
    await deleteProblemInfoApi(id.value)
    showDeleteConfirm.value = false
    alert('删除成功')
    router.back()
  } catch (e) {
    showDeleteConfirm.value = false
    alert('删除失败')
  }
}
</script>

<style scoped>
.detail-page {
  padding: 12px;
  height: 100vh;
  overflow-y: auto;
}
.header .title {
  font-size: 18px;
  font-weight: 600;
}
.header .sub {
  margin-top: 2px;
  color: #666;
  font-size: 12px;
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
.scroll {
  margin-top: 10px;
  /* 让父容器滚动，移除自身高度限制 */
}
.card {
  background: #fff;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}
.file-card {
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}
.card + .card {
  margin-top: 12px;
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
.rich :deep(p) {
  margin: 0 0 8px 0;
}
.images {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.thumb {
  width: 100%;
  height: 96px;
  object-fit: cover;
  border-radius: 6px;
  cursor: pointer;
}

/* 自定义图片查看器样式 */
.viewer-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.9);
  z-index: 9999;
  display: flex;
  flex-direction: column;
}
.viewer-toolbar {
  display: flex;
  gap: 8px;
  padding: 10px;
  justify-content: center;
}
.viewer-btn {
  padding: 6px 10px;
  border-radius: 6px;
  border: none;
  background: #ffffff22;
  color: #fff;
}
.viewer-stage {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  touch-action: none;
}
.viewer-img {
  max-width: 100%;
  max-height: 100%;
  will-change: transform;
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
.loading {
  text-align: center;
  color: #888;
  padding: 12px 0;
}

/* 底部操作栏（移动端适配，安全区） */
.action-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  /* background: #fff; */
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.06);
  padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
  z-index: 8888;
}
.action-wrap {
  display: flex;
  gap: 10px;
}
.action-btn {
  flex: 1;
  height: 42px;
  border-radius: 8px;
  border: none;
  font-size: 16px;
  color: #fff;
}
.action-btn.primary {
  background: #409eff;
}
.action-btn.danger {
  background: #f56c6c;
}

/* 删除确认弹窗样式 */
.confirm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.confirm-dialog {
  width: 86%;
  max-width: 420px;
  background: #fff;
  border-radius: 12px;
  padding: 16px;
}
.confirm-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 8px;
}
.confirm-body {
  font-size: 14px;
  color: #555;
}
.confirm-actions {
  display: flex;
  gap: 10px;
  margin-top: 16px;
}
.confirm-btn {
  flex: 1;
  height: 38px;
  border-radius: 8px;
  border: none;
  font-size: 15px;
}
.confirm-btn.danger {
  background: #f56c6c;
  color: #fff;
}
</style>
