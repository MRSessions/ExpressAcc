<template>
  <div class="page-shell">
    <AppHeader />

    <main class="page-main">
      <router-view />
    </main>

    <div
      v-if="toast.visible"
      class="toast"
      :class="{
        'toast--success': toast.tone === 'success',
        'toast--error': toast.tone === 'error'
      }"
      role="status"
    >
      <span>{{ toast.message }}</span>
      <button type="button" class="toast-close" aria-label="Dismiss" @click="hideToast">
        ×
      </button>
    </div>
  </div>
</template>

<script setup>
import { inject, onMounted } from 'vue'
import AppHeader from './components/AppHeader.vue'
import useAppState from './composables/GlobalComposable'

const socket = inject('globalSocket')
const { initSocketListeners, toast, hideToast } = useAppState()

onMounted(() => {
  initSocketListeners(socket)
})
</script>