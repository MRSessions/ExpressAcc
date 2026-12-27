<template>
  <header class="top-nav">
    <div class="top-nav__inner">
      <router-link id="nav-home" to="/" class="brand">
        <span class="brand__mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
        </span>
        <span class="brand__name">{{ appName }}</span>
      </router-link>

      <nav class="top-nav__links" aria-label="Main navigation">
        <router-link
          v-if="isSetup"
          id="nav-checkout"
          to="/checkout"
          class="nav-link"
          :class="{ 'nav-link--active': route.path === '/checkout' || route.path.startsWith('/user/') }"
        >
          Checkout
        </router-link>
        <router-link
          v-if="isSetup"
          id="nav-admin"
          to="/admin"
          class="nav-link"
          :class="{ 'nav-link--active': route.path === '/admin' }"
        >
          Admin
        </router-link>
        <router-link
          v-if="!isSetup && settingsLoaded"
          id="nav-setup"
          to="/setup"
          class="nav-link"
          :class="{ 'nav-link--active': route.path === '/setup' }"
        >
          Set up
        </router-link>
      </nav>
    </div>
  </header>
</template>

<script setup>
import { useRoute } from 'vue-router'
import useAppState from '../composables/GlobalComposable'

const route = useRoute()
const { appName, isSetup, settingsLoaded } = useAppState()
</script>

<style scoped>
.top-nav {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 40;
}

.top-nav__inner {
  max-width: 1040px;
  margin: 0 auto;
  padding: 0 20px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  font-size: 1.02rem;
  letter-spacing: -0.01em;
  color: var(--text);
}

.brand__mark {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--accent);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.top-nav__links {
  display: flex;
  align-items: center;
  gap: 6px;
}

.nav-link {
  padding: 7px 13px;
  border-radius: 8px;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--text-secondary);
  transition: background-color 0.14s ease, color 0.14s ease;
}

.nav-link:hover {
  background: var(--surface-subtle);
  color: var(--text);
}

.nav-link--active {
  background: var(--accent-soft);
  color: var(--accent);
}
</style>
