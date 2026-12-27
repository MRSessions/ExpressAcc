<template>
  <div class="admin-page">
    <!-- Not set up yet -->
    <div v-if="settingsLoaded && !isSetup" class="card card-pad centered-card">
      <h1>Set up your board first</h1>
      <p class="muted">Create your board before managing people, items, and daily limits.</p>
      <div class="centered-actions">
        <router-link to="/setup" class="btn btn-primary">Go to setup</router-link>
      </div>
    </div>

    <!-- Admin Password Gate -->
    <div v-else-if="needsUnlock" class="card card-pad centered-card">
      <h1>Admin access</h1>
      <p class="muted">Enter your admin password to manage people, items, and settings.</p>
      <form class="unlock-form" @submit.prevent="unlockAdmin">
        <input
          id="admin-password-input"
          v-model="passwordInput"
          type="password"
          class="input"
          placeholder="Admin password"
          autofocus
        />
        <p v-if="unlockError" class="error-text" role="alert">{{ unlockError }}</p>
        <button id="admin-unlock-btn" type="submit" class="btn btn-primary btn-block" :disabled="unlocking">
          {{ unlocking ? 'Checking...' : 'Unlock Admin' }}
        </button>
      </form>
    </div>

    <!-- Main Admin Interface -->
    <template v-else-if="loadedDb">
      <div class="admin-head">
        <div>
          <h1 class="admin-head__title">Manage {{ dbState.settings.applicationName }}</h1>
          <p class="admin-head__sub">
            Monitor live timers, manage people and items, and adjust daily limits.
          </p>
        </div>
        <div class="admin-head__actions">
          <router-link id="admin-open-checkout" to="/checkout" class="btn btn-secondary btn-sm">
            Open checkout board
          </router-link>
          <button
            v-if="publicSettings.hasPassword"
            id="admin-lock-btn"
            type="button"
            class="btn btn-ghost btn-sm"
            @click="lockAdmin"
          >
            Lock
          </button>
        </div>
      </div>

      <!-- Simple 4-tab switcher -->
      <div class="tabs" role="tablist">
        <button
          v-for="tab in TABS"
          :key="tab.id"
          :id="`admin-tab-${tab.id}`"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          class="tab-btn"
          :class="{ 'tab-btn--active': activeTab === tab.id }"
          @click="setTab(tab.id)"
        >
          {{ tab.label }}
          <span v-if="tab.count !== undefined" class="tab-count">{{ tab.count }}</span>
        </button>
      </div>

      <!-- TAB 1: LIVE OVERVIEW -->
      <section v-if="activeTab === 'overview'" class="card card-pad section-stack">
        <div class="section-head">
          <div>
            <h2>Live status</h2>
            <p class="muted">
              {{ activeCount }} checked out right now · {{ todaySetting.name }} limit is
              {{ formatAllowance(todaySetting.hours, todaySetting.minutes) }}
            </p>
          </div>
          <button
            v-if="checkoutUsers.length > 0"
            id="admin-reset-all-timers"
            type="button"
            class="btn btn-secondary btn-sm"
            @click="resetAllTimers"
          >
            Reset all timers
          </button>
        </div>

        <div v-if="checkoutUsers.length === 0" class="empty-inline">
          No people added yet.
          <button type="button" class="link-inline" @click="setTab('people')">Add your first person</button>.
        </div>

        <div v-else class="row-list">
          <div v-for="person in checkoutUsers" :key="person.id" class="live-row">
            <div class="live-row__main">
              <div class="live-row__name">
                {{ person.userName }}
                <span v-if="person.disabled" class="tag tag-neutral">Disabled</span>
              </div>
              <div class="live-row__status">
                <span v-if="person.item" class="tag" :class="person.item.isTimed ? 'tag-amber' : 'tag-green'">
                  Using {{ person.item.itemName }}
                </span>
                <span v-else class="subtle">No item checked out</span>
              </div>
            </div>

            <div class="live-row__timer mono" :class="{ 'text-danger': person.timer === 0 }">
              {{ person.timer === 0 ? "Time's up" : formatTimer(person.timer) }}
            </div>

            <div class="live-row__controls">
              <button
                v-if="person.item"
                :id="`admin-return-${person.id}`"
                type="button"
                class="btn btn-primary btn-sm"
                @click="returnForUser(person)"
              >
                Return item
              </button>
              <button
                :id="`admin-minus15-${person.id}`"
                type="button"
                class="btn btn-secondary btn-sm"
                title="Remove 15 minutes"
                @click="adjustTime(person.id, -900)"
              >
                -15m
              </button>
              <button
                :id="`admin-plus15-${person.id}`"
                type="button"
                class="btn btn-secondary btn-sm"
                title="Add 15 minutes"
                @click="adjustTime(person.id, 900)"
              >
                +15m
              </button>
              <button
                :id="`admin-reset-${person.id}`"
                type="button"
                class="btn btn-ghost btn-sm"
                title="Reset to today's limit"
                @click="resetUserTime(person.id)"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- TAB 2: PEOPLE -->
      <section v-if="activeTab === 'people'" class="card card-pad section-stack">
        <div class="section-head">
          <div>
            <h2>People</h2>
            <p class="muted">Anyone listed here can check out items. PINs are optional.</p>
          </div>
        </div>

        <form class="add-bar" @submit.prevent="addPerson">
          <input
            id="add-person-name"
            v-model="newPerson.userName"
            type="text"
            class="input"
            placeholder="Person's name"
            required
          />
          <input
            id="add-person-pin"
            v-model="newPerson.userPin"
            type="text"
            inputmode="numeric"
            class="input add-bar__pin"
            placeholder="PIN (optional)"
          />
          <button id="add-person-submit" type="submit" class="btn btn-primary">Add person</button>
        </form>

        <div v-if="dbState.users.length === 0" class="empty-inline">
          No people added yet. Use the box above to add someone.
        </div>

        <div v-else class="row-list">
          <div v-for="user in dbState.users" :key="user.id" class="edit-row">
            <template v-if="editingUserId === user.id">
              <div class="edit-row__fields">
                <input
                  v-model="userDraft.userName"
                  type="text"
                  class="input input--sm"
                  placeholder="Name"
                />
                <input
                  v-model="userDraft.userPin"
                  type="text"
                  inputmode="numeric"
                  class="input input--sm add-bar__pin"
                  placeholder="PIN (optional)"
                />
                <label class="check-label">
                  <input v-model="userDraft.disabled" type="checkbox" />
                  Disabled
                </label>
              </div>
              <div class="edit-row__actions">
                <button type="button" class="btn btn-primary btn-sm" @click="saveEditedUser">Save</button>
                <button type="button" class="btn btn-ghost btn-sm" @click="editingUserId = null">Cancel</button>
              </div>
            </template>

            <template v-else>
              <div class="edit-row__info">
                <div class="edit-row__title">
                  {{ user.userName }}
                  <span v-if="user.disabled" class="tag tag-neutral">Disabled</span>
                </div>
                <div class="edit-row__meta">
                  {{ user.userPin ? 'PIN set' : 'No PIN' }}
                </div>
              </div>
              <div class="edit-row__actions">
                <button type="button" class="btn btn-secondary btn-sm" @click="startEditUser(user)">
                  Edit
                </button>
                <button
                  type="button"
                  class="btn btn-danger-soft btn-sm"
                  @click="removeUser(user)"
                >
                  Remove
                </button>
              </div>
            </template>
          </div>
        </div>
      </section>

      <!-- TAB 3: ITEMS -->
      <section v-if="activeTab === 'items'" class="card card-pad section-stack">
        <div class="section-head">
          <div>
            <h2>Items</h2>
            <p class="muted">Devices or activities people can borrow. Only timed items count down daily time.</p>
          </div>
        </div>

        <form class="add-item-form" @submit.prevent="addItem">
          <div class="add-bar">
            <input
              id="add-item-name"
              v-model="newItem.itemName"
              type="text"
              class="input"
              placeholder="Item name (e.g. Living Room iPad)"
              required
            />
            <input
              id="add-item-desc"
              v-model="newItem.description"
              type="text"
              class="input"
              placeholder="Short note (optional)"
            />
            <button id="add-item-submit" type="submit" class="btn btn-primary">Add item</button>
          </div>
          <label class="check-label">
            <input id="add-item-timed" v-model="newItem.isTimed" type="checkbox" />
            Counts toward daily time limit
          </label>
        </form>

        <div v-if="dbState.items.length === 0" class="empty-inline">
          No items added yet. Use the form above to add your first item.
        </div>

        <div v-else class="row-list">
          <div v-for="item in dbState.items" :key="item.id" class="edit-row">
            <template v-if="editingItemId === item.id">
              <div class="edit-row__fields edit-row__fields--wrap">
                <input
                  v-model="itemDraft.itemName"
                  type="text"
                  class="input input--sm"
                  placeholder="Item name"
                />
                <input
                  v-model="itemDraft.description"
                  type="text"
                  class="input input--sm"
                  placeholder="Short note (optional)"
                />
                <label class="check-label">
                  <input v-model="itemDraft.isTimed" type="checkbox" />
                  Timed
                </label>
                <label class="check-label">
                  <input v-model="itemDraft.disabled" type="checkbox" />
                  Disabled
                </label>
              </div>
              <div class="edit-row__actions">
                <button type="button" class="btn btn-primary btn-sm" @click="saveEditedItem">Save</button>
                <button type="button" class="btn btn-ghost btn-sm" @click="editingItemId = null">Cancel</button>
              </div>
            </template>

            <template v-else>
              <div class="edit-row__info">
                <div class="edit-row__title">
                  {{ item.itemName }}
                  <span class="tag" :class="item.isTimed ? 'tag-amber' : 'tag-green'">
                    {{ item.isTimed ? 'Timed' : 'Untimed' }}
                  </span>
                  <span v-if="item.disabled" class="tag tag-neutral">Disabled</span>
                </div>
                <div v-if="item.description" class="edit-row__meta">
                  {{ item.description }}
                </div>
              </div>
              <div class="edit-row__actions">
                <button type="button" class="btn btn-secondary btn-sm" @click="startEditItem(item)">
                  Edit
                </button>
                <button
                  type="button"
                  class="btn btn-danger-soft btn-sm"
                  @click="removeItem(item)"
                >
                  Remove
                </button>
              </div>
            </template>
          </div>
        </div>
      </section>

      <!-- TAB 4: SETTINGS -->
      <section v-if="activeTab === 'settings'" class="settings-stack">
        <div class="card card-pad section-stack">
          <div class="section-head">
            <div>
              <h2>Board settings &amp; daily time limits</h2>
              <p class="muted">Set how much timed device use each person gets per day of the week.</p>
            </div>
          </div>

          <div class="settings-grid">
            <div class="field">
              <label class="field-label" for="settings-app-name">Board name</label>
              <input
                id="settings-app-name"
                v-model="dbState.settings.applicationName"
                type="text"
                class="input"
              />
            </div>

            <div class="field">
              <label class="field-label" for="settings-password">Admin password (optional)</label>
              <input
                id="settings-password"
                v-model="dbState.settings.password"
                type="text"
                class="input"
                placeholder="Leave blank for no password"
              />
            </div>
          </div>

          <div class="schedule-block">
            <div class="schedule-head">
              <span class="field-label">Daily time limits</span>
              <div class="schedule-quick">
                <button type="button" class="btn btn-ghost btn-sm" @click="copyMondayToWeekdays">
                  Copy Mon to Mon–Fri
                </button>
                <button type="button" class="btn btn-ghost btn-sm" @click="copyMondayToAll">
                  Copy Mon to all days
                </button>
              </div>
            </div>

            <div class="schedule-rows">
              <div
                v-for="day in dbState.settings.timeSettings"
                :key="day.name"
                class="schedule-row"
              >
                <span class="schedule-row__day">{{ day.name }}</span>
                <div class="schedule-row__inputs">
                  <label class="unit-field">
                    <input
                      v-model.number="day.hours"
                      type="number"
                      min="0"
                      max="24"
                      class="input input--sm input--num"
                    />
                    <span>hr</span>
                  </label>
                  <label class="unit-field">
                    <input
                      v-model.number="day.minutes"
                      type="number"
                      min="0"
                      max="59"
                      class="input input--sm input--num"
                    />
                    <span>min</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div class="settings-save-row">
            <button
              id="settings-save-btn"
              type="button"
              class="btn btn-primary"
              :disabled="savingSettings"
              @click="saveSettings"
            >
              {{ savingSettings ? 'Saving...' : 'Save settings' }}
            </button>
          </div>
        </div>

        <div class="card card-pad section-stack">
          <div class="section-head">
            <div>
              <h2>Kiosk &amp; board tools</h2>
              <p class="muted">Refresh other open screens or reset your board data.</p>
            </div>
          </div>

          <div class="tools-row">
            <button id="settings-reload-clients" type="button" class="btn btn-secondary" @click="reloadClients">
              Reload connected screens
            </button>
            <button id="settings-load-sample" type="button" class="btn btn-secondary" @click="confirmSample">
              Load sample data
            </button>
            <button
              v-if="!confirmingReset"
              id="settings-reset-board"
              type="button"
              class="btn btn-danger-soft"
              @click="confirmingReset = true"
            >
              Reset board
            </button>
            <div v-else class="confirm-inline">
              <span class="muted">Erase all people, items, and settings?</span>
              <button id="settings-confirm-reset" type="button" class="btn btn-danger btn-sm" @click="resetBoard">
                Yes, reset
              </button>
              <button type="button" class="btn btn-ghost btn-sm" @click="confirmingReset = false">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import { inject, reactive, ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import useAppState, {
  createId,
  formatTimer,
  formatAllowance,
  showToast
} from '../composables/GlobalComposable'

const socket = inject('globalSocket')
const route = useRoute()
const router = useRouter()

const {
  publicSettings,
  settingsLoaded,
  isSetup,
  todaySetting,
  checkoutUsers
} = useAppState()

const unlocked = ref(sessionStorage.getItem('expressacc_admin_unlocked') === '1')
const passwordInput = ref('')
const unlocking = ref(false)
const unlockError = ref('')

const needsUnlock = computed(() =>
  settingsLoaded.value && isSetup.value && publicSettings.value.hasPassword && !unlocked.value
)

const loadedDb = ref(false)
const dbState = reactive({
  settings: {
    applicationName: 'ExpressAcc',
    password: '',
    timeSettings: []
  },
  users: [],
  items: []
})

const validTabs = ['overview', 'people', 'items', 'settings']
const activeTab = ref(validTabs.includes(route.query.tab) ? route.query.tab : 'overview')

watch(
  () => route.query.tab,
  (tab) => {
    if (validTabs.includes(tab)) activeTab.value = tab
  }
)

function setTab(tab) {
  activeTab.value = tab
  router.replace({ path: '/admin', query: tab === 'overview' ? {} : { tab } })
}

const activeCount = computed(() => checkoutUsers.value.filter((u) => u.item !== null).length)

const TABS = computed(() => [
  { id: 'overview', label: 'Overview', count: activeCount.value > 0 ? activeCount.value : undefined },
  { id: 'people', label: 'People', count: dbState.users.length },
  { id: 'items', label: 'Items', count: dbState.items.length },
  { id: 'settings', label: 'Settings' }
])

function fetchDb() {
  socket.emit('getAllAdminSetupFromDb', (res) => {
    if (!res) return
    dbState.settings = {
      applicationName: res.adminSettings?.applicationName || 'ExpressAcc',
      password: res.adminSettings?.password || '',
      timeSettings: Array.isArray(res.adminSettings?.timeSettings)
        ? res.adminSettings.timeSettings.map((d) => ({ ...d }))
        : []
    }
    dbState.users = Array.isArray(res.users) ? res.users.map((u) => ({ ...u })) : []
    dbState.items = Array.isArray(res.items) ? res.items.map((i) => ({ ...i })) : []
    loadedDb.value = true
  })
}

function onUsersChanged(users) {
  if (Array.isArray(users)) dbState.users = users.map((u) => ({ ...u }))
}

function onItemsChanged(items) {
  if (Array.isArray(items)) dbState.items = items.map((i) => ({ ...i }))
}

function onSettingsChanged(settings) {
  if (settings) {
    dbState.settings = {
      applicationName: settings.applicationName || 'ExpressAcc',
      password: settings.password || '',
      timeSettings: Array.isArray(settings.timeSettings)
        ? settings.timeSettings.map((d) => ({ ...d }))
        : []
    }
  }
}

onMounted(() => {
  socket.on('usersChanged', onUsersChanged)
  socket.on('itemsChanged', onItemsChanged)
  socket.on('settingsChanged', onSettingsChanged)
  if (!needsUnlock.value) {
    fetchDb()
  }
})

onBeforeUnmount(() => {
  socket.off('usersChanged', onUsersChanged)
  socket.off('itemsChanged', onItemsChanged)
  socket.off('settingsChanged', onSettingsChanged)
})

watch(needsUnlock, (locked) => {
  if (!locked && !loadedDb.value) {
    fetchDb()
  }
})

function unlockAdmin() {
  unlocking.value = true
  unlockError.value = ''
  socket.emit('checkAdminPassword', passwordInput.value, (ok) => {
    unlocking.value = false
    if (ok) {
      unlocked.value = true
      passwordInput.value = ''
      sessionStorage.setItem('expressacc_admin_unlocked', '1')
      fetchDb()
    } else {
      unlockError.value = 'Incorrect password. Try again.'
    }
  })
}

function lockAdmin() {
  unlocked.value = false
  sessionStorage.removeItem('expressacc_admin_unlocked')
}

// Overview actions
function returnForUser(person) {
  socket.emit('checkInItem', person.associationId || person.id, (res) => {
    if (res?.ok) {
      showToast(`Returned ${person.item.itemName} for ${person.userName}.`, 'success')
    }
  })
}

function adjustTime(userId, deltaSeconds) {
  socket.emit('adjustUserTime', { userId, deltaSeconds }, (res) => {
    if (res?.ok) {
      const label = deltaSeconds > 0 ? 'Added 15 minutes.' : 'Removed 15 minutes.'
      showToast(label, 'success')
    }
  })
}

function resetUserTime(userId) {
  socket.emit('adjustUserTime', { userId, resetToToday: true }, (res) => {
    if (res?.ok) showToast("Timer reset to today's limit.", 'success')
  })
}

function resetAllTimers() {
  for (const person of checkoutUsers.value) {
    socket.emit('adjustUserTime', { userId: person.id, resetToToday: true })
  }
  showToast("Reset all timers to today's limit.", 'success')
}

// People management
const newPerson = reactive({ userName: '', userPin: '' })
const editingUserId = ref(null)
const userDraft = reactive({ id: '', userName: '', userPin: '', disabled: false })

function addPerson() {
  const name = newPerson.userName.trim()
  if (!name) return
  const nextUsers = [
    ...dbState.users,
    {
      id: createId('user'),
      userName: name,
      userPin: newPerson.userPin.trim(),
      disabled: false
    }
  ]
  socket.emit('createUsers', nextUsers, () => {
    newPerson.userName = ''
    newPerson.userPin = ''
    showToast(`Added ${name}.`, 'success')
  })
}

function startEditUser(user) {
  editingUserId.value = user.id
  userDraft.id = user.id
  userDraft.userName = user.userName
  userDraft.userPin = user.userPin || ''
  userDraft.disabled = Boolean(user.disabled)
}

function saveEditedUser() {
  const name = userDraft.userName.trim()
  if (!name) return
  const nextUsers = dbState.users.map((u) =>
    u.id === userDraft.id
      ? { ...u, userName: name, userPin: userDraft.userPin.trim(), disabled: userDraft.disabled }
      : u
  )
  socket.emit('createUsers', nextUsers, () => {
    editingUserId.value = null
    showToast(`Saved ${name}.`, 'success')
  })
}

function removeUser(user) {
  socket.emit('deleteUserById', user.id, () => {
    showToast(`Removed ${user.userName}.`)
  })
}

// Items management
const newItem = reactive({ itemName: '', description: '', isTimed: true })
const editingItemId = ref(null)
const itemDraft = reactive({ id: '', itemName: '', description: '', isTimed: true, disabled: false })

function addItem() {
  const name = newItem.itemName.trim()
  if (!name) return
  const nextItems = [
    ...dbState.items,
    {
      id: createId('item'),
      itemName: name,
      description: newItem.description.trim(),
      isTimed: Boolean(newItem.isTimed),
      disabled: false
    }
  ]
  socket.emit('createItems', nextItems, () => {
    newItem.itemName = ''
    newItem.description = ''
    newItem.isTimed = true
    showToast(`Added ${name}.`, 'success')
  })
}

function startEditItem(item) {
  editingItemId.value = item.id
  itemDraft.id = item.id
  itemDraft.itemName = item.itemName
  itemDraft.description = item.description || ''
  itemDraft.isTimed = Boolean(item.isTimed)
  itemDraft.disabled = Boolean(item.disabled)
}

function saveEditedItem() {
  const name = itemDraft.itemName.trim()
  if (!name) return
  const nextItems = dbState.items.map((i) =>
    i.id === itemDraft.id
      ? {
          ...i,
          itemName: name,
          description: itemDraft.description.trim(),
          isTimed: Boolean(itemDraft.isTimed),
          disabled: Boolean(itemDraft.disabled)
        }
      : i
  )
  socket.emit('createItems', nextItems, () => {
    editingItemId.value = null
    showToast(`Saved ${name}.`, 'success')
  })
}

function removeItem(item) {
  socket.emit('deleteItemById', item.id, () => {
    showToast(`Removed ${item.itemName}.`)
  })
}

// Settings management
const savingSettings = ref(false)
const confirmingReset = ref(false)

function copyMondayToWeekdays() {
  const mon = dbState.settings.timeSettings.find((d) => d.name === 'Monday')
  if (!mon) return
  const weekdays = new Set(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'])
  for (const day of dbState.settings.timeSettings) {
    if (weekdays.has(day.name)) {
      day.hours = mon.hours
      day.minutes = mon.minutes
    }
  }
}

function copyMondayToAll() {
  const mon = dbState.settings.timeSettings.find((d) => d.name === 'Monday')
  if (!mon) return
  for (const day of dbState.settings.timeSettings) {
    day.hours = mon.hours
    day.minutes = mon.minutes
  }
}

function saveSettings() {
  savingSettings.value = true
  socket.emit(
    'updateAdminSettings',
    {
      applicationName: dbState.settings.applicationName,
      password: dbState.settings.password,
      timeSettings: dbState.settings.timeSettings
    },
    () => {
      savingSettings.value = false
      if (dbState.settings.password) {
        sessionStorage.setItem('expressacc_admin_unlocked', '1')
      }
      showToast('Settings saved.', 'success')
    }
  )
}

function reloadClients() {
  socket.emit('reloadApp', () => {
    showToast('Reload signal sent to all open screens.')
  })
}

function confirmSample() {
  socket.emit('loadSampleSetup', () => {
    fetchDb()
    showToast('Loaded sample people, items, and daily limits.', 'success')
  })
}

function resetBoard() {
  socket.emit('resetAllData', () => {
    confirmingReset.value = false
    sessionStorage.removeItem('expressacc_admin_unlocked')
    showToast('Board reset.')
    router.push('/')
  })
}
</script>

<style scoped>
.admin-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.centered-card {
  max-width: 440px;
  margin: 24px auto;
  text-align: center;
}

.centered-card h1 {
  margin: 0 0 8px;
  font-size: 1.4rem;
}

.centered-card p {
  margin: 0 0 20px;
}

.centered-actions {
  display: flex;
  justify-content: center;
}

.unlock-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.error-text {
  margin: 0;
  color: var(--danger);
  font-size: 0.88rem;
  font-weight: 600;
}

.admin-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.admin-head__title {
  margin: 0 0 4px;
  font-size: 1.7rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.admin-head__sub {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.95rem;
}

.admin-head__actions {
  display: flex;
  gap: 8px;
}

/* Tabs */
.tabs {
  display: flex;
  gap: 6px;
  border-bottom: 1px solid var(--border);
  overflow-x: auto;
  padding-bottom: 10px;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 15px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  font-weight: 600;
  font-size: 0.93rem;
  color: var(--text-secondary);
  white-space: nowrap;
}

.tab-btn:hover {
  background: var(--surface-subtle);
  color: var(--text);
}

.tab-btn--active {
  background: var(--surface);
  border-color: var(--border-strong);
  color: var(--text);
  box-shadow: var(--shadow-sm);
}

.tab-count {
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--surface-subtle);
  font-size: 0.78rem;
  color: var(--text-secondary);
}

.section-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.settings-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.section-head h2 {
  margin: 0 0 3px;
  font-size: 1.15rem;
  font-weight: 700;
}

.section-head p {
  margin: 0;
  font-size: 0.9rem;
}

.empty-inline {
  padding: 20px;
  border-radius: 10px;
  background: var(--surface-subtle);
  color: var(--text-secondary);
  text-align: center;
  font-size: 0.94rem;
}

.link-inline {
  background: none;
  border: none;
  padding: 0;
  color: var(--accent);
  font-weight: 600;
  text-decoration: underline;
}

/* Rows */
.row-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.live-row {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 16px;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-hover);
}

.live-row__main {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.live-row__name {
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
}

.live-row__timer {
  font-size: 1.15rem;
  font-weight: 600;
}

.live-row__controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}

.text-danger {
  color: var(--danger);
}

/* Add bars */
.add-item-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 12px;
  background: var(--surface-subtle);
}

.add-bar {
  display: flex;
  gap: 10px;
  align-items: center;
}

.add-bar__pin {
  max-width: 160px;
}

.edit-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
}

.edit-row__info {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.edit-row__title {
  font-weight: 600;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.edit-row__meta {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.edit-row__fields {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
}

.edit-row__fields--wrap {
  flex-wrap: wrap;
}

.edit-row__actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

/* Settings */
.settings-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.schedule-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.schedule-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.schedule-quick {
  display: flex;
  gap: 6px;
}

.schedule-rows {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
}

.schedule-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}

.schedule-row:last-child {
  border-bottom: none;
}

.schedule-row__day {
  font-weight: 600;
  font-size: 0.94rem;
}

.schedule-row__inputs {
  display: flex;
  gap: 12px;
}

.unit-field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.88rem;
  color: var(--text-secondary);
}

.settings-save-row {
  display: flex;
  justify-content: flex-start;
}

.tools-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.confirm-inline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 720px) {
  .live-row {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .live-row__controls {
    justify-content: flex-start;
  }

  .add-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .add-bar__pin {
    max-width: none;
  }

  .edit-row {
    flex-direction: column;
    align-items: stretch;
  }

  .edit-row__fields {
    flex-direction: column;
    align-items: stretch;
  }

  .settings-grid {
    grid-template-columns: 1fr;
  }
}
</style>