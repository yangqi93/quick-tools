<template>
  <div :class="['app', themeStore.theme]">
    <AppLayout>
      <RouterView />
    </AppLayout>
    <!-- 全局 Toast -->
    <Teleport to="body">
      <div class="toast-container" v-if="toasts.length">
        <TransitionGroup name="toast">
          <div
            v-for="t in toasts"
            :key="t.id"
            :class="['toast-item', `toast-${t.type}`]"
          >{{ t.msg }}</div>
        </TransitionGroup>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import AppLayout from '@/layouts/AppLayout.vue'
import { useThemeStore } from '@/stores/theme'
import { useToast } from '@/composables/useToast'

const themeStore = useThemeStore()
const { toasts } = useToast()

// 立即初始化，不要等 onMounted
themeStore.init()
</script>
