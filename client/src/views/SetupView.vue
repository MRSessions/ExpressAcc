<template>
  <div class="setup-wrap">
    <div class="card card-pad">
      <h1 class="setup__title">Set up your checkout board</h1>
      <p class="setup__sub">
        Give your board a name and pick default daily time limits. You can change any of this later in Admin.
      </p>

      <form class="setup-form" @submit.prevent="saveSetup">
        <div class="field">
          <label class="field-label" for="setup-app-name">Board name</label>
          <input
            id="setup-app-name"
            v-model="form.applicationName"
            type="text"
            class="input"
            placeholder="e.g. Family Checkout, Room 204"
            required
          />
        </div>

        <div class="time-pair">
          <div class="field">
            <label class="field-label">Weekday daily limit (Mon–Fri)</label>
            <div class="time-inputs">
              <label class="time-unit">
                <input
                  id="setup-weekday-hours"
                  v-model.number="form.weekdayHours"
                  type="number"
                  min="0"
                  max="24"
                  class="input input--num"
                />
                <span>hr</span>
              </label>
              <label class="time-unit">
                <input
                  id="setup-weekday-minutes"
                  v-model.number="form.weekdayMinutes"
                  type="number"
                  min="0"
                  max="59"
                  class="input input--num"
                />
                <span>min</span>
              </label>
            </div>
          </div>

          <div class="field">
            <label class="field-label">Weekend daily limit (Sat–Sun)</label>
            <div class="time-inputs">
              <label class="time-unit">
                <input
                  id="setup-weekend-hours"
                  v-model.number="form.weekendHours"
                  type="number"
                  min="0"
                  max="24"
                  class="input input--num"
                />
                <span>hr</span>
              </label>
              <label class="time-unit">
                <input
                  id="setup-weekend-minutes"
                  v-model.number="form.weekendMinutes"
                  type="number"
                  min="0"
                  max="59"
                  class="input input--num"
                />
                <span>min</span>
              </label>
            </div>
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="setup-password">Admin password (optional)</label>
          <input
            id="setup-password"
            v-model="form.password"
            type="password"
            class="input"
            placeholder="Leave blank for no password"
          />
          <p class="field-hint">
            Protects the Admin page so only parents or organizers can edit people, items, and time limits.
          </p>
        </div>

        <div class="setup-actions">
          <button id="setup-submit" type="submit" class="btn btn-primary btn-lg btn-block" :disabled="saving">
            {{ saving ? 'Saving...' : 'Create board & add people' }}
          </button>
        </div>
      </form>

      <div class="setup-alt">
        <span>Just exploring?</span>
        <button id="setup-load-sample" type="button" class="link-btn" :disabled="saving" @click="loadSample">
          Load sample people and items instead
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { inject, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from '../composables/GlobalComposable'

const socket = inject('globalSocket')
const router = useRouter()
const saving = ref(false)

const form = reactive({
  applicationName: 'Family Checkout',
  weekdayHours: 1,
  weekdayMinutes: 0,
  weekendHours: 2,
  weekendMinutes: 0,
  password: ''
})

function buildTimeSettings() {
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  const weekends = ['Saturday', 'Sunday']
  return [
    ...weekdays.map((name) => ({
      name,
      hours: Math.max(0, Math.min(24, Number(form.weekdayHours) || 0)),
      minutes: Math.max(0, Math.min(59, Number(form.weekdayMinutes) || 0))
    })),
    ...weekends.map((name) => ({
      name,
      hours: Math.max(0, Math.min(24, Number(form.weekendHours) || 0)),
      minutes: Math.max(0, Math.min(59, Number(form.weekendMinutes) || 0))
    }))
  ]
}

function saveSetup() {
  saving.value = true
  const payload = {
    applicationName: form.applicationName.trim() || 'ExpressAcc',
    password: form.password.trim(),
    timeSettings: buildTimeSettings()
  }

  socket.emit('updateAdminSettings', payload, () => {
    saving.value = false
    if (payload.password) {
      sessionStorage.setItem('expressacc_admin_unlocked', '1')
    }
    showToast('Board created. Add your people and items next.', 'success')
    router.push({ path: '/admin', query: { tab: 'people' } })
  })
}

function loadSample() {
  saving.value = true
  socket.emit('loadSampleSetup', () => {
    saving.value = false
    showToast('Sample board loaded.', 'success')
    router.push('/checkout')
  })
}
</script>

<style scoped>
.setup-wrap {
  max-width: 560px;
  margin: 12px auto 0;
}

.setup__title {
  margin: 0 0 8px;
  font-size: 1.65rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.setup__sub {
  margin: 0 0 24px;
  color: var(--text-secondary);
  font-size: 0.96rem;
}

.setup-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.time-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.time-inputs {
  display: flex;
  gap: 10px;
}

.time-unit {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.setup-actions {
  margin-top: 4px;
}

.setup-alt {
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid var(--border);
  text-align: center;
  font-size: 0.9rem;
  color: var(--text-secondary);
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 6px;
}

.link-btn {
  background: none;
  border: none;
  padding: 0;
  color: var(--accent);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.link-btn:hover {
  color: var(--accent-hover);
}

@media (max-width: 560px) {
  .time-pair {
    grid-template-columns: 1fr;
  }
}
</style>