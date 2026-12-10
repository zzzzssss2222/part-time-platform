import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'
import { loadMe } from './auth'

loadMe()

createApp(App).use(router).mount('#app')
