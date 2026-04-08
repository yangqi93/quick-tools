<template>
  <div class="tool-page">
    <div class="tool-header">
      <h1>📦 Base64 编解码</h1>
      <p>对文本或文件进行 Base64 编码和解码。</p>
    </div>

    <div class="action-bar">
      <button class="action-btn primary" @click="encode">
        <span>🔒</span> 编码
      </button>
      <button class="action-btn" @click="decode">
        <span>🔓</span> 解码
      </button>
      <div class="action-divider"></div>
      <label class="action-btn" style="cursor:pointer">
        <span>📁</span> 选择文件
        <input type="file" style="display:none" @change="handleFile" />
      </label>
      <button class="action-btn" @click="copyOutput">
        <span>📋</span> 复制结果
      </button>
      <button class="action-btn" @click="clearAll">
        <span>🗑️</span> 清空
      </button>
    </div>

    <div class="tool-layout">
      <div class="tool-panel">
        <div class="tool-panel-header">
          <span class="tool-panel-title">输入</span>
          <div class="tool-panel-spacer"></div>
          <button class="tool-btn" @click="pasteInput">📥 粘贴</button>
        </div>
        <textarea class="tool-textarea mono" v-model="inputText" placeholder="输入文本或粘贴 Base64 字符串..." spellcheck="false"></textarea>
        <div v-if="fileName" class="file-badge">
          📄 {{ fileName }} ({{ (fileSize / 1024).toFixed(1) }} KB)
        </div>
      </div>

      <div class="tool-panel">
        <div class="tool-panel-header">
          <span class="tool-panel-title">输出</span>
          <div class="tool-panel-spacer"></div>
          <button class="tool-btn" @click="copyOutput">📋 复制</button>
        </div>
        <textarea class="tool-textarea mono" v-model="outputText" placeholder="结果将显示在这里..." spellcheck="false" readonly></textarea>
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
import { ref } from 'vue'
import { useToast } from '@/composables/useToast'

const { showToast } = useToast()
const inputText = ref('')
const outputText = ref('')
const statusText = ref('等待输入...')
const statusClass = ref('')
const fileName = ref('')
const fileSize = ref(0)

function setStatus(ok, msg) {
  statusClass.value = ok === false ? 'error' : ''
  statusText.value = msg
}

function encode() {
  if (!inputText.value) { showToast('请先输入内容', 'info'); return }
  try {
    outputText.value = btoa(unescape(encodeURIComponent(inputText.value)))
    setStatus(true, `✅ 编码完成 · ${outputText.value.length} 字符`)
    showToast('编码成功 🔒', 'success')
  } catch (e) { setStatus(false, '❌ 编码失败'); showToast('编码失败', 'error') }
}

function decode() {
  if (!inputText.value) { showToast('请先输入内容', 'info'); return }
  try {
    outputText.value = decodeURIComponent(escape(atob(inputText.value.trim())))
    setStatus(true, `✅ 解码完成 · ${outputText.value.length} 字符`)
    showToast('解码成功 🔓', 'success')
  } catch (e) { setStatus(false, '❌ 解码失败，请确认输入是有效的 Base64'); showToast('解码失败', 'error') }
}

function handleFile(e) {
  const file = e.target.files[0]
  if (!file) return
  fileName.value = file.name
  fileSize.value = file.size
  const reader = new FileReader()
  reader.onload = ev => {
    // 文件自动 base64 编码
    inputText.value = ev.target.result
    encode()
  }
  reader.readAsText(file)
}

async function copyOutput() {
  if (!outputText.value) { showToast('没有内容可复制', 'info'); return }
  await navigator.clipboard.writeText(outputText.value)
  showToast('已复制 📋', 'success')
}

async function pasteInput() {
  inputText.value = await navigator.clipboard.readText()
}

function clearAll() { inputText.value = ''; outputText.value = ''; fileName.value = ''; setStatus(true, '等待输入...') }
</script>

<style scoped>
.tool-page { max-width: 1200px; }
.tool-header { margin-bottom: 24px; }
.tool-header h1 { font-size: 22px; font-weight: 700; margin-bottom: 6px; }
.tool-header p { color: var(--text-secondary); font-size: 13.5px; }
.action-bar { display: flex; align-items: center; gap: 6px; margin-bottom: 20px; flex-wrap: wrap; }
.action-btn { display: flex; align-items: center; gap: 5px; padding: 7px 14px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-card); color: var(--text-primary); font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.15s; font-family: var(--font-sans); }
.action-btn:hover { background: var(--bg-hover); }
.action-btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.action-btn.primary:hover { background: var(--accent-hover); }
.action-divider { width: 1px; height: 20px; background: var(--border); margin: 0 2px; }
.tool-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 14px; }
.tool-panel { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow-sm); }
.tool-panel-header { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border-bottom: 1px solid var(--border); background: var(--bg-secondary); }
.tool-panel-title { font-size: 12px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
.tool-panel-spacer { flex: 1; }
.tool-btn { padding: 3px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-card); color: var(--text-secondary); font-size: 12px; cursor: pointer; transition: all 0.15s; font-family: var(--font-sans); }
.tool-btn:hover { background: var(--bg-hover); color: var(--text-primary); }
.tool-textarea { width: 100%; height: 320px; padding: 16px; border: none; outline: none; resize: none; font-size: 13px; line-height: 1.7; background: var(--bg-card); color: var(--text-primary); font-family: var(--font-mono); }
.tool-textarea:focus { box-shadow: inset 0 0 0 2px var(--accent-light); }
.mono { font-family: var(--font-mono) !important; }
.file-badge { padding: 8px 16px; font-size: 12px; color: var(--accent); border-top: 1px solid var(--border); background: var(--accent-light); }
.status-bar { display: flex; align-items: center; gap: 20px; padding: 10px 16px; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 12px; color: var(--text-secondary); }
.status-item { display: flex; align-items: center; gap: 6px; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--text-muted); }
.status-dot.error { background: var(--error); }
</style>
