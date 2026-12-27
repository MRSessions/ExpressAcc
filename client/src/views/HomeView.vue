<template>
  <div class="home">
    <section class="hero">
      <div class="hero__copy">
        <h1 class="hero__title">Check out shared devices. Track daily time.</h1>
        <p class="hero__lead">
          A plain checkout board for families, classrooms, and groups. Pick your name, choose an item, and the timer counts down until you put it back.
        </p>

        <div v-if="settingsLoaded" class="hero__actions">
          <template v-if="isSetup">
            <router-link id="hero-open-checkout" to="/checkout" class="btn btn-primary btn-lg">
              Open checkout board
            </router-link>
            <router-link id="hero-open-admin" to="/admin" class="btn btn-secondary btn-lg">
              Manage people &amp; items
            </router-link>
          </template>
          <template v-else>
            <router-link id="hero-start-setup" to="/setup" class="btn btn-primary btn-lg">
              Set up your board
            </router-link>
            <button
              id="hero-load-sample"
              type="button"
              class="btn btn-secondary btn-lg"
              :disabled="loadingSample"
              @click="trySampleBoard"
            >
              {{ loadingSample ? 'Loading sample...' : 'Try with sample data' }}
            </button>
          </template>
        </div>
      </div>

      <aside class="hero__panel card card-pad" aria-label="Board overview">
        <template v-if="isSetup">
          <div class="panel-head">
            <span class="panel-label">Today ({{ todaySetting.name }})</span>
            <span class="tag tag-green">{{ formatAllowance(todaySetting.hours, todaySetting.minutes) }} daily limit</span>
          </div>

          <div class="panel-stats">
            <div class="stat">
              <span class="stat__value">{{ enabledUsers.length }}</span>
              <span class="stat__label">{{ enabledUsers.length === 1 ? 'Person' : 'People' }}</span>
            </div>
            <div class="stat">
              <span class="stat__value">{{ itemsWithStatus.length }}</span>
              <span class="stat__label">{{ itemsWithStatus.length === 1 ? 'Item' : 'Items' }}</span>
            </div>
            <div class="stat">
              <span class="stat__value">{{ activeCheckouts.length }}</span>
              <span class="stat__label">Checked out</span>
            </div>
          </div>

          <div class="panel-divider" />

          <div v-if="activeCheckouts.length > 0" class="active-list">
            <p class="panel-label">Checked out right now</p>
            <div v-for="person in activeCheckouts" :key="person.id" class="active-row">
              <div>
                <div class="active-row__name">{{ person.userName }}</div>
                <div class="active-row__item">{{ person.item.itemName }}</div>
              </div>
              <div class="active-row__time mono" :class="{ 'text-danger': person.timer === 0 && person.item.isTimed }">
                {{ person.item.isTimed ? (person.timer === 0 ? "Time's up" : formatTimer(person.timer)) : 'Untimed' }}
              </div>
            </div>
          </div>
          <p v-else class="panel-empty">
            Everything is checked in right now. Open the checkout board when someone wants to borrow an item.
          </p>
        </template>

        <template v-else>
          <div class="panel-head">
            <span class="panel-label">Example checkout card</span>
            <span class="tag tag-amber">In use</span>
          </div>

          <div class="preview-card">
            <div class="preview-card__top">
              <span class="preview-card__name">Maya</span>
              <span class="preview-card__item">Living Room iPad</span>
            </div>
            <div class="preview-card__timer mono">00:42:15</div>
            <div class="preview-bar" aria-hidden="true">
              <div class="preview-bar__fill" style="width: 70%" />
            </div>
            <div class="preview-card__foot">
              <span>1h daily limit</span>
              <span>Tap to return</span>
            </div>
          </div>

          <p class="panel-note">
            Keep the checkout screen open on a shared tablet or computer. Timers stay synced across every open screen.
          </p>
        </template>
      </aside>
    </section>

    <section class="how-it-works" aria-label="How it works">
      <div class="step">
        <span class="step__num">1</span>
        <div>
          <h2 class="step__title">Add people and items</h2>
          <p class="step__text">
            List who can borrow items and mark which devices count toward daily time.
          </p>
        </div>
      </div>

      <div class="step">
        <span class="step__num">2</span>
        <div>
          <h2 class="step__title">Set daily limits</h2>
          <p class="step__text">
            Choose how much time each person gets per day of the week. Timers reset automatically every morning.
          </p>
        </div>
      </div>

      <div class="step">
        <span class="step__num">3</span>
        <div>
          <h2 class="step__title">Tap to borrow or return</h2>
          <p class="step__text">
            Anyone taps their name, enters an optional PIN, and checks an item out or back in.
          </p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { inject, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import useAppState, { formatTimer, formatAllowance, showToast } from '../composables/GlobalComposable'

const socket = inject('globalSocket')
const router = useRouter()
const {
  isSetup,
  settingsLoaded,
  todaySetting,
  checkoutUsers,
  itemsWithStatus
} = useAppState()

const loadingSample = ref(false)

const enabledUsers = computed(() => checkoutUsers.value.filter((u) => !u.disabled))
const activeCheckouts = computed(() => enabledUsers.value.filter((u) => u.item !== null))

function trySampleBoard() {
  loadingSample.value = true
  socket.emit('loadSampleSetup', () => {
    loadingSample.value = false
    showToast('Sample board loaded. Try tapping a name to check out an item.', 'success')
    router.push('/checkout')
  })
}
</script>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: 52px;
  padding-top: 20px;
}

.hero {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 36px;
  align-items: center;
}

.hero__title {
  margin: 0 0 16px;
  font-size: clamp(2rem, 4vw, 2.85rem);
  line-height: 1.12;
  letter-spacing: -0.025em;
  font-weight: 700;
  color: var(--text);
}

.hero__lead {
  margin: 0 0 28px;
  font-size: 1.08rem;
  line-height: 1.6;
  color: var(--text-secondary);
  max-width: 50ch;
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.hero__panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.panel-label {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}

.panel-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.stat {
  background: var(--surface-subtle);
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
}

.stat__value {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.15;
}

.stat__label {
  font-size: 0.82rem;
  color: var(--text-secondary);
}

.panel-divider {
  height: 1px;
  background: var(--border);
}

.active-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.active-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--amber-soft);
  border: 1px solid var(--amber-border);
}

.active-row__name {
  font-weight: 600;
  font-size: 0.95rem;
}

.active-row__item {
  font-size: 0.84rem;
  color: var(--text-secondary);
}

.active-row__time {
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--amber);
}

.text-danger {
  color: var(--danger);
}

.panel-empty,
.panel-note {
  margin: 0;
  font-size: 0.9rem;
  color: var(--text-secondary);
  line-height: 1.5;
}

/* Example card when unconfigured */
.preview-card {
  padding: 16px;
  border-radius: 12px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.preview-card__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.preview-card__name {
  font-size: 1.1rem;
  font-weight: 700;
}

.preview-card__item {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--amber);
}

.preview-card__timer {
  font-size: 1.75rem;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.preview-bar {
  height: 6px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}

.preview-bar__fill {
  height: 100%;
  background: var(--accent);
  border-radius: 999px;
}

.preview-card__foot {
  display: flex;
  justify-content: space-between;
  font-size: 0.82rem;
  color: var(--text-muted);
}

/* 3-step strip */
.how-it-works {
  border-top: 1px solid var(--border);
  padding-top: 32px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 28px;
}

.step {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}

.step__num {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.step__title {
  margin: 0 0 6px;
  font-size: 1rem;
  font-weight: 700;
}

.step__text {
  margin: 0;
  font-size: 0.92rem;
  color: var(--text-secondary);
  line-height: 1.5;
}

@media (max-width: 820px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .how-it-works {
    grid-template-columns: 1fr;
    gap: 20px;
  }
}
</style>
