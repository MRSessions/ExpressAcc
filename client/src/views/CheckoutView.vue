<template>
  <div class="checkout-page">
    <div class="checkout-head">
      <div>
        <h1 class="checkout-head__title">Checkout board</h1>
        <p class="checkout-head__sub">
          Tap your name to check out an item or return what you're using.
        </p>
      </div>
      <div class="checkout-head__meta">
        <span class="tag tag-neutral">
          {{ todaySetting.name }} limit: {{ formatAllowance(todaySetting.hours, todaySetting.minutes) }}
        </span>
      </div>
    </div>

    <div v-if="settingsLoaded && !isSetup" class="card card-pad empty-state">
      <h2>This board isn't set up yet</h2>
      <p class="muted">Set up your board or load sample data to try checking out items.</p>
      <div class="empty-state__actions">
        <router-link id="checkout-go-setup" to="/setup" class="btn btn-primary">Set up board</router-link>
        <button id="checkout-load-sample" type="button" class="btn btn-secondary" @click="loadSample">
          Try with sample data
        </button>
      </div>
    </div>

    <div v-else-if="enabledUsers.length === 0" class="card card-pad empty-state">
      <h2>No people added yet</h2>
      <p class="muted">Add at least one person and one item in Admin to start using the checkout board.</p>
      <div class="empty-state__actions">
        <router-link id="checkout-add-people" :to="{ path: '/admin', query: { tab: 'people' } }" class="btn btn-primary">
          Add people in Admin
        </router-link>
      </div>
    </div>

    <div v-else class="person-grid">
      <button
        v-for="person in enabledUsers"
        :key="person.id"
        :id="`person-card-${person.id}`"
        type="button"
        class="person-card"
        :class="{
          'person-card--active': Boolean(person.item),
          'person-card--expired': person.timer === 0 && (!person.item || person.item.isTimed)
        }"
        @click="openPerson(person.id)"
      >
        <div class="person-card__top">
          <span class="person-card__name">{{ person.userName }}</span>
          <span v-if="person.hasPin" class="pin-badge" title="PIN protected">PIN</span>
        </div>

        <div class="person-card__status">
          <span v-if="person.item" class="tag" :class="person.item.isTimed ? 'tag-amber' : 'tag-green'">
            Using {{ person.item.itemName }}
          </span>
          <span v-else class="status-idle">Ready to check out</span>
        </div>

        <div class="person-card__clock mono" :class="{ 'person-card__clock--empty': person.timer === 0 }">
          {{ person.timer === 0 ? "Time's up" : formatTimer(person.timer) }}
        </div>

        <div class="progress-track" aria-hidden="true">
          <div
            class="progress-fill"
            :class="{
              'progress-fill--amber': Boolean(person.item?.isTimed) && person.timer > 0,
              'progress-fill--empty': person.timer === 0
            }"
            :style="{ width: progressPercent(person) + '%' }"
          />
        </div>

        <div class="person-card__footer">
          <span>{{ person.item ? 'Tap to return' : 'Tap to check out' }}</span>
          <span aria-hidden="true">→</span>
        </div>
      </button>
    </div>

    <!-- Clean modal for selected person -->
    <div
      v-if="selectedPerson"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      @click.self="closeModal"
    >
      <div class="modal-panel">
        <PersonActionPanel
          :person="selectedPerson"
          @close="closeModal"
          @done="closeModal"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { inject, ref, computed } from 'vue'
import PersonActionPanel from '../components/PersonActionPanel.vue'
import useAppState, { formatTimer, formatAllowance, showToast } from '../composables/GlobalComposable'

const socket = inject('globalSocket')
const { isSetup, settingsLoaded, todaySetting, checkoutUsers } = useAppState()

const selectedPersonId = ref(null)

const enabledUsers = computed(() => checkoutUsers.value.filter((u) => !u.disabled))

const selectedPerson = computed(() => {
  if (!selectedPersonId.value) return null
  return enabledUsers.value.find((u) => u.id === selectedPersonId.value) || null
})

function openPerson(id) {
  selectedPersonId.value = id
}

function closeModal() {
  selectedPersonId.value = null
}

function progressPercent(person) {
  if (!person.dailyLimit || person.dailyLimit <= 0) {
    return person.timer > 0 ? 100 : 0
  }
  return Math.max(0, Math.min(100, Math.round((person.timer / person.dailyLimit) * 100)))
}

function loadSample() {
  socket.emit('loadSampleSetup', () => {
    showToast('Sample board loaded.', 'success')
  })
}
</script>

<style scoped>
.checkout-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.checkout-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.checkout-head__title {
  margin: 0 0 4px;
  font-size: 1.7rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.checkout-head__sub {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.96rem;
}

.empty-state {
  text-align: center;
  max-width: 480px;
  margin: 24px auto;
}

.empty-state h2 {
  margin: 0 0 8px;
  font-size: 1.25rem;
}

.empty-state p {
  margin: 0 0 20px;
}

.empty-state__actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
}

.person-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
}

.person-card {
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 20px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: transform 0.12s ease, border-color 0.14s ease, box-shadow 0.14s ease;
}

.person-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-md);
}

.person-card--active {
  border-color: var(--amber-border);
  background: linear-gradient(180deg, #fffcf7 0%, #ffffff 42%);
}

.person-card--expired {
  border-color: var(--danger-border);
}

.person-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
}

.person-card__name {
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.2;
  color: var(--text);
}

.pin-badge {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  background: var(--surface-subtle);
  padding: 2px 7px;
  border-radius: 5px;
}

.person-card__status {
  min-height: 26px;
  display: flex;
  align-items: center;
}

.status-idle {
  font-size: 0.88rem;
  color: var(--text-secondary);
}

.person-card__clock {
  font-size: 2rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.1;
  color: var(--text);
}

.person-card__clock--empty {
  color: var(--danger);
  font-size: 1.55rem;
}

.progress-track {
  height: 6px;
  border-radius: 999px;
  background: var(--surface-subtle);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--accent);
  transition: width 0.35s ease;
}

.progress-fill--amber {
  background: var(--amber);
}

.progress-fill--empty {
  background: var(--danger);
}

.person-card__footer {
  margin-top: 2px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--accent);
}
</style>
