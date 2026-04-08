import { createApp, watch } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/main.css'
import { useThemeStore } from './stores/theme'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.use(router)
app.mount('#app')

// 初始化主题并监听变化
const themeStore = useThemeStore()
themeStore.init()
watch(() => themeStore.isDark, (dark) => {
  document.documentElement.classList.toggle('dark', dark)
}, { immediate: true })
