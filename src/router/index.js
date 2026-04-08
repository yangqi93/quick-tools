import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue')
  },
  {
    path: '/json',
    name: 'json',
    component: () => import('@/views/JsonView.vue')
  },
  {
    path: '/timestamp',
    name: 'timestamp',
    component: () => import('@/views/TimestampView.vue')
  },
  {
    path: '/url',
    name: 'url',
    component: () => import('@/views/UrlView.vue')
  },
  {
    path: '/base64',
    name: 'base64',
    component: () => import('@/views/Base64View.vue')
  },
  {
    path: '/diff',
    name: 'diff',
    component: () => import('@/views/DiffView.vue')
  },
  {
    path: '/regex',
    name: 'regex',
    component: () => import('@/views/RegexView.vue')
  },
  {
    path: '/ai',
    name: 'ai',
    component: () => import('@/views/AiView.vue')
  }
]

export default createRouter({
  history: createWebHashHistory(),
  routes
})
