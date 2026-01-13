<template>
  <div class="detail-page">
    <div class="header">
      <div class="title">问题详情</div>
      <div class="sub">用户：{{ weChatUserName }}（ID: {{ weChatOpenId }}）</div>
    </div>

    <div class="scroll">
      <section class="card">
        <div class="card-title">问题信息</div>
        <div class="field">
          <div class="label">状态</div>
          <div class="value">
            <span :class="['badge', detail.status === '已回复' ? 'answered' : 'pending']">
              {{ detail.status }}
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

      <section class="file-card" v-if="detail.images && detail.images.length">
        <div class="card-title">回复附件</div>
        <div class="images">
          <img
            v-for="(img, idx) in detail.images"
            :key="idx"
            :src="img"
            class="thumb"
            @click="openViewer(detail.images, idx)"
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
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { getProblemDetailApi } from '@/api/problem'
import { formatToDateTime } from '@/utils/dateUtil'

const route = useRoute()

const id = computed(() => String(route.query.id || ''))
const weChatOpenId = computed(() => String(route.query.openId || ''))
const weChatUserName = computed(() => String(route.query.userName || ''))

const loading = ref(false)
const viewerVisible = ref(false)
const viewerIndex = ref(0)
const viewerList = ref<string[]>([])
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
  status: '待回复',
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
    console.log('dataImage', data.imageUrls)
    // 字段兼容映射
    detail.value = {
      content: data.content || data.problemContent || '',
      askTime: data.askTime || data.display_time || data.createTime || data.create_time || '',
      status:
        data.status || data.problemStatus || (data.isAnswer ? '已回复' : '待回复') || '待回复',
      images: Array.isArray(data.imageUrls) ? data.imageUrls : [],
      replyUserName: data.replyUserName || data.answerUserName || '',
      replyTime: data.replyTime || data.answerTime || '',
      replyContent: data.replyContent || data.answerContent || '',
      replyImages: Array.isArray(data.replyImages) ? data.replyImages : data.answerImageUrls || []
    }
    console.log('detail.images:', detail.value.images)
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
</script>

<style scoped>
.detail-page {
  padding: 12px;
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
.scroll {
  margin-top: 10px;
  max-height: calc(100vh - 80px);
  overflow-y: auto;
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
</style>
