<template>
  <div class="tool-page">
    <div class="tool-header">
      <h1>🔍 正则测试</h1>
      <p>输入正则表达式和文本，实时高亮匹配结果，支持分组提取。</p>
    </div>

    <div class="action-bar">
      <button class="action-btn primary" @click="test">
        <span>⚡</span> 测试匹配
      </button>
      <div class="action-divider"></div>
      <button
        v-for="ex in examples"
        :key="ex.label"
        class="action-btn"
        @click="useExample(ex)"
      >
        {{ ex.label }}
      </button>
      <div class="action-divider"></div>
      <button class="action-btn" @click="clearAll">
        <span>🗑️</span> 清空
      </button>
    </div>

    <!-- 正则输入 -->
    <div class="regex-input-row">
      <div class="regex-flag-group">
        <label v-for="f in flags" :key="f.key">
          <input type="checkbox" :value="f.key" v-model="activeFlags" />
          <span>{{ f.key }}</span>
          <span class="flag-desc">{{ f.label }}</span>
        </label>
      </div>
      <input
        class="regex-input mono"
        v-model="pattern"
        placeholder="输入正则表达式，如：\d+"
        spellcheck="false"
        @keydown.enter="test"
      />
    </div>

    <div class="tool-layout">
      <div class="tool-panel">
        <div class="tool-panel-header">
          <span class="tool-panel-title">测试文本</span>
        </div>
        <textarea class="tool-textarea mono" v-model="text" placeholder="输入要匹配的文本..." spellcheck="false"></textarea>
      </div>

      <div class="tool-panel">
        <div class="tool-panel-header">
          <span class="tool-panel-title">匹配结果</span>
          <div class="tool-panel-spacer"></div>
          <span class="match-count" v-if="matches.length">
            {{ matches.length }} 个匹配
          </span>
        </div>
        <!-- 高亮文本 -->
        <div class="highlight-box" v-html="highlighted" v-if="text"></div>
        <div class="empty-state" v-else>输入文本和正则后自动高亮...</div>

        <!-- 分组提取 -->
        <div class="groups-panel" v-if="matches.length">
          <div class="groups-title">📋 分组提取</div>
          <div v-for="(m, i) in matches" :key="i" class="match-row">
            <span class="match-index">#{{ i + 1 }}</span>
            <span class="match-text mono">{{ m[0] }}</span>
            <span v-for="(g, gi) in m.slice(1)" :key="gi" class="group-chip">
              组{{ gi + 1 }}: {{ g }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="status-bar">
      <div class="status-item">
        <div :class="['status-dot', statusClass]"></div>
        <span>{{ statusText }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useToast } from '@/composables/useToast'

const { showToast } = useToast()
const pattern = ref('')
const text = ref('')
const activeFlags = ref(['g'])
const matches = ref([])
const statusText = ref('输入正则和文本后点击测试匹配')
const statusClass = ref('')

const flags = [
  { key: 'g', label: '全局' },
  { key: 'i', label: '忽略大小写' },
  { key: 'm', label: '多行' }
]

const examples = [
  { label: '📱 手机号', pattern: '1[3-9]\\d{9}', text: '我的手机号是13812345678，另一个是13998765432' },
  { label: '📧 邮箱', pattern: '[\\w.-]+@[\\w.-]+\\.\\w+', text: '联系邮箱：user@example.com 或 admin@test.cn' },
  { label: '🌐 URL', pattern: 'https?://[\\w./%-?=&#]+', text: '访问 https://example.com 或 http://test.cn/api?q=1' }
]

function test() {
  if (!pattern.value) { showToast('请输入正则表达式', 'info'); return }
  if (!text.value) { showToast('请输入测试文本', 'info'); return }
  try {
    const re = new RegExp(pattern.value, activeFlags.value.join(''))
    if (activeFlags.value.includes('g')) {
      matches.value = [...text.value.matchAll(re)]
    } else {
      const m = text.value.match(re)
      matches.value = m ? [m] : []
    }
    const n = matches.value.length
    statusText.value = n ? `✅ 找到 ${n} 个匹配` : '⚠️ 无匹配'
    statusClass.value = n ? '' : 'warn'
    showToast(n ? `找到 ${n} 个匹配` : '无匹配', n ? 'success' : 'info')
  } catch (e) {
    matches.value = []
    statusText.value = '❌ 正则语法错误: ' + e.message
    statusClass.value = 'error'
    showToast('正则语法错误', 'error')
  }
}

function useExample(ex) {
  pattern.value = ex.pattern
  text.value = ex.text
  test()
}

const highlighted = computed(() => {
  if (!pattern.value || !text.value) return text.value
  try {
    const re = new RegExp(pattern.value, activeFlags.value.join(''))
    const escaped = text.value.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))
    return escaped.replace(re, m => `<mark class="hl">${m}</mark>`)
  } catch { return text.value }
})

function clearAll() {
  pattern.value = ''
  text.value = ''
  matches.value = []
  statusText.value = '输入正则和文本后点击测试匹配'
  statusClass.value = ''
}
</script>

<style scoped>
.tool-page { max-width: 1200px; }
.tool-header { margin-bottom: 24px; }
.tool-header h1 { font-size: 22px; font-weight: 700; margin-bottom: 6px; }
.tool-header p { color: var(--text-secondary); font-size: 13.5px; }
.action-bar { display: flex; align-items: center; gap: 6px; margin-bottom: 16px; flex-wrap: wrap; }
.action-btn { display: flex; align-items: center; gap: 5px; padding: 6px 12px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-card); color: var(--text-primary); font-size: 12.5px; cursor: pointer; transition: all 0.15s; font-family: var(--font-sans); }
.action-btn:hover { background: var(--bg-hover); }
.action-btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.action-btn.primary:hover { background: var(--accent-hover); }
.action-divider { width: 1px; height: 20px; background: var(--border); margin: 0 2px; }
.regex-input-row { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.regex-input { flex: 1; padding: 9px 14px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-card); color: var(--text-primary); font-size: 13px; font-family: var(--font-mono); outline: none; }
.regex-input:focus { border-color: var(--accent); box-shadow: var(--shadow-glow); }
.regex-flag-group { display: flex; gap: 8px; align-items: center; }
.regex-flag-group label { display: flex; align-items: center; gap: 3px; font-size: 12px; color: var(--text-secondary); cursor: pointer; }
.regex-flag-group input[type=checkbox] { accent-color: var(--accent); }
.flag-desc { font-size: 11px; color: var(--text-muted); }
.tool-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 14px; }
.tool-panel { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow-sm); }
.tool-panel-header { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border-bottom: 1px solid var(--border); background: var(--bg-secondary); }
.tool-panel-title { font-size: 12px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
.tool-panel-spacer { flex: 1; }
.match-count { font-size: 12px; color: var(--accent); font-weight: 600; }
.tool-textarea { width: 100%; height: 260px; padding: 16px; border: none; outline: none; resize: none; font-size: 13px; line-height: 1.7; background: var(--bg-card); color: var(--text-primary); font-family: var(--font-mono); }
.tool-textarea:focus { box-shadow: inset 0 0 0 2px var(--accent-light); }
.highlight-box { height: 260px; padding: 16px; overflow-y: auto; font-size: 13px; font-family: var(--font-mono); line-height: 1.7; color: var(--text-primary); white-space: pre-wrap; word-break: break-all; }
.highlight-box :deep(.hl) { background: #fef08a; color: #92400e; border-radius: 2px; padding: 0 2px; }
.empty-state { height: 260px; padding: 16px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: var(--text-muted); }
.groups-panel { border-top: 1px solid var(--border); padding: 12px 14px; }
.groups-title { font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-bottom: 8px; }
.match-row { display: flex; align-items: baseline; gap: 8px; padding: 5px 0; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
.match-index { font-size: 11px; color: var(--text-muted); min-width: 20px; }
.match-text { font-size: 13px; color: var(--accent); font-family: var(--font-mono); }
.group-chip { font-size: 11px; padding: 2px 6px; background: var(--accent-light); color: var(--accent); border-radius: 4px; }
.mono { font-family: var(--font-mono) !important; }
.status-bar { display: flex; align-items: center; gap: 20px; padding: 10px 16px; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 12px; color: var(--text-secondary); }
.status-item { display: flex; align-items: center; gap: 6px; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--text-muted); }
.status-dot.error { background: var(--error); }
.status-dot.warn { background: var(--warning); }
</style>
