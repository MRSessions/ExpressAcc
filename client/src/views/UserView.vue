<template>
  <div class="user-page">
    <div v-if="person" class="card card-pad">
      <PersonActionPanel :person="person" @close="goBack" @done="goBack" />
    </div>
    <div v-else class="card card-pad empty-user">
      <h1>Person not found</h1>
      <p class="muted">This person may have been removed or disabled.</p>
      <router-link to="/checkout" class="btn btn-primary">Back to checkout board</router-link>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PersonActionPanel from '../components/PersonActionPanel.vue'
import useAppState from '../composables/GlobalComposable'

const route = useRoute()
const router = useRouter()
const { checkoutUsers } = useAppState()

const person = computed(() =>
  checkoutUsers.value.find((u) => u.id === route.params.id) || null
)

function goBack() {
  router.push('/checkout')
}
</script>

<style scoped>
.user-page {
  max-width: 480px;
  margin: 12px auto 0;
}

.empty-user {
  text-align: center;
}

.empty-user h1 {
  margin: 0 0 8px;
  font-size: 1.35rem;
}

.empty-user p {
  margin: 0 0 20px;
}
</style>