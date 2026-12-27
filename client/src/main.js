import { createApp } from 'vue'
import { io } from 'socket.io-client'
import App from './App.vue'
import router from './router'
import './assets/main.css'

const socket = io(window.location.origin)

createApp(App)
  .provide('globalSocket', socket)
  .use(router)
  .mount('#app')
