<template>
  <div class="page">
    <!-- Hero -->
    <div class="hero">
      <div class="hero-badge">⚡ 纯前端 · 隐私优先 · AI 增强</div>
      <h1>开发者必备工具箱</h1>
      <p>
        快速、高效、零依赖。所有工具运行在本地，数据绝不离开你的浏览器。<br>
        支持深色主题，键盘快捷键，随时随地使用。
      </p>
      <div class="hero-stats">
        <div class="stat">
          <span class="stat-value">6</span>
          <span class="stat-label">个核心工具</span>
        </div>
        <div class="stat">
          <span class="stat-value">0</span>
          <span class="stat-label">数据上传</span>
        </div>
        <div class="stat">
          <span class="stat-value">100%</span>
          <span class="stat-label">免费使用</span>
        </div>
      </div>
    </div>

    <!-- Section Header -->
    <div class="section-header">
      <div>
        <div class="section-title">🔧 核心工具</div>
        <div class="section-subtitle">日常开发必备，点击即可使用 · ⭐ 点击收藏</div>
      </div>
    </div>

    <!-- Tool Grid -->
    <div class="tool-grid">
      <RouterLink
        v-for="item in tools"
        :key="item.path"
        :to="item.path"
        class="tool-card"
      >
        <span v-if="item.tag" class="tool-card-tag">{{ item.tag }}</span>
        <div class="tool-card-icon">{{ item.icon }}</div>
        <div class="tool-card-name">{{ item.name }}</div>
        <div class="tool-card-desc">{{ item.desc }}</div>
        <button
          class="star-btn"
          :class="{ starred: starred.has(item.name) }"
          @click.prevent="toggleStar(item.name)"
          :title="starred.has(item.name) ? '取消收藏' : '收藏'"
        >{{ starred.has(item.name) ? '★' : '☆' }}</button>
      </RouterLink>
    </div>

    <!-- AI 增强预告 -->
    <div class="hover-card">
      <strong>💡 AI 增强（即将上线）</strong><br>
      JSON 格式化后点击「🤖 AI 解释」按钮，自动解读字段含义；正则写完点「AI 检查」，告诉你逻辑是否正确。
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const tools = [
  { path: '/json', icon: '{ }', name: 'JSON 格式化', desc: '美化 · 压缩 · 验证 · 折叠 · AI 解释', tag: '最常用' },
  { path: '/timestamp', icon: '⏰', name: '时间戳转换', desc: 'Unix ↔ 北京时间 · 毫秒/秒级 · 相对时间', tag: null },
  { path: '/url', icon: '🔗', name: 'URL 编解码', desc: '编码 · 解码 · 组件/整体模式 · 查询参数解析', tag: null },
  { path: '/base64', icon: '📦', name: 'Base64', desc: '字符串 · 文件 · URL-safe 模式 · 批量处理', tag: null },
  { path: '/diff', icon: '📝', name: '文本 Diff', desc: '单词级别对比 · 语义高亮 · 合并视图 · 行号', tag: null },
  { path: '/regex', icon: '🧪', name: '正则测试', desc: '实时匹配 · 分组提取 · 常用正则库 · AI 生成', tag: null }
]

const starred = ref(new Set())

function toggleStar(name) {
  if (starred.value.has(name)) {
    starred.value.delete(name)
  } else {
    starred.value.add(name)
  }
  // 持久化
  localStorage.setItem('qt-starred', JSON.stringify([...starred.value]))
}

// 初始化
try {
  const saved = JSON.parse(localStorage.getItem('qt-starred') || '[]')
  starred.value = new Set(saved)
} catch {}
</script>

<style scoped>
.page {
  max-width: 960px;
}

/* Hero */
.hero {
  max-width: 680px;
  margin-bottom: 40px;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--accent-light);
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 20px;
  margin-bottom: 16px;
  border: 1px solid rgba(99,102,241,0.2);
}

.hero h1 {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.25;
  margin-bottom: 10px;
  letter-spacing: -0.5px;
}

.hero p {
  font-size: 15px;
  color: var(--text-secondary);
  line-height: 1.7;
}

.hero-stats {
  display: flex;
  gap: 24px;
  margin-top: 20px;
}

.stat {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.stat-value {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-label {
  font-size: 12px;
  color: var(--text-muted);
}

/* Section Header */
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.section-subtitle {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 2px;
}

/* Tool Grid */
.tool-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
  margin-bottom: 32px;
}

.tool-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px;
  text-decoration: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  position: relative;
  overflow: hidden;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
}

.tool-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--accent), #8b5cf6);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.tool-card:hover {
  border-color: rgba(99,102,241,0.4);
  box-shadow: var(--shadow-md), 0 0 0 1px rgba(99,102,241,0.1);
  transform: translateY(-2px);
}

.tool-card:hover::before {
  transform: scaleX(1);
}

.tool-card:active {
  transform: translateY(0);
}

.tool-card-tag {
  position: absolute;
  top: 12px;
  right: 12px;
  font-size: 10px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 10px;
  background: var(--accent-light);
  color: var(--accent);
}

.tool-card-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: var(--accent-light);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  margin-bottom: 2px;
  transition: transform 0.2s;
}

.tool-card:hover .tool-card-icon {
  transform: scale(1.1);
}

.tool-card-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.tool-card-desc {
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.5;
}

.star-btn {
  position: absolute;
  bottom: 12px;
  right: 12px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  color: var(--text-muted);
  transition: all 0.2s;
  padding: 4px;
  border-radius: 6px;
  line-height: 1;
}

.star-btn:hover {
  color: var(--warning);
  transform: scale(1.2);
}

.star-btn.starred {
  color: var(--warning);
}

/* AI 增强预告 */
.hover-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px 20px;
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.7;
  transition: box-shadow 0.2s;
}

.hover-card:hover {
  box-shadow: var(--shadow-sm);
}

.hover-card strong {
  color: var(--text-primary);
  font-weight: 600;
}
</style>
