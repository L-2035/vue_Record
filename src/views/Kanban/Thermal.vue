<script setup lang="tsx">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { getThermalListApi } from '@/api/kanban'

/** ===================== 类型定义 ===================== **/
interface EquipmentThermal {
  equipmentName: string
  description: string | null
  temperature: string
  temperatureValue: number
  humidity: string
  humidityValue: number
  thermal: string | null
  thermalValue: number
}

interface ApiResponse {
  status: number
  success: boolean
  message: string
  response: EquipmentThermal[]
}

/** ===================== 可配置参数 ===================== **/
const REFRESH_MS = 60_000
const gridCols = ref(5)
const gridRows = ref(4)

const COLOR_YELLOW = '#fadb14'
const COLOR_ORANGE = '#fa8c16'
const COLOR_RED = '#ff4d4f'
const COLOR_TEXT = '#e9eef3'
const COLOR_MUTED = '#a3a3a3'

const round1 = (n: number) => Math.round((n + Number.EPSILON) * 10) / 10

function hiCategory(hiC: number | null) {
  if (hiC == null || isNaN(hiC)) return '无数据'
  if (hiC < 32) return '正常'
  if (hiC < 40) return '谨慎'
  if (hiC <= 51) return '危险'
  return '极度危险'
}

function hiColor(hiC: number | null) {
  if (hiC == null || isNaN(hiC)) return COLOR_MUTED
  if (hiC > 51) return COLOR_RED
  if (hiC >= 40) return COLOR_ORANGE
  if (hiC >= 32) return COLOR_YELLOW
  return COLOR_TEXT
}

/** ===================== 数据状态 ===================== **/
const loading = ref(false)
const errorMsg = ref('')
const lastUpdated = ref<string | null>(null)
const rows = ref<EquipmentThermal[]>([])

const viewItems = computed(() => {
  return rows.value.map((item) => {
    const t = Number(item.temperatureValue ?? 0)
    const h = Number(item.humidityValue ?? 0)
    const hi = Number(item.thermalValue ?? 0)
    const hasData = t > 0 && h > 0 && hi > 0
    const hiC = hasData ? round1(hi) : null
    return {
      name: item.equipmentName ?? '未知设备',
      tempC: t > 0 ? round1(t) : null,
      rh: h > 0 ? round1(h) : null,
      hiC,
      category: hiCategory(hiC),
      color: hiColor(hiC)
    }
  })
})

/** ===================== 拉取接口 ===================== **/
async function fetchData() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await getThermalListApi()
    // 适配新接口格式
    if (res.code !== 200 || !Array.isArray(res.data)) {
      throw new Error('接口返回格式不符合预期')
    }
    rows.value = res.data
    lastUpdated.value = new Date().toLocaleString()
  } catch (err: any) {
    console.error(err)
    errorMsg.value = err?.message ?? '数据获取失败'
  } finally {
    loading.value = false
  }
}

let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  fetchData()
  timer = setInterval(fetchData, REFRESH_MS)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <div
    class="board-wrap"
    :style="{
      '--grid-cols': gridCols,
      '--grid-rows': gridRows
    }"
  >
    <!-- 顶部栏：左上角 Label + 图例；右侧标题与时间 -->
    <header class="board-header">
      <!-- 左：标签 + 颜色图例（✅ Label 放左上角） -->
      <div class="left-head">
        <el-tag size="default" type="info" effect="dark" class="legend-label">
          热指数颜色界限
        </el-tag>
        <div class="legend">
          <span class="legend-item">
            <i class="color-box" :style="{ background: '#fadb14' }"></i> 32–39（谨慎）
          </span>
          <span class="legend-item">
            <i class="color-box" :style="{ background: '#fa8c16' }"></i> 40–51（危险）
          </span>
          <span class="legend-item">
            <i class="color-box" :style="{ background: '#ff4d4f' }"></i> ＞51（极度危险）
          </span>
        </div>
      </div>

      <!-- 右：标题 + 更新时间 -->
      <div class="right-top">
        <div class="title">上海科勒厂区温湿度数据监控</div>
        <small v-if="lastUpdated" class="sub">
          最近更新：{{ new Date(lastUpdated).toLocaleString() }}
        </small>
      </div>
    </header>

    <!-- 错误提示 -->
    <el-alert
      v-if="errorMsg"
      :title="errorMsg"
      type="error"
      show-icon
      class="mb16"
      :closable="false"
    />

    <!-- 骨架屏 -->
    <el-skeleton v-if="loading && !rows.length" :rows="6" animated class="skeleton" />

    <!-- 卡片网格（自适应铺满剩余高度，默认 4 × 5） -->
    <div v-else class="cards-grid">
      <el-card v-for="(item, idx) in viewItems" :key="idx" class="equip-card" shadow="hover">
        <!-- ✅ 设备名称居中 -->
        <div class="equip-name" :title="item.name">{{ item.name }}</div>

        <!-- ✅ 三行左右对齐：左边“温度/湿度/热指数” 标签，右边数值；字号加大 -->
        <div class="metrics metrics--rows">
          <!-- 温度 -->
          <div class="metric-row">
            <div class="metric-label">温度</div>
            <div class="metric-value">
              <span v-if="item.tempC !== null">{{ item.tempC.toFixed(1) }}℃</span>
              <span v-else class="muted">— —</span>
            </div>
          </div>

          <!-- 湿度 -->
          <div class="metric-row">
            <div class="metric-label">湿度</div>
            <div class="metric-value">
              <span v-if="item.rh !== null">{{ item.rh.toFixed(1) }}%</span>
              <span v-else class="muted">— —</span>
            </div>
          </div>

          <!-- 热指数 -->
          <div class="metric-row">
            <div class="metric-label">热指数</div>
            <div class="metric-value">
              <span v-if="item.hiC !== null" class="hi-number" :style="{ color: item.color }">
                {{ item.hiC.toFixed(1) }}
              </span>
              <span v-else class="muted">— —</span>
            </div>
          </div>

          <!-- ✅ 最后一行：只显示“谨慎/危险/极度危险”，居中 & 略大；“正常/无数据”隐藏 -->
          <div v-if="item.category !== '正常' && item.category !== '无数据'" class="category-row">
            <div
              class="category-text"
              :class="{
                caution: item.category === '谨慎',
                danger: item.category === '危险',
                extreme: item.category === '极度危险'
              }"
            >
              {{ item.category }}
            </div>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<style scoped>
/* ===== 背景：预留大屏背景图位（你的 bgimg3.png）+ 深色渐变叠加 ===== */
.board-wrap {
  /* 关键：让内容区自动填满剩余高度 */
  display: flex;
  min-height: 100vh;
  padding: 16px 20px 24px;
  overflow: hidden;
  color: #e9eef3;
  background-image:
    url('../../assets/imgs/bgimg3.png'),
    radial-gradient(1200px 600px at 20% -10%, #233148 0%, #0f172a 60%, #0b1020 100%);
  background-position:
    center center,
    center center;
  background-repeat: no-repeat, no-repeat;
  background-size: cover, cover;
  box-sizing: border-box;
  flex-direction: column;
}

.board-header {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: end;
  gap: 12px;
  margin-bottom: 12px;
}

.left-head {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.legend-label {
  border: 1px solid rgb(255 255 255 / 18%);
}

.legend {
  display: flex;
  gap: 16px;
  font-size: 14px;
  color: #d7dee9;
  align-items: center;
  flex-wrap: wrap;
}

.legend-item .color-box {
  display: inline-block;
  width: 14px;
  height: 14px;
  margin-right: 6px;
  border-radius: 2px;
  box-shadow: 0 0 0 1px rgb(255 255 255 / 10%) inset;
}

/* 右上角：标题 + 更新时间 */
.right-top {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.title {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 1px;
  color: #e6f1ff;
  text-shadow: 0 2px 12px rgb(0 136 255 / 25%);
}

.sub {
  display: inline-block;
  font-size: 12px;
  font-weight: 400;
  color: #97a3b6;
}

/* ===== 关键：网格铺满剩余高度 & 固定行列（默认 4×5） ===== */
.cards-grid {
  flex: 1; /* 占据 header 以外的所有高度 */
  display: grid;

  /* ⬇️ 用 CSS 变量控制列数与行数（支持 JS 调整） */
  grid-template-columns: repeat(var(--grid-cols, 5), minmax(0, 1fr));
  grid-template-rows: repeat(var(--grid-rows, 4), minmax(0, 1fr));
  gap: 24px; /* 若要“更满”，可略微减小 gap 或增大列/行 */
}

/* 卡片拉伸以填满网格单元格 */
.equip-card {
  display: flex;
  height: 90%;

  /* 建议加内边距，让大字号更舒展 */
  padding: 5px 15px;
  color: #e9eef3;
  background: linear-gradient(180deg, rgb(255 255 255 / 6%), rgb(255 255 255 / 3%));
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 10px;
  backdrop-filter: blur(2px);
  flex-direction: column;
}

/* ✅ 设备名称居中 */
.equip-name {
  padding-bottom: 8px;
  margin-bottom: 10px;
  overflow: hidden;
  font-size: 18px;
  font-weight: 700;
  text-align: center; /* 居中 */
  text-overflow: ellipsis;
  white-space: nowrap;
  border-bottom: 1px dashed rgb(255 255 255 / 12%);
}

/* ===== 指标区：三行左右对齐 + 最后一行分类居中 ===== */

/* 将 metrics 从三列网格改为纵向行模式 */
.metrics.metrics--rows {
  display: flex;
  flex-direction: column;
  gap: 12px; /* 行距可调：8~14 之间看大屏效果 */
  flex: 1; /* 占据卡片剩余空间 */
  padding-top: 4px; /* 微调上边距，让内容更匀称 */
}

/* 单行：左标签 + 右数值 */
.metric-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

/* 标签（左）——加大一些，但低于右侧数值 */
.metric-label {
  font-size: 18px; /* 你可以调为 16~20 */
  font-weight: 600;
  letter-spacing: 0.3px;
  color: #a5b1c2;
}

/* 数值（右）——更大更醒目 */
.metric-value {
  font-size: 24px; /* 你可以调为 22~26 */
  font-weight: 800;
  letter-spacing: 0.4px;
  color: #e9eef3;
}

/* 热指数数值在此基础上再强调（颜色由业务规则决定） */
.metric-value .hi-number {
  font-size: 26px; /* 你可以调为 24~28 */
  font-weight: 900;
  text-shadow: 0 0 10px rgb(255 255 255 / 4%);
}

/* ✅ 分类文字最后一行：居中 + 略大；正常/无数据 隐藏 */
.category-row {
  display: flex;
  justify-content: center;
  margin-top: 2px;
}

.category-text {
  padding: 2px 10px;
  font-size: 20px; /* 比普通文字略大 */
  font-weight: 800;
  letter-spacing: 0.5px;
  background: rgb(255 255 255 / 6%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 6px;
}

/* 不同级别的主题色 */
.category-text.caution {
  color: #fadb14;
} /* 谨慎（黄） */
.category-text.danger {
  color: #fa8c16;
} /* 危险（橙） */
.category-text.extreme {
  color: #ff4d4f;
} /* 极度危险（红） */

.muted {
  color: #8b93a1;
}

.mb16 {
  margin-bottom: 16px;
}

.skeleton {
  margin-top: 12px;
}
</style>
