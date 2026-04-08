<template>
  <div class="tool-page">
    <div class="tool-header">
      <h1>{ } JSON 格式化</h1>
      <p>粘贴 JSON，即可美化、压缩、验证、转义/去转义。支持 <strong>Ctrl+Enter</strong> 快速格式化。</p>
    </div>

    <!-- 操作栏 -->
    <div class="action-bar">
      <button class="action-btn primary" @click="format">
        <span>✨</span> 美化 <span class="shortcut-hint">⌘↵</span>
      </button>
      <button class="action-btn" @click="minify">
        <span>📦</span> 压缩
      </button>
      <div class="action-divider"></div>
      <button class="action-btn" @click="escape">
        <span>🔒</span> 转义
      </button>
      <button class="action-btn" @click="unescape">
        <span>🔓</span> 去转义
      </button>
      <div class="action-divider"></div>
      <button class="action-btn" @click="validate">
        <span>✅</span> 验证
      </button>
      <button class="action-btn" @click="copyOutput">
        <span>📋</span> 复制
      </button>
      <button class="action-btn" @click="clearAll">
        <span>🗑️</span> 清空
      </button>
    </div>

    <!-- 输入/输出 -->
    <div class="tool-layout">
      <div class="tool-panel">
        <div class="tool-panel-header">
          <span class="tool-panel-title">输入</span>
          <div class="tool-panel-spacer"></div>
          <button class="tool-btn" @click="pasteInput">📥 粘贴</button>
          <button class="tool-btn" @click="clearInput">🗑️ 清空</button>
        </div>
        <textarea
          class="tool-textarea mono"
          v-model="inputText"
          placeholder='粘贴你的 JSON 内容，例如：

{
  "name": "张三",
  "age": 30,
  "skills": ["JavaScript", "Python", "Go"]
}'
          spellcheck="false"
          @keydown.ctrl.enter.prevent="format"
          @input="onInput"
        ></textarea>
      </div>

      <div class="tool-panel">
        <div class="tool-panel-header">
          <span class="tool-panel-title">输出</span>
          <div class="tool-panel-spacer"></div>
          <button class="tool-btn" @click="copyOutput">📋 复制</button>
        </div>
        <textarea
          class="tool-textarea mono"
          v-model="outputText"
          placeholder="格式化后的结果将显示在这里..."
          spellcheck="false"
          readonly
        ></textarea>
      </div>
    </div>

    <!-- 状态栏 -->
    <div class="status-bar">
      <div class="status-item">
        <div :class="['status-dot', statusClass]"></div>
        <span>{{ statusText }}</span>
      </div>
      <div class="status-item">
        <span>字符: </span><span>{{ inputText.length }}</span>
      </div>
      <div class="status-item">
        <span>行数: </span><span>{{ inputText ? inputText.split('\n').length : 0 }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from '@/composables/useToast'

const { showToast } = useToast()

const inputText = ref('')
const outputText = ref('')
const statusText = ref('等待输入...')
const statusClass = ref('')

function setStatus(ok, msg) {
  statusClass.value = ok === false ? 'error' : ok === 'warn' ? 'warn' : ''
  statusText.value = msg
}

function onInput() {
  if (!inputText.value) {
    statusText.value = '等待输入...'
    statusClass.value = ''
  }
}

function format() {
  if (!inputText.value.trim()) { showToast('请先输入 JSON', 'info'); return }
  try {
    const parsed = JSON.parse(inputText.value)
    outputText.value = JSON.stringify(parsed, null, 2)
    setStatus(true, `✅ 格式正确 · ${outputText.value.length} 字符`)
    showToast('格式化成功 ✨', 'success')
  } catch (e) {
    let msg = `❌ JSON 格式错误: ${e.message}`
    const m = e.message.match(/position (\d+)/)
    if (m) {
      const line = inputText.value.substring(0, +m[1]).split('\n').length
      msg += ` (约第 ${line} 行)`
    }
    setStatus(false, msg)
    outputText.value = ''
    showToast('JSON 格式错误', 'error')
  }
}

function minify() {
  if (!inputText.value.trim()) { showToast('请先输入 JSON', 'info'); return }
  try {
    const parsed = JSON.parse(inputText.value)
    outputText.value = JSON.stringify(parsed)
    setStatus(true, `✅ 压缩完成: ${outputText.value.length} 字符`)
    showToast('压缩成功 📦', 'success')
  } catch (e) {
    setStatus(false, '❌ JSON 格式错误')
    showToast('JSON 格式错误', 'error')
  }
}

function validate() { format() }

function escape() {
  if (!inputText.value.trim()) { showToast('请先输入内容', 'info'); return }
  let source = inputText.value
  try {
    source = JSON.stringify(JSON.parse(inputText.value))
  } catch (e) { /* 非 JSON，当纯文本处理 */ }
  outputText.value = JSON.stringify(source).slice(1, -1)
  setStatus(true, `✅ 转义完成 · ${outputText.value.length} 字符`)
  showToast('转义成功 🔒', 'success')
}

function unescape() {
  if (!inputText.value.trim()) { showToast('请先输入内容', 'info'); return }
  try {
    const trimmed = inputText.value.trim()
    const unescaped = trimmed.startsWith('"') && trimmed.endsWith('"')
      ? JSON.parse(trimmed)
      : JSON.parse('"' + trimmed + '"')
    try {
      const parsed = JSON.parse(unescaped)
      outputText.value = JSON.stringify(parsed, null, 2)
      setStatus(true, `✅ 去转义完成（已美化 JSON）· ${outputText.value.length} 字符`)
    } catch (e) {
      outputText.value = unescaped
      setStatus(true, `✅ 去转义完成 · ${outputText.value.length} 字符`)
    }
    showToast('去转义成功 🔓', 'success')
  } catch (e) {
    setStatus(false, `❌ 去转义失败: ${e.message}`)
    showToast('去转义失败，请检查内容', 'error')
  }
}

async function copyOutput() {
  if (!outputText.value) { showToast('没有内容可复制', 'info'); return }
  await navigator.clipboard.writeText(outputText.value)
  showToast('已复制到剪贴板 📋', 'success')
}

async function pasteInput() {
  inputText.value = await navigator.clipboard.readText()
}

function clearInput() {
  inputText.value = ''
  outputText.value = ''
  setStatus(true, '等待输入...')
}

function clearAll() {
  clearInput()
}
</script>

<style scoped>
/* 工具页面通用样式 */
.tool-page { max-width: 1200px; }

.tool-header { margin-bottom: 24px; }
.tool-header h1 { font-size: 22px; font-weight: 700; margin-bottom: 6px; }
.tool-header p { color: var(--text-secondary); font-size: 13.5px; }

.action-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  font-family: var(--font-sans);
}
.action-btn:hover { background: var(--bg-hover); }
.action-btn.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
.action-btn.primary:hover { background: var(--accent-hover); }

.shortcut-hint {
  font-size: 11px;
  opacity: 0.7;
  font-family: var(--font-mono);
}

.action-divider {
  width: 1px;
  height: 20px;
  background: var(--border);
  margin: 0 2px;
}

.tool-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 14px;
}

.tool-panel {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.tool-panel-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-secondary);
}

.tool-panel-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.tool-panel-spacer { flex: 1; }

.tool-btn {
  padding: 3px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-card);
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s;
  font-family: var(--font-sans);
}
.tool-btn:hover { background: var(--bg-hover); color: var(--text-primary); }

.tool-textarea {
  width: 100%;
  height: 380px;
  padding: 16px;
  border: none;
  outline: none;
  resize: none;
  font-size: 13px;
  line-height: 1.7;
  background: var(--bg-card);
  color: var(--text-primary);
  font-family: var(--font-mono);
}
.tool-textarea:focus { box-shadow: inset 0 0 0 2px var(--accent-light); }

.status-bar {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 10px 16px;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 12px;
  color: var(--text-secondary);
}

.status-item { display: flex; align-items: center; gap: 6px; }

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--text-muted);
  transition: background 0.2s;
}
.status-dot.error { background: var(--error); }
.status-dot.warn { background: var(--warning); }

.mono { font-family: var(--font-mono) !important; }
</style>
