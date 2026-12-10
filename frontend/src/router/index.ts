import { createRouter, createWebHistory } from 'vue-router'
import JobListView from '../views/JobListView.vue'
import JobDetailView from '../views/JobDetailView.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'job-list', component: JobListView },
    { path: '/jobs/:id', name: 'job-detail', component: JobDetailView, props: true },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
