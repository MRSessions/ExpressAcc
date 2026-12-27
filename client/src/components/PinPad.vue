<template>
  <div class="pinpad">
    <div class="pinpad__header">
      <h2 class="pinpad__title">Enter PIN for {{ personName }}</h2>
      <p class="pinpad__sub">Tap your numbers or type them on the keyboard.</p>
    </div>

    <div class="pinpad__display" :class="{ 'pinpad__display--error': Boolean(errorMessage) }">
      <span v-if="enteredPin.length === 0" class="pinpad__placeholder">Enter PIN</span>
      <span v-else class="pinpad__dots" aria-label="Entered PIN digits">
        <span v-for="idx in enteredPin.length" :key="idx" class="pinpad__dot" />
      </span>
    </div>

    <p v-if="errorMessage" class="pinpad__error" role="alert">{{ errorMessage }}</p>

    <div class="pinpad__grid">
      <button
        v-for="digit in [1, 2, 3, 4, 5, 6, 7, 8, 9]"
        :key="digit"
        :id="`pin-key-${digit}`"
        type="button"
        class="pinpad__key"
        @click="appendDigit(String(digit))"
      >
        {{ digit }}
      </button>

      <button id="pin-key-clear" type="button" class="pinpad__key pinpad__key--alt" @click="clearPin">
        Clear
      </button>

      <button id="pin-key-0" type="button" class="pinpad__key" @click="appendDigit('0')">
        0
      </button>

      <button id="pin-key-back" type="button" class="pinpad__key pinpad__key--alt" @click="backspace" aria-label="Backspace">
        ⌫
      </button>
    </div>

    <div class="pinpad__actions">
      <button id="pin-cancel" type="button" class="btn btn-secondary" @click="$emit('cancel')">
        Cancel
      </button>
      <button
        id="pin-submit"
        type="button"
        class="btn btn-primary"
        :disabled="enteredPin.length === 0 || checking"
        @click="submit"
      >
        {{ checking ? 'Checking...' : 'Unlock' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  personName: {
    type: String,
    default: ''
  },
  checking: {
    type: Boolean,
    default: false
  },
  errorMessage: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['submit', 'cancel', 'clear-error'])
const enteredPin = ref('')

function appendDigit(d) {
  if (enteredPin.value.length >= 12) return
  if (props.errorMessage) emit('clear-error')
  enteredPin.value += d
}

function clearPin() {
  enteredPin.value = ''
  emit('clear-error')
}

function backspace() {
  enteredPin.value = enteredPin.value.slice(0, -1)
  if (props.errorMessage) emit('clear-error')
}

function submit() {
  if (!enteredPin.value || props.checking) return
  emit('submit', enteredPin.value)
}

function reset() {
  enteredPin.value = ''
}

defineExpose({ reset })

function handleKeydown(e) {
  if (e.key >= '0' && e.key <= '9') {
    e.preventDefault()
    appendDigit(e.key)
  } else if (e.key === 'Backspace') {
    e.preventDefault()
    backspace()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    submit()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    emit('cancel')
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
.pinpad {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pinpad__header {
  text-align: center;
}

.pinpad__title {
  margin: 0 0 4px;
  font-size: 1.2rem;
  font-weight: 700;
}

.pinpad__sub {
  margin: 0;
  font-size: 0.88rem;
  color: var(--text-secondary);
}

.pinpad__display {
  height: 54px;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: var(--surface-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
}

.pinpad__display--error {
  border-color: var(--danger);
  background: var(--danger-soft);
}

.pinpad__placeholder {
  color: var(--text-muted);
  font-size: 0.92rem;
}

.pinpad__dots {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.pinpad__dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--text);
}

.pinpad__error {
  margin: -6px 0 0;
  text-align: center;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--danger);
}

.pinpad__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.pinpad__key {
  height: 58px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
  font-size: 1.35rem;
  font-weight: 600;
  color: var(--text);
  box-shadow: var(--shadow-sm);
  transition: background-color 0.12s ease, transform 0.08s ease;
}

.pinpad__key:hover {
  background: var(--surface-subtle);
}

.pinpad__key:active {
  transform: scale(0.97);
}

.pinpad__key--alt {
  font-size: 0.95rem;
  color: var(--text-secondary);
  background: var(--surface-subtle);
}

.pinpad__actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 4px;
}
</style>
