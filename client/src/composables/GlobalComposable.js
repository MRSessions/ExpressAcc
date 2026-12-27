import { reactive, ref, computed } from 'vue'

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const publicSettings = ref({
  isSetup: false,
  applicationName: 'ExpressAcc',
  hasPassword: false,
  timeSettings: []
})

const settingsLoaded = ref(false)
const checkoutUsers = ref([])
const itemsWithStatus = ref([])
const connected = ref(false)

const toast = reactive({
  visible: false,
  message: '',
  tone: 'default'
})

let toastTimer = null
let listenersBound = false

export function showToast(message, tone = 'default') {
  toast.message = message
  toast.tone = tone
  toast.visible = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.visible = false
  }, 3200)
}

export function hideToast() {
  toast.visible = false
}

export function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function formatTimer(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

export function formatAllowance(hours, minutes) {
  const h = Number(hours) || 0
  const m = Number(minutes) || 0
  if (h === 0 && m === 0) return '0m'
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

export function getTodayName() {
  return DAYS_OF_WEEK[new Date().getDay()]
}

export default function useAppState() {
  const isSetup = computed(() => Boolean(publicSettings.value.isSetup))
  const appName = computed(() => publicSettings.value.applicationName || 'ExpressAcc')
  const todaySetting = computed(() => {
    const today = getTodayName()
    return (publicSettings.value.timeSettings || []).find((d) => d.name === today) || {
      name: today,
      hours: 0,
      minutes: 0
    }
  })

  function syncAll(socket) {
    socket.emit('getPublicSettings', (res) => {
      if (res) {
        publicSettings.value = res
        document.title = res.applicationName || 'ExpressAcc'
      }
      settingsLoaded.value = true
    })
    socket.emit('getUserItemsAndTime', (res) => {
      if (Array.isArray(res)) checkoutUsers.value = res
    })
    socket.emit('getItemsWithStatus', (res) => {
      if (Array.isArray(res)) itemsWithStatus.value = res
    })
  }

  function initSocketListeners(socket) {
    if (listenersBound) return
    listenersBound = true

    connected.value = socket.connected

    socket.on('connect', () => {
      connected.value = true
      syncAll(socket)
    })

    socket.on('disconnect', () => {
      connected.value = false
    })

    socket.on('publicSettingsChanged', (settings) => {
      if (settings) {
        publicSettings.value = settings
        document.title = settings.applicationName || 'ExpressAcc'
      }
      settingsLoaded.value = true
    })

    socket.on('updateCheckout', (users) => {
      if (Array.isArray(users)) checkoutUsers.value = users
    })

    socket.on('itemsStatusChanged', (items) => {
      if (Array.isArray(items)) itemsWithStatus.value = items
    })

    socket.on('reloadApp', () => {
      window.location.reload()
    })

    syncAll(socket)
  }

  return {
    publicSettings,
    settingsLoaded,
    isSetup,
    appName,
    todaySetting,
    checkoutUsers,
    itemsWithStatus,
    connected,
    toast,
    syncAll,
    initSocketListeners,
    showToast,
    hideToast
  }
}