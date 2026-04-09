<template>
  <div class="app-layout">
    <!-- 侧边栏 -->
    <aside class="sidebar">
      <RouterLink to="/" class="sidebar-logo">
        <div class="sidebar-logo-icon">Q</div>
        <div class="sidebar-logo-text">Quick<span>Tools</span></div>
      </RouterLink>

      <div class="sidebar-scroll">
        <!-- 常用工具 -->
        <div class="sidebar-section">
          <div class="sidebar-section-label">常用工具</div>
          <RouterLink
            v-for="item in mainTools"
            :key="item.name"
            :to="item.path"
            class="nav-item"
            :class="{ active: isActive(item.path) }"
          >
            <span class="nav-icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.label }}</span>
            <span v-if="item.badge" class="nav-badge">{{ item.badge }}</span>
          </RouterLink>
        </div>

        <!-- 文本处理 -->
        <div class="sidebar-section">
          <div class="sidebar-section-label">文本处理</div>
          <RouterLink
            v-for="item in textTools"
            :key="item.name"
            :to="item.path"
            class="nav-item"
            :class="{ active: isActive(item.path) }"
          >
            <span class="nav-icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.label }}</span>
            <span v-if="item.badge" class="nav-badge">{{ item.badge }}</span>
          </RouterLink>
        </div>

        <!-- 收藏 -->
        <div class="sidebar-section">
          <div class="sidebar-section-label">⭐ 收藏</div>
          <div v-if="favorites.length === 0" class="fav-empty">
            还没有收藏工具<br />点击工具卡片上的 ⭐ 收藏
          </div>
          <RouterLink
            v-for="item in favorites"
            :key="'fav-' + item.name"
            :to="item.path"
            class="nav-item"
            :class="{ active: isActive(item.path) }"
          >
            <span class="nav-icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.label }}</span>
          </RouterLink>
        </div>
      </div>

      <div class="sidebar-footer">
        <button class="theme-toggle" @click="themeStore.toggle()" :title="themeStore.isDark ? '切换亮色主题' : '切换暗色主题'">
          <span>{{ themeStore.isDark ? '☀️' : '🌙' }} 主题</span>
          <div class="theme-icons">
            <div class="theme-icon" :class="{ active: !themeStore.isDark }" title="浅色模式">☀️</div>
            <div class="theme-icon" :class="{ active: themeStore.isDark }" title="深色模式">🌙</div>
          </div>
        </button>
      </div>
    </aside>

    <!-- 主内容 -->
    <main class="main-content">
      <slot />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useThemeStore } from '@/stores/theme'

const route = useRoute()
const themeStore = useThemeStore()

const mainTools = [
  { path: '/', name: 'home', icon: '🏠', label: '首页' },
  { path: '/json', name: 'json', icon: '{ }', label: 'JSON 格式化', badge: 'HOT' },
  { path: '/timestamp', name: 'timestamp', icon: '⏰', label: '时间戳转换' },
  { path: '/url', name: 'url', icon: '🔗', label: 'URL 编解码' },
  { path: '/base64', name: 'base64', icon: '📦', label: 'Base64' }
]

const textTools = [
  { path: '/diff', name: 'diff', icon: '📝', label: '文本 Diff' },
  { path: '/regex', name: 'regex', icon: '🧪', label: '正则测试' },
  { path: '/ai', name: 'ai', icon: '🤖', label: 'AI 增强', badge: 'NEW' }
]

// TODO: 后续接入收藏功能
const favorites = computed(() => [])

function isActive(path) {
  return path === '/' ? route.path === '/' : route.path.startsWith(path)
}
</script>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  background: var(--bg);
  transition: background 0.25s;
}

.sidebar {
  width: var(--sidebar-w);
  background: var(--bg-card);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 100;
  transition: background 0.25s, border-color 0.25s;
  backdrop-filter: blur(12px);
}

/* Logo */
.sidebar-logo {
  padding: 20px 20px 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid var(--border);
  text-decoration: none;
  cursor: pointer;
  transition: background 0.15s;
}
.sidebar-logo:hover { background: var(--bg-hover); }

.sidebar-logo-icon {
  width: 32px;
  height: 32px;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 16px;
  font-weight: 700;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.35);
  transition: transform 0.2s;
}
.sidebar-logo:hover .sidebar-logo-icon {
  transform: rotate(-5deg) scale(1.05);
}

.sidebar-logo-text {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.3px;
}
.sidebar-logo-text span { color: var(--accent); }

/* 导航区域 */
.sidebar-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

.sidebar-section {
  padding: 0 12px;
  margin-bottom: 4px;
}

.sidebar-section-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.6px;
  padding: 8px 8px 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  position: relative;
}

.nav-item:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.nav-item.active {
  background: var(--accent-light);
  color: var(--accent);
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 60%;
  background: var(--accent);
  border-radius: 0 2px 2px 0;
}

.nav-icon {
  font-size: 16px;
  width: 20px;
  text-align: center;
  flex-shrink: 0;
}

.nav-label { flex: 1; }

.nav-badge {
  margin-left: auto;
  font-size: 10px;
  background: var(--accent);
  color: white;
  padding: 1px 6px;
  border-radius: 10px;
  font-weight: 600;
}

/* 收藏 */
.fav-empty {
  padding: 8px 10px;
  color: var(--text-muted);
  font-size: 12.5px;
  line-height: 1.5;
}

/* Footer */
.sidebar-footer {
  padding: 12px;
  border-top: 1px solid var(--border);
}

.theme-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-secondary);
  background: none;
  border: none;
  width: 100%;
  transition: all 0.15s;
  font-family: inherit;
}

.theme-toggle:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.theme-icons {
  display: flex;
  gap: 4px;
}

.theme-icon {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  transition: all 0.2s;
}

.theme-icon.active {
  background: var(--accent-light);
  color: var(--accent);
  transform: scale(1.1);
}

.theme-icon:not(.active) {
  opacity: 0.4;
}

.main-content {
  margin-left: var(--sidebar-w);
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  padding: 12px 0 0 8px;
  background: var(--bg-secondary);
}
</style>
