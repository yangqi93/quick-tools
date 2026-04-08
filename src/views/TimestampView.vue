<template>
  <div class="tool-page">
    <div class="tool-header">
      <h1>⏰ 时间戳转换</h1>
      <p>双向同步：输入时间戳自动显示北京时间，输入时间自动计算时间戳。实时显示当前时间。</p>
    </div>

    <div class="ts-clock-banner">
      <div class="ts-clock-item">
        <div class="ts-clock-label">⏱️ 当前时间戳</div>
        <div class="ts-clock-value" id="live-ts">{{ currentTs }}</div>
      </div>
      <div class="ts-clock-divider"></div>
      <div class="ts-clock-item">
        <div class="ts-clock-label">🕐 北京时间</div>
        <div class="ts-clock-value" id="live-date">{{ currentDate }}</div>
      </div>
      <div class="ts-clock-divider"></div>
      <div class="ts-clock-item">
        <div class="ts-clock-label">🌐 UTC</div>
        <div class="ts-clock-value">{{ utcDate }}</div>
      </div>
    </div>

    <div class="tool-layout">
      <!-- 时间戳 → 北京时间 -->
      <div class="tool-panel">
        <div class="tool-panel-header">
          <span class="tool-panel-title">时间戳</span>
          <div class="tool-panel-spacer"></div>
          <button class="tool-btn" @click="now">🕐 此刻</button>
          <button class="tool-btn" @click="copyTs">📋 复制</button>
        </div>
        <textarea
          class="tool-textarea mono"
          v-model="tsInput"
          placeholder="输入时间戳，如：1744060800"
          spellcheck="false"
          @input="tsToDate"
        ></textarea>
        <div class="ts-result" v-if="tsResult">
          <span>🕐 {{ tsResult }}</span>
        </div>
      </div>

      <!-- 北京时间 → 时间戳 -->
      <div class="tool-panel">
        <div class="tool-panel-header">
          <span class="tool-panel-title">北京时间</span>
          <div class="tool-panel-spacer"></div>
          <button class="tool-btn" @click="copyDate">📋 复制</button>
        </div>
        <textarea
          class="tool-textarea mono"
          v-model="dateInput"
          placeholder="输入日期时间，如：2026-04-08 21:00:00"
          spellcheck="false"
          @input="dateToTs"
        ></textarea>
        <div class="ts-result" v-if="dateResult">
          <span>⏱️ {{ dateResult }}</span>
        </div>
      </div>
    </div>

    <div class="status-bar">
      <div class="status-item">
        <div class="status-dot"></div>
        <span>时间戳为秒级，毫秒自动识别</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useToast } from '@/composables/useToast'

const { showToast } = useToast()
const currentTs = ref('—')
const currentDate = ref('—')
const utcDate = ref('—')
const tsInput = ref('')
const tsResult = ref('')
const dateInput = ref('')
const dateResult = ref('')

let ticker

function fmt(d) {
  const p = v => String(v).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function update() {
  const now = Date.now()
  currentTs.value = String(now)
  currentDate.value = fmt(new Date(now))
  utcDate.value = fmt(new Date(now).toUTCString().replace('GMT', '').trim() ? new Date(now) : new Date(now))
  // UTC
  const u = new Date(now)
  const p = v => String(v).padStart(2, '0')
  utcDate.value = `${u.getUTCFullYear()}-${p(u.getUTCMonth()+1)}-${p(u.getUTCDate())} ${p(u.getUTCHours())}:${p(u.getUTCMinutes())}:${p(u.getUTCSeconds())} UTC`
}

function tsToDate() {
  if (!tsInput.value.trim()) { tsResult.value = ''; return }
  try {
    let ms = parseInt(tsInput.value)
    if (ms < 1e12) ms *= 1000 // 秒→毫秒
    const d = new Date(ms)
    if (isNaN(d)) throw new Error()
    tsResult.value = fmt(d)
  } catch { tsResult.value = '❌ 无效时间戳' }
}

function dateToTs() {
  if (!dateInput.value.trim()) { dateResult.value = ''; return }
  try {
    const d = new Date(dateInput.value.replace(' ', 'T'))
    if (isNaN(d)) throw new Error()
    dateResult.value = String(d.getTime())
  } catch { dateResult.value = '❌ 无效日期' }
}

async function copyTs() {
  await navigator.clipboard.writeText(currentTs.value)
  showToast('已复制时间戳 📋', 'success')
}
async function copyDate() {
  await navigator.clipboard.writeText(currentDate.value)
  showToast('已复制日期 📋', 'success')
}
function now() { tsInput.value = String(Date.now()); tsToDate() }

onMounted(() => { update(); ticker = setInterval(update, 1000) })
onUnmounted(() => clearInterval(ticker))
</script>

<style scoped>
.ts-clock-banner {
  display: flex;
  align-items: center;
  background: var(--accent-light);
  border: 1px solid var(--accent);
  border-radius: var(--radius);
  padding: 20px 28px;
  margin-bottom: 24px;
  gap: 0;
}
.ts-clock-item { flex: 1; text-align: center; }
.ts-clock-label { font-size: 12px; color: var(--text-secondary); margin-bottom: 6px; }
.ts-clock-value { font-size: 18px; font-weight: 700; font-family: var(--font-mono); color: var(--accent); }
.ts-clock-divider { width: 1px; height: 48px; background: var(--accent); opacity: 0.3; margin: 0 20px; }
.ts-result { padding: 10px 16px; font-size: 14px; font-family: var(--font-mono); color: var(--text-primary); border-top: 1px solid var(--border); background: var(--bg-secondary); }
</style>

<!-- 复用 tool-page 样式来自 JsonView，这里补充专用样式 -->
<style scoped>
.tool-page { max-width: 1200px; }
.tool-header { margin-bottom: 24px; }
.tool-header h1 { font-size: 22px; font-weight: 700; margin-bottom: 6px; }
.tool-header p { color: var(--text-secondary); font-size: 13.5px; }
.tool-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 14px; }
.tool-panel { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow-sm); }
.tool-panel-header { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border-bottom: 1px solid var(--border); background: var(--bg-secondary); }
.tool-panel-title { font-size: 12px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
.tool-panel-spacer { flex: 1; }
.tool-btn { padding: 3px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-card); color: var(--text-secondary); font-size: 12px; cursor: pointer; transition: all 0.15s; font-family: var(--font-sans); }
.tool-btn:hover { background: var(--bg-hover); color: var(--text-primary); }
.tool-textarea { width: 100%; height: 160px; padding: 16px; border: none; outline: none; resize: none; font-size: 13px; line-height: 1.7; background: var(--bg-card); color: var(--text-primary); font-family: var(--font-mono); }
.tool-textarea:focus { box-shadow: inset 0 0 0 2px var(--accent-light); }
.mono { font-family: var(--font-mono) !important; }
.status-bar { display: flex; align-items: center; gap: 20px; padding: 10px 16px; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 12px; color: var(--text-secondary); }
.status-item { display: flex; align-items: center; gap: 6px; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--text-muted); }
</style>
