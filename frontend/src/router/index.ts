import { createRouter, createWebHistory } from 'vue-router'
import JobListView from '../views/JobListView.vue'
import JobDetailView from '../views/JobDetailView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import ApplicationsView from '../views/ApplicationsView.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'job-list', component: JobListView },
    { path: '/jobs/:id', name: 'job-detail', component: JobDetailView, props: true },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/register', name: 'register', component: RegisterView },
    { path: '/applications', name: 'applications', component: ApplicationsView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
