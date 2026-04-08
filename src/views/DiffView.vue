<template>
  <div class="tool-page">
    <div class="tool-header">
      <h1>⚖️ 文本 Diff</h1>
      <p>粘贴两段文本，实时对比差异。可视化并排视图 + 统一视图切换，支持同步滚动和差异导航。</p>
    </div>

    <!-- 操作栏 -->
    <div class="action-bar">
      <div class="diff-tabs">
        <button :class="['tab-btn', mode === 'visual' && 'active']" @click="setMode('visual')">👁️ 可视化</button>
        <button :class="['tab-btn', mode === 'unified' && 'active']" @click="setMode('unified')">📄 统一视图</button>
      </div>
      <div class="action-divider"></div>
      <button class="action-btn" @click="toggleSync">
        <span>{{ syncScroll ? '🔗' : '⛓️‍💥' }}</span>
        {{ syncScroll ? '同步滚动' : '独立滚动' }}
      </button>
      <button class="action-btn" @click="swap">
        <span>⇄</span> 交换
      </button>
      <button class="action-btn" @click="copyOutput">
        <span>📋</span> 复制
      </button>
      <button class="action-btn" @click="clearAll">
        <span>🗑️</span> 清空
      </button>
    </div>

    <!-- 输入区（置顶） -->
    <div class="diff-inputs">
      <div class="diff-input-pane left-input">
        <div class="diff-input-header">
          <span>📝 原始文本</span>
          <button class="tool-btn" @click="pasteLeft">📥 粘贴</button>
        </div>
        <textarea
          class="diff-textarea mono"
          v-model="leftInput"
          placeholder="粘贴原始文本（基准版本）…"
          spellcheck="false"
          @input="onInput"
        ></textarea>
      </div>
      <div class="diff-input-pane right-input">
        <div class="diff-input-header">
          <span>✏️ 对比文本</span>
          <button class="tool-btn" @click="pasteRight">📥 粘贴</button>
        </div>
        <textarea
          class="diff-textarea mono"
          v-model="rightInput"
          placeholder="粘贴对比文本（新版本）…"
          spellcheck="false"
          @input="onInput"
        ></textarea>
      </div>
    </div>

    <!-- 结果对比区（对齐原型） -->
    <div class="diff-result-wrap" v-if="mode === 'visual'">
      <!-- 状态栏 -->
      <div class="diff-result-bar">
        <div class="diff-result-stats" id="diff-result-stats">
          <span v-if="!stats" class="stats-hint">在两侧输入文本即可自动对比</span>
          <template v-else>
            <span class="diff-stat-badge del">🗑️ 删除 {{ stats.removed }}</span>
            <span class="diff-stat-badge add">➕ 新增 {{ stats.added }}</span>
            <span class="diff-stat-badge mod">✏️ 修改 {{ stats.modified }}</span>
            <span class="diff-stat-badge same">≈ 未变 {{ stats.unchanged }}</span>
          </template>
        </div>
        <div class="diff-result-spacer"></div>
        <!-- 导航 -->
        <div class="diff-nav-group" v-if="changeCount > 0">
          <button class="diff-nav-btn" @click="navPrev" :disabled="currentChangeIdx <= 0">▲</button>
          <span class="diff-nav-count">{{ currentChangeIdx + 1 }} / {{ changeCount }}</span>
          <button class="diff-nav-btn" @click="navNext" :disabled="currentChangeIdx >= changeCount - 1">▼</button>
        </div>
        <button class="tool-btn" @click="toggleSync" :class="{ 'sync-active': syncScroll }">🔗</button>
        <button class="tool-btn" @click="copyOutput">📋 复制</button>
      </div>

      <!-- 列标题 -->
      <div class="diff-result-cols">
        <div class="diff-result-col-header left">📄 原文 <span class="col-meta" id="diff-left-meta"></span></div>
        <div class="diff-result-col-header right">✏️ 修改后 <span class="col-meta" id="diff-right-meta"></span></div>
      </div>

      <!-- 滚动体：表格逐行对齐 -->
      <div class="diff-table-scroll" id="diff-table-scroll">
        <table class="diff-table" id="diff-table"></table>
      </div>
    </div>

    <!-- 统一视图（对齐原型） -->
    <div class="diff-unified-wrap" v-if="mode === 'unified'">
      <div
        v-for="(row, i) in unifiedRows"
        :key="i"
        :class="['diff-unified-row', row.type]"
      >
        <span class="diff-unified-mark">{{ row.gutter }}</span>
        <span class="diff-unified-num">{{ row.lineNum }}</span>
        <span class="diff-unified-content" v-html="row.html"></span>
      </div>
      <div v-if="!unifiedRows.length && (leftInput || rightInput)" class="diff-empty">
        <div class="diff-empty-icon">📋</div>
        <div class="diff-empty-hint">差异将在此处自动显示</div>
      </div>
    </div>

    <!-- 空白提示 -->
    <div class="diff-empty-state" v-if="!leftInput && !rightInput">
      <div class="diff-empty-icon">⚖️</div>
      <p>在顶部输入文本，对比结果将实时显示</p>
    </div>

    <div class="status-bar">
      <div class="status-item">
        <div class="status-dot"></div>
        <span>所有操作在本地完成，数据不会上传</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useToast } from '@/composables/useToast'

const { showToast } = useToast()

const mode = ref('visual')
const syncScroll = ref(true)
const leftInput = ref('')
const rightInput = ref('')
const stats = ref(null)
const unifiedRows = ref([])
const allChanges = ref([])
const currentChangeIdx = ref(-1)
let renderTimer = null

const changeCount = computed(() => allChanges.value.length)

// ===== 辅助函数 =====
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, m =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])
  )
}




// ===== LCS 算法（返回 {idx, jdx} 对象，与原型一致）=====
function computeLCS(a, b) {
  const m = a.length, n = b.length
  if (m === 0 || n === 0) return []
  if (m * n > 200000) return computeLCSGreedy(a, b)
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1])
  const lcs = []
  let i = m, j = n
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { lcs.unshift({ idx: i - 1, jdx: j - 1 }); i--; j-- }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--
    else j--
  }
  return lcs
}

function computeLCSGreedy(a, b) {
  const bMap = new Map()
  b.forEach((line, j) => { if (!bMap.has(line)) bMap.set(line, []); bMap.get(line).push(j) })
  const result = []
  let prevJ = -1
  for (let i = 0; i < a.length; i++) {
    const candidates = bMap.get(a[i]) || []
    const j = candidates.find(jj => jj > prevJ)
    if (j !== undefined) { result.push({ idx: i, jdx: j }); prevJ = j }
  }
  return result
}

// ===== 字符级 Diff =====
function charDiff(a, b) {
  if (a === b) return [{ type: 'equal', text: a }]
  if (!a) return [{ type: 'add', text: b }]
  if (!b) return [{ type: 'del', text: a }]
  if (a.length * b.length > 80000) return [{ type: 'del', text: a }, { type: 'add', text: b }]
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1))
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1])
  const ops = []
  let i = m, j = n
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) { ops.unshift({ type: 'equal', ch: a[i - 1] }); i--; j-- }
    else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) { ops.unshift({ type: 'add', ch: b[j - 1] }); j-- }
    else { ops.unshift({ type: 'del', ch: a[i - 1] }); i-- }
  }
  // 合并连续相同类型
  const merged = []
  for (const op of ops) {
    if (merged.length && merged[merged.length - 1].type === op.type) merged[merged.length - 1].text += op.ch
    else merged.push({ type: op.type, text: op.ch })
  }
  return merged
}

// 渲染字符级高亮 HTML
function renderCharHighlight(a, b) {
  const ops = charDiff(a, b)
  let leftHtml = '', rightHtml = ''
  for (const op of ops) {
    const e = escapeHtml(op.text)
    if (op.type === 'equal') { leftHtml += e; rightHtml += e }
    else if (op.type === 'del') leftHtml += `<span class="diff-char-del">${e}</span>`
    else rightHtml += `<span class="diff-char-add">${e}</span>`
  }
  return { leftHtml, rightHtml }
}

// ===== 主渲染（表格逐行对齐）=====
function render() {
  const tableEl = document.getElementById('diff-table')
  if (!tableEl) return

  if (!leftInput.value && !rightInput.value) {
    tableEl.innerHTML = '<tr><td colspan="2"><div class="diff-empty"><div class="diff-empty-icon">📋</div><div>在上方输入文本，对比结果将在此处显示</div></div></td></tr>'
    stats.value = null
    allChanges.value = []
    currentChangeIdx.value = -1
    return
  }

  const lines1 = leftInput.value.split('\n')
  const lines2 = rightInput.value.split('\n')
  const lcs = computeLCS(lines1, lines2)

  // 构建 diff 操作序列
  const ops = []
  let i = 0, j = 0, l = 0
  while (i < lines1.length || j < lines2.length) {
    const lcsItem = l < lcs.length ? lcs[l] : null
    if (lcsItem && i === lcsItem.idx && j === lcsItem.jdx) {
      ops.push({ type: 'equal', left: lines1[i], right: lines2[j], li: i + 1, ri: j + 1 })
      i++; j++; l++
    } else {
      const removedLines = [], addedLines = []
      while (i < lines1.length && (!lcsItem || i < lcsItem.idx)) {
        removedLines.push({ text: lines1[i], li: i + 1 }); i++
      }
      while (j < lines2.length && (!lcsItem || j < lcsItem.jdx)) {
        addedLines.push({ text: lines2[j], ri: j + 1 }); j++
      }
      const pairs = Math.min(removedLines.length, addedLines.length)
      for (let k = 0; k < pairs; k++) {
        ops.push({ type: 'modified', left: removedLines[k].text, right: addedLines[k].text, li: removedLines[k].li, ri: addedLines[k].ri })
      }
      for (let k = pairs; k < removedLines.length; k++) {
        ops.push({ type: 'removed', left: removedLines[k].text, li: removedLines[k].li })
      }
      for (let k = pairs; k < addedLines.length; k++) {
        ops.push({ type: 'added', right: addedLines[k].text, ri: addedLines[k].ri })
      }
    }
  }

  // 生成表格 HTML
  const COLLAPSE_MIN = 4
  let html = ''
  allChanges.value = []
  let changeIdx = 0

  let runStart = 0
  while (runStart < ops.length) {
    const op = ops[runStart]
    if (op.type === 'equal') {
      let runEnd = runStart
      while (runEnd < ops.length && ops[runEnd].type === 'equal') runEnd++
      const count = runEnd - runStart
      if (count >= COLLAPSE_MIN) {
        const showHead = Math.min(2, count)
        const showTail = count > showHead ? Math.min(2, count - showHead) : 0
        const collapseCount = count - showHead - showTail
        for (let k = 0; k < showHead; k++) {
          const o = ops[runStart + k]
          html += buildTableRow(o.li, o.ri, 'equal', escapeHtml(o.left), escapeHtml(o.right), false, '')
        }
        if (collapseCount > 0) {
          const gid = `cg-${runStart}`
          html += `<tr class="diff-collapse-tr" data-gid="${gid}"><td colspan="2" onclick="window.__vueApp__.diff.toggleCollapse(this)">▶ 折叠 ${collapseCount} 行相同内容 — 点击展开</td></tr>`
          for (let k = showHead; k < showHead + collapseCount; k++) {
            const o = ops[runStart + k]
            html += buildTableRow(o.li, o.ri, 'equal', escapeHtml(o.left), escapeHtml(o.right), true, gid)
          }
        }
        for (let k = showHead + collapseCount; k < count; k++) {
          const o = ops[runStart + k]
          html += buildTableRow(o.li, o.ri, 'equal', escapeHtml(o.left), escapeHtml(o.right), false, '')
        }
        runStart = runEnd
      } else {
        for (let k = 0; k < count; k++) {
          const o = ops[runStart + k]
          html += buildTableRow(o.li, o.ri, 'equal', escapeHtml(o.left), escapeHtml(o.right), false, '')
        }
        runStart = runEnd
      }
    } else {
      const cid = changeIdx++
      if (op.type === 'modified') {
        const { leftHtml: lh, rightHtml: rh } = renderCharHighlight(op.left, op.right)
        html += buildTableRow(op.li, op.ri, 'modified', lh, rh, false, '', `diff-change-l-${cid}`, `diff-change-r-${cid}`)
        allChanges.value.push({ id: cid, type: 'modified' })
      } else if (op.type === 'removed') {
        html += buildTableRow(op.li, '', 'removed', escapeHtml(op.left), '', false, '', `diff-change-l-${cid}`, `diff-change-r-${cid}`, 'placeholder')
        allChanges.value.push({ id: cid, type: 'removed' })
      } else {
        html += buildTableRow('', op.ri, 'added', '', escapeHtml(op.right), false, '', `diff-change-l-${cid}`, `diff-change-r-${cid}`, 'placeholder')
        allChanges.value.push({ id: cid, type: 'added' })
      }
      runStart++
    }
  }

  tableEl.innerHTML = html || '<tr><td colspan="2"><div class="diff-empty"><div class="diff-empty-icon">📋</div><div>在上方输入文本</div></div></td></tr>'

  // 统计
  const added = allChanges.value.filter(c => c.type === 'added').length
  const removed = allChanges.value.filter(c => c.type === 'removed').length
  const modified = allChanges.value.filter(c => c.type === 'modified').length
  const unchanged = ops.filter(o => o.type === 'equal').length
  stats.value = { added, removed, modified, unchanged }

  // 更新列头 meta
  const leftMeta = document.getElementById('diff-left-meta')
  const rightMeta = document.getElementById('diff-right-meta')
  if (leftMeta) leftMeta.textContent = `${lines1.length} 行`
  if (rightMeta) rightMeta.textContent = `${lines2.length} 行`
  currentChangeIdx.value = allChanges.value.length > 0 ? 0 : -1

  // 统一视图
  buildUnifiedRows(ops)

  // 导航高亮
  if (currentChangeIdx.value >= 0) highlightChange(currentChangeIdx.value)
}

// ===== 表格行构建 =====
function td(type, lineNum, contentHtml, extraId) {
  const markers = { removed: '−', added: '+', modified: '~', equal: ' ', placeholder: ' ' }
  const marker = markers[type] || ' '
  const idAttr = extraId ? ` id="${extraId}"` : ''
  return `<td class="diff-cell ${type}">${lineNum ? `<span class="diff-linenum">${lineNum}</span>` : ''}<span class="diff-marker">${marker}</span><span class="diff-content">${contentHtml}</span></td>`
}

function buildTableRow(li, ri, type, leftHtml, rightHtml, hidden, gid, lId, rId, rType) {
  const hiddenAttr = hidden ? ` style="display:none" data-gid="${gid}"` : (gid ? ` data-gid="${gid}"` : '')
  const rowClass = rType || type
  return `<tr class="diff-row ${rowClass}"${hiddenAttr}>${td(type, li || '', leftHtml, lId)}${td(rowClass, ri || '', rightHtml, rId)}</tr>`
}

// ===== 统一视图 =====
function buildUnifiedRows(ops) {
  const rows = []
  let id = 0
  for (const op of ops) {
    if (op.type === 'modified') {
      const { leftHtml: lh, rightHtml: rh } = renderCharHighlight(op.left, op.right)
      rows.push({ type: 'removed', gutter: '-', lineNum: `${op.li}`, html: lh, id: id++ })
      rows.push({ type: 'added', gutter: '+', lineNum: `${op.ri}`, html: rh, id: id++ })
    } else if (op.type === 'equal') {
      rows.push({ type: 'unchanged', gutter: ' ', lineNum: `${op.li}`, html: escapeHtml(op.left), id: id++ })
    } else if (op.type === 'removed') {
      rows.push({ type: 'removed', gutter: '-', lineNum: `${op.li}`, html: escapeHtml(op.left), id: id++ })
    } else if (op.type === 'added') {
      rows.push({ type: 'added', gutter: '+', lineNum: `${op.ri}`, html: escapeHtml(op.right), id: id++ })
    }
  }
  unifiedRows.value = rows
}

// ===== 折叠/展开 =====
function toggleCollapse(el) {
  const tr = el.closest('tr')
  const gid = tr.dataset.gid
  const count = el.textContent.match(/\d+/)?.[0] || 0
  const isCollapsed = el.textContent.includes('折叠')
  const table = document.getElementById('diff-table')
  table.querySelectorAll(`[data-gid="${gid}"]`).forEach(r => {
    if (!r.classList.contains('diff-collapse-tr')) r.style.display = isCollapsed ? '' : 'none'
  })
  const newText = isCollapsed
    ? `▼ 已展开 ${count} 行 — 点击折叠`
    : `▶ 折叠 ${count} 行相同内容 — 点击展开`
  el.textContent = newText
  // 同步另一列的折叠提示（两个 td 都触发）
  table.querySelectorAll(`.diff-collapse-tr[data-gid="${gid}"] td`).forEach(td => {
    if (td !== el) td.textContent = newText
  })
}

// 注册到全局，供 inline onclick 调用
window.__vueApp__ = window.__vueApp__ || {}
window.__vueApp__.diff = { toggleCollapse }

// ===== 差异导航 =====
function navPrev() {
  if (currentChangeIdx.value > 0) {
    currentChangeIdx.value--
    highlightChange(allChanges.value[currentChangeIdx.value].id)
  }
}

function navNext() {
  if (currentChangeIdx.value < allChanges.value.length - 1) {
    currentChangeIdx.value++
    highlightChange(allChanges.value[currentChangeIdx.value].id)
  }
}

function highlightChange(id) {
  document.querySelectorAll('.diff-row.nav-highlight').forEach(el => el.classList.remove('nav-highlight'))
  const lEl = document.getElementById(`diff-change-l-${id}`)
  const rEl = document.getElementById(`diff-change-r-${id}`)
  // 高亮整行（td 的父 tr）
  if (lEl) lEl.closest('tr').classList.add('nav-highlight')
  if (rEl) rEl.closest('tr').classList.add('nav-highlight')
}

// ===== 事件处理 =====
function onInput() {
  clearTimeout(renderTimer)
  renderTimer = setTimeout(render, 120)
}

function setMode(m) {
  mode.value = m
  nextTick(() => render())
}

// 同步滚动（表格模式不需要左右同步，天然对齐）
function toggleSync() {
  syncScroll.value = !syncScroll.value
  showToast(syncScroll.value ? '同步滚动已开启' : '独立滚动已开启', 'info')
}

async function pasteLeft() { leftInput.value = await navigator.clipboard.readText() }
async function pasteRight() { rightInput.value = await navigator.clipboard.readText() }
function swap() {
  const tmp = leftInput.value
  leftInput.value = rightInput.value
  rightInput.value = tmp
  render()
}

async function copyOutput() {
  if (mode.value === 'unified') {
    const text = unifiedRows.value.map(r => `${r.gutter} ${r.html}`).join('\n')
    await navigator.clipboard.writeText(text)
  } else {
    const tableEl = document.getElementById('diff-table')
    if (!tableEl) return
    const lines = []
    tableEl.querySelectorAll('tr').forEach(tr => {
      const tds = tr.querySelectorAll('td')
      const leftText = tds[0]?.innerText?.trim() || ''
      const rightText = tds[1]?.innerText?.trim() || ''
      if (leftText || rightText) lines.push(`${leftText}  |  ${rightText}`)
    })
    await navigator.clipboard.writeText(lines.join('\n'))
  }
  showToast('已复制 📋', 'success')
}

function clearAll() {
  leftInput.value = ''
  rightInput.value = ''
  unifiedRows.value = []
  stats.value = null
  allChanges.value = []
  const tableEl = document.getElementById('diff-table')
  if (tableEl) tableEl.innerHTML = ''
}

// 初始渲染
nextTick(() => render())
</script>




<style scoped>
.tool-page { max-width: 1400px; }

.result-section-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 2px solid var(--accent);
  display: inline-block;
}
.tool-header { margin-bottom: 14px; }
.tool-header h1 { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
.tool-header p { color: var(--text-secondary); font-size: 13px; }

.action-bar { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }
.diff-tabs { display: flex; border: 1px solid var(--border); border-radius: var(--radius-sm); overflow: hidden; }
.tab-btn { padding: 6px 14px; border: none; background: var(--bg-card); color: var(--text-secondary); font-size: 12px; cursor: pointer; font-family: var(--font-sans); transition: all 0.15s; }
.tab-btn:hover { background: var(--bg-hover); }
.tab-btn.active { background: var(--accent); color: #fff; }
.action-btn { display: flex; align-items: center; gap: 5px; padding: 5px 10px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-card); color: var(--text-primary); font-size: 12px; font-weight: 500; cursor: pointer; transition: all 0.15s; font-family: var(--font-sans); }
.action-btn:hover { background: var(--bg-hover); }
.action-divider { width: 1px; height: 18px; background: var(--border); margin: 0 2px; }

.diff-stats-bar { display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-sm); margin-bottom: 12px; font-size: 12.5px; }
.stat-chip { padding: 3px 10px; border-radius: 6px; font-weight: 500; }
.stat-chip.removed { background: var(--diff-removed-bg); color: var(--diff-removed-text); }
.stat-chip.added { background: var(--diff-added-bg); color: var(--diff-added-text); }
.stat-chip.modified { background: var(--diff-modified-bg); color: var(--diff-modified-text); }
.stat-chip.unchanged { background: var(--bg-hover); color: var(--text-secondary); }
.stat-spacer { flex: 1; }
.nav-btn { padding: 3px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-card); color: var(--text-secondary); font-size: 12px; cursor: pointer; font-family: var(--font-sans); }
.nav-btn:hover { background: var(--bg-hover); }
.nav-label { font-size: 12px; color: var(--text-secondary); padding: 0 4px; }

/* 可视化 */
.diff-visual { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; margin-bottom: 12px; background: var(--bg-card); }
.diff-pane { display: flex; flex-direction: column; overflow: hidden; }
.diff-pane + .diff-pane { border-left: 1px solid var(--border); }
.diff-pane-header { padding: 8px 14px; background: var(--bg-secondary); border-bottom: 1px solid var(--border); font-size: 12px; font-weight: 600; color: var(--text-secondary); }
.diff-pane-body { height: 480px; overflow-y: auto; overflow-x: auto; }

/* 行样式 */
.diff-row { display: flex; font-family: var(--font-mono); font-size: 12.5px; line-height: 1.7; min-height: 22px; border-bottom: 1px solid var(--border); }
.diff-row.equal,
.diff-row.unchanged { background: var(--bg-card); }
.diff-row.removed { background: var(--diff-removed-bg); }
.diff-row.added { background: var(--diff-added-bg); }
.diff-row.modified { background: var(--diff-modified-bg); }
.diff-row.placeholder { background: var(--bg-secondary); }
.diff-row.highlight { outline: 2px solid var(--accent); z-index: 1; position: relative; }

.diff-linenum { display: inline-block; min-width: 40px; padding: 0 8px; text-align: right; color: var(--text-muted); user-select: none; border-right: 1px solid var(--border); flex-shrink: 0; }
.diff-marker { display: inline-block; min-width: 20px; text-align: center; color: var(--text-muted); flex-shrink: 0; }
.diff-content { flex: 1; padding: 0 8px; white-space: pre; overflow-x: auto; }
.diff-row.removed .diff-marker { color: var(--diff-removed-text); }
.diff-row.added .diff-marker { color: var(--diff-added-text); }
.diff-row.modified .diff-marker { color: var(--diff-modified-text); }

:deep(.diff-char-del) { background: var(--diff-char-del-bg); color: var(--diff-char-del-text); text-decoration: line-through; }
:deep(.diff-char-add) { background: var(--diff-char-add-bg); color: var(--diff-char-add-text); }

.diff-collapse-row { padding: 2px 12px; font-size: 11px; color: var(--text-muted); background: var(--bg-secondary); cursor: pointer; border-bottom: 1px solid var(--border); user-select: none; }
.diff-collapse-row:hover { background: var(--bg-hover); color: var(--accent); }

/* 统一视图 */
.diff-unified { border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; margin-bottom: 12px; }
.diff-unified-body { max-height: 480px; overflow-y: auto; }
.diff-unified-row { display: flex; align-items: baseline; font-family: var(--font-mono); font-size: 12.5px; line-height: 1.7; min-height: 22px; border-bottom: 1px solid var(--border); }
.diff-unified-row.removed { background: var(--diff-removed-bg); }
.diff-unified-row.added { background: var(--diff-added-bg); }
.diff-unified-row.unchanged { background: var(--bg-card); }
.diff-unified-row .row-gutter { min-width: 20px; text-align: center; flex-shrink: 0; font-weight: 700; }
.diff-unified-row.removed .row-gutter { color: var(--diff-removed-text); }
.diff-unified-row.added .row-gutter { color: var(--diff-added-text); }
.diff-unified-row.unchanged .row-gutter { color: var(--text-muted); }
.diff-unified-row .row-num-single { min-width: 48px; padding: 0 6px; text-align: right; color: var(--text-muted); user-select: none; flex-shrink: 0; border-right: 1px solid var(--border); }
.diff-unified-row .row-content { flex: 1; padding: 0 10px; white-space: pre; overflow-x: auto; }

.diff-empty { padding: 40px; text-align: center; color: var(--text-muted); font-size: 14px; }
.diff-empty-state { padding: 48px; text-align: center; color: var(--text-muted); font-size: 14px; border: 2px dashed var(--border); border-radius: var(--radius); margin-bottom: 12px; }
.diff-empty-icon { font-size: 40px; margin-bottom: 12px; }
.diff-empty-hint { font-size: 12px; margin-top: 4px; color: var(--text-muted); }

/* 输入区 */
.diff-inputs { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
.diff-input-pane { border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; background: var(--bg-card); }
.diff-input-header { display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: var(--bg-secondary); border-bottom: 1px solid var(--border); font-size: 12px; font-weight: 600; color: var(--text-secondary); }
.diff-input-header span { flex: 1; }
.tool-btn { padding: 2px 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-card); color: var(--text-secondary); font-size: 11px; cursor: pointer; font-family: var(--font-sans); }
.tool-btn:hover { background: var(--bg-hover); color: var(--text-primary); }
.diff-textarea { width: 100%; height: 110px; padding: 8px 10px; border: none; outline: none; resize: vertical; font-size: 12px; font-family: var(--font-mono); background: var(--bg-card); color: var(--text-primary); line-height: 1.6; }
.diff-textarea:focus { box-shadow: inset 0 0 0 2px var(--accent-light); }
.mono { font-family: var(--font-mono) !important; }

.status-bar { display: flex; align-items: center; gap: 20px; padding: 8px 14px; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 12px; color: var(--text-secondary); }
.status-item { display: flex; align-items: center; gap: 6px; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--text-muted); }

/* ===== 结果区（对齐原型） ===== */
.diff-result-wrap { border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; margin-bottom: 10px; background: var(--bg-card); }
.diff-result-bar { display: flex; align-items: center; gap: 8px; padding: 6px 12px; background: var(--bg-secondary); border-bottom: 1px solid var(--border); flex-wrap: wrap; }
.diff-result-stats { display: flex; align-items: center; gap: 8px; }
.stats-hint { font-size: 12px; color: var(--text-muted); }
.diff-stat-badge { padding: 2px 10px; border-radius: 6px; font-size: 12px; font-weight: 500; }
.diff-stat-badge.del  { background: var(--diff-removed-bg); color: var(--diff-removed-text); }
.diff-stat-badge.add  { background: var(--diff-added-bg); color: var(--diff-added-text); }
.diff-stat-badge.mod  { background: var(--diff-modified-bg); color: var(--diff-modified-text); }
.diff-stat-badge.same { background: var(--bg-hover); color: var(--text-muted); }
.diff-result-spacer { flex: 1; }
.diff-nav-group { display: flex; align-items: center; gap: 4px; }
.diff-nav-btn { padding: 3px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-card); color: var(--text-secondary); font-size: 12px; cursor: pointer; font-family: var(--font-sans); }
.diff-nav-btn:hover:not(:disabled) { background: var(--accent); color: white; border-color: var(--accent); }
.diff-nav-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.diff-nav-count { font-size: 12px; color: var(--text-muted); padding: 0 4px; min-width: 48px; text-align: center; }

.diff-result-cols { display: flex; border-bottom: 1px solid var(--border); }
.diff-result-col-header { flex: 1; padding: 5px 12px; background: var(--bg-secondary); font-size: 11px; font-weight: 700; display: flex; align-items: center; gap: 6px; border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 4; }
.diff-result-col-header.left { color: var(--diff-removed-text); border-left: 3px solid var(--diff-removed-text); padding-left: 10px; }
.diff-result-col-header.right { color: var(--diff-added-text); border-left: 3px solid var(--diff-added-text); padding-left: 10px; }
.col-meta { margin-left: auto; font-size: 10.5px; font-weight: 400; color: var(--text-muted); }

/* ===== 表格逐行对齐布局 ===== */
.diff-table-scroll { max-height: 380px; overflow-y: auto; overflow-x: auto; }
.diff-table-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
.diff-table-scroll::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
.diff-table { border-collapse: collapse; width: 100%; table-layout: fixed; }

.diff-row td { padding: 0; }
.diff-row.equal { background: var(--diff-equal-bg); }
.diff-row.removed { background: var(--diff-removed-bg); }
.diff-row.added { background: var(--diff-added-bg); }
.diff-row.modified { background: var(--diff-modified-bg); }
.diff-row.placeholder { background: var(--diff-placeholder-bg); }
.diff-row.equal td:first-child { border-right: 1px solid var(--border); }
.diff-row.removed td:first-child { border-right: 1px solid var(--diff-removed-border); }
.diff-row.added td:first-child { border-right: 1px solid var(--diff-added-border); }
.diff-row.modified td:first-child { border-right: 1px solid var(--diff-modified-border); }
.diff-row.placeholder td:first-child { border-right: 1px solid var(--diff-placeholder-border); }
.diff-row.nav-highlight { box-shadow: inset 0 0 0 2px var(--accent); }

.diff-cell { display: flex; align-items: stretch; vertical-align: top; min-height: 26px; }
.diff-cell .diff-linenum { min-width: 38px; padding: 0 6px; flex-shrink: 0; font-family: var(--font-mono); font-size: 11px; line-height: 26px; color: var(--text-muted); text-align: right; border-right: 1px solid var(--border); user-select: none; display: flex; align-items: center; justify-content: flex-end; }
.diff-cell.removed  .diff-linenum { background: var(--diff-removed-bg); color: var(--diff-removed-text); }
.diff-cell.added    .diff-linenum { background: var(--diff-added-bg); color: var(--diff-added-text); }
.diff-cell.modified .diff-linenum { background: var(--diff-modified-bg); color: var(--diff-modified-text); }
.diff-cell.placeholder .diff-linenum { background: var(--diff-placeholder-bg); color: transparent; }

.diff-cell .diff-marker { width: 16px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; }
.diff-cell.removed  .diff-marker { color: var(--diff-removed-text); }
.diff-cell.added    .diff-marker { color: var(--diff-added-text); }
.diff-cell.modified .diff-marker { color: var(--diff-modified-text); }
.diff-cell.placeholder .diff-marker { color: transparent; }

.diff-cell .diff-content { flex: 1; padding: 0 8px; font-family: var(--font-mono); font-size: 12px; line-height: 26px; white-space: pre-wrap; word-break: break-all; color: var(--text-primary); overflow: hidden; min-width: 0; }
.diff-cell.removed  .diff-content { color: var(--diff-removed-text); }
.diff-cell.added    .diff-content { color: var(--diff-added-text); }
.diff-cell.placeholder .diff-content { color: var(--text-muted); font-style: italic; font-size: 11px; }

.diff-char-del { background: var(--diff-char-del-bg); color: var(--diff-char-del-text); border-radius: 2px; padding: 0 1px; }
.diff-char-add { background: var(--diff-char-add-bg); color: var(--diff-char-add-text); border-radius: 2px; padding: 0 1px; }

.diff-collapse-tr td { background: var(--bg-secondary); cursor: pointer; font-size: 11px; color: var(--text-muted); text-align: center; padding: 3px 10px; transition: background 0.15s; user-select: none; }
.diff-collapse-tr td:hover { background: var(--bg-hover); color: var(--accent); }

/* ===== 统一视图（原型样式）===== */
.diff-unified-wrap { max-height: 380px; overflow-y: auto; font-family: var(--font-mono); font-size: 12px; line-height: 26px; border: 1px solid var(--border); border-radius: var(--radius); margin-bottom: 10px; background: var(--bg-card); }
.diff-unified-wrap::-webkit-scrollbar { width: 6px; }
.diff-unified-wrap::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
.diff-unified-row { display: flex; min-height: 26px; border-bottom: 1px solid rgba(0,0,0,0.04); }
.diff-unified-row:last-child { border-bottom: none; }
.diff-unified-row.removed { background: var(--diff-removed-bg); }
.diff-unified-row.added   { background: var(--diff-added-bg); }
.diff-unified-row.unchanged { background: var(--diff-equal-bg); }
.diff-unified-mark { width: 18px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; border-right: 1px solid var(--border); color: var(--text-muted); }
.diff-unified-row.removed .diff-unified-mark { color: var(--diff-removed-text); background: var(--diff-removed-bg); }
.diff-unified-row.added   .diff-unified-mark { color: var(--diff-added-text); background: var(--diff-added-bg); }
.diff-unified-row.unchanged .diff-unified-mark { color: var(--text-muted); }
.diff-unified-num { min-width: 40px; display: flex; align-items: center; justify-content: flex-end; padding: 0 5px; font-size: 11px; color: var(--text-muted); border-right: 1px solid var(--border); user-select: none; flex-shrink: 0; }
.diff-unified-row.removed .diff-unified-num { background: var(--diff-removed-bg); color: var(--diff-removed-text); }
.diff-unified-row.added   .diff-unified-num { background: var(--diff-added-bg); color: var(--diff-added-text); }
.diff-unified-content { flex: 1; padding: 0 8px; white-space: pre-wrap; word-break: break-all; line-height: 26px; color: var(--text-primary); }
.diff-unified-row.removed .diff-unified-content { color: var(--diff-removed-text); }
.diff-unified-row.added   .diff-unified-content { color: var(--diff-added-text); }
</style>
