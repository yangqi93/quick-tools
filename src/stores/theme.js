import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useThemeStore = defineStore('theme', () => {
  const theme = ref('light') // 'light' | 'dark'

  const isDark = computed(() => theme.value === 'dark')

  function init() {
    const saved = localStorage.getItem('qt-theme')
    if (saved === 'dark' || saved === 'light') {
      theme.value = saved
    } else {
      // 默认跟随系统
      theme.value = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
  }

  function toggle() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    localStorage.setItem('qt-theme', theme.value)
  }

  return { theme, isDark, init, toggle }
})
