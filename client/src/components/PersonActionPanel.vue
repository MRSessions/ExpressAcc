<template>
  <div class="action-panel">
    <PinPad
      v-if="person.hasPin && !unlocked"
      ref="pinPadRef"
      :person-name="person.userName"
      :checking="verifyingPin"
      :error-message="pinError"
      @submit="handlePinSubmit"
      @clear-error="pinError = ''"
      @cancel="$emit('close')"
    />

    <template v-else>
      <div class="panel-top">
        <div>
          <h2 class="panel-top__name">{{ person.userName }}</h2>
          <p class="panel-top__time">
            <template v-if="person.timer === 0">
              <span class="time-empty">No daily time left today</span>
            </template>
            <template v-else>
              <span class="mono">{{ formatTimer(person.timer) }}</span> left today
            </template>
          </p>
        </div>
        <button id="person-panel-close" type="button" class="btn btn-ghost btn-sm" @click="$emit('close')">
          Close
        </button>
      </div>

      <!-- Return flow -->
      <div v-if="person.item" class="return-box">
        <span class="tag tag-amber">Currently checked out</span>
        <h3 class="return-box__item">{{ person.item.itemName }}</h3>
        <p v-if="person.item.description" class="return-box__desc">{{ person.item.description }}</p>
        <p class="return-box__meta">
          {{ person.item.isTimed ? 'Counts toward daily time.' : 'Untimed item — does not use daily time.' }}
        </p>

        <div class="return-box__actions">
          <button
            id="action-return-item"
            type="button"
            class="btn btn-primary btn-lg btn-block"
            :disabled="submitting"
            @click="returnCurrentItem"
          >
            {{ submitting ? 'Returning...' : `Return ${person.item.itemName}` }}
          </button>
          <button
            id="action-keep-using"
            type="button"
            class="btn btn-secondary btn-block"
            @click="$emit('close')"
          >
            Keep using
          </button>
        </div>
      </div>

      <!-- Checkout flow -->
      <div v-else class="checkout-list">
        <p class="section-label">Pick an item to check out</p>

        <div v-if="availableItems.length === 0 && checkedOutItems.length === 0" class="empty-note">
          No items have been added yet. Ask an admin to add items first.
        </div>

        <div v-else-if="availableItems.length === 0" class="empty-note">
          All items are currently checked out by someone else.
        </div>

        <div v-else class="item-buttons">
          <button
            v-for="item in availableItems"
            :key="item.id"
            :id="`checkout-item-${item.id}`"
            type="button"
            class="item-btn"
            :class="{ 'item-btn--disabled': isBlockedByTime(item) }"
            :disabled="submitting || isBlockedByTime(item)"
            @click="checkoutSelectedItem(item)"
          >
            <div class="item-btn__info">
              <div class="item-btn__title">{{ item.itemName }}</div>
              <div v-if="item.description" class="item-btn__desc">{{ item.description }}</div>
              <div v-if="isBlockedByTime(item)" class="item-btn__blocked">
                No time left today for timed items
              </div>
            </div>
            <span class="tag" :class="item.isTimed ? 'tag-amber' : 'tag-green'">
              {{ item.isTimed ? 'Timed' : 'Untimed' }}
            </span>
          </button>
        </div>

        <div v-if="checkedOutItems.length > 0" class="in-use-section">
          <p class="section-label">Currently with someone else</p>
          <div class="in-use-list">
            <div v-for="item in checkedOutItems" :key="item.id" class="in-use-row">
              <span>{{ item.itemName }}</span>
              <span class="subtle">With {{ item.checkedOutBy.userName }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { inject, ref, computed, watch } from 'vue'
import PinPad from './PinPad.vue'
import useAppState, { createId, formatTimer, showToast } from '../composables/GlobalComposable'

const props = defineProps({
  person: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close', 'done'])

const socket = inject('globalSocket')
const { itemsWithStatus } = useAppState()

const pinPadRef = ref(null)
const unlocked = ref(!props.person.hasPin)
const verifyingPin = ref(false)
const pinError = ref('')
const submitting = ref(false)

watch(
  () => props.person.id,
  () => {
    unlocked.value = !props.person.hasPin
    pinError.value = ''
  }
)

const availableItems = computed(() =>
  itemsWithStatus.value.filter((item) => !item.checkedOutBy)
)

const checkedOutItems = computed(() =>
  itemsWithStatus.value.filter((item) => Boolean(item.checkedOutBy))
)

function isBlockedByTime(item) {
  return Boolean(item.isTimed) && props.person.timer <= 0
}

function handlePinSubmit(pin) {
  verifyingPin.value = true
  pinError.value = ''
  socket.emit('verifyUserPin', { userId: props.person.id, pin }, (isValid) => {
    verifyingPin.value = false
    if (isValid) {
      unlocked.value = true
    } else {
      pinError.value = 'Wrong PIN. Try again.'
      pinPadRef.value?.reset()
    }
  })
}

function checkoutSelectedItem(item) {
  if (submitting.value || isBlockedByTime(item)) return
  submitting.value = true
  socket.emit(
    'checkoutItem',
    {
      userId: props.person.id,
      itemId: item.id,
      associationId: createId('assoc')
    },
    (res) => {
      submitting.value = false
      if (res?.ok) {
        showToast(`${props.person.userName} checked out ${item.itemName}.`, 'success')
        emit('done')
      } else {
        showToast(res?.error || 'Could not check out item.', 'error')
      }
    }
  )
}

function returnCurrentItem() {
  if (submitting.value) return
  const assocId = props.person.associationId || props.person.id
  const returnedName = props.person.item?.itemName || 'item'
  submitting.value = true
  socket.emit('checkInItem', assocId, (res) => {
    submitting.value = false
    if (res?.ok) {
      showToast(`${props.person.userName} returned ${returnedName}.`, 'success')
      emit('done')
    } else {
      showToast(res?.error || 'Could not return item.', 'error')
    }
  })
}
</script>

<style scoped>
.action-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.panel-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border);
}

.panel-top__name {
  margin: 0 0 2px;
  font-size: 1.35rem;
  font-weight: 700;
}

.panel-top__time {
  margin: 0;
  font-size: 0.92rem;
  color: var(--text-secondary);
}

.time-empty {
  color: var(--danger);
  font-weight: 600;
}

.return-box {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.return-box__item {
  margin: 4px 0 0;
  font-size: 1.3rem;
  font-weight: 700;
}

.return-box__desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.94rem;
}

.return-box__meta {
  margin: 0 0 12px;
  font-size: 0.86rem;
  color: var(--text-muted);
}

.return-box__actions {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.checkout-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-label {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}

.empty-note {
  padding: 18px;
  border-radius: 10px;
  background: var(--surface-subtle);
  color: var(--text-secondary);
  font-size: 0.94rem;
  text-align: center;
}

.item-buttons {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.item-btn {
  width: 100%;
  text-align: left;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  transition: border-color 0.14s ease, background-color 0.14s ease;
}

.item-btn:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.item-btn--disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: var(--surface-subtle);
}

.item-btn__info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.item-btn__title {
  font-weight: 600;
  font-size: 1rem;
  color: var(--text);
}

.item-btn__desc {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.item-btn__blocked {
  font-size: 0.8rem;
  color: var(--danger);
  font-weight: 600;
}

.in-use-section {
  margin-top: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.in-use-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.in-use-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.88rem;
  color: var(--text-secondary);
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--surface-subtle);
}
</style>
