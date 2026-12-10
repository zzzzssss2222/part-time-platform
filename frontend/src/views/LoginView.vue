<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login } from '../auth'

const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const errorMessage = ref('')
const submitting = ref(false)

async function submit() {
  submitting.value = true
  errorMessage.value = ''

  try {
    await login(email.value, password.value)
    router.push(
      typeof route.query.redirect === 'string' ? route.query.redirect : '/',
    )
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '登录失败'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="container">
    <section class="auth-card">
      <h1>登录</h1>
      <p class="auth-note">登录后可以记住你的账号。</p>

      <form class="auth-form" @submit.prevent="submit">
        <label>
          邮箱
          <input v-model="email" type="email" autocomplete="email" required />
        </label>

        <label>
          密码
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
          />
        </label>

        <p v-if="errorMessage" class="auth-error">{{ errorMessage }}</p>

        <button type="submit" :disabled="submitting">
          {{ submitting ? '登录中...' : '登录' }}
        </button>
      </form>

      <p class="auth-switch">
        还没有账号？
        <router-link
          :to="{ path: '/register', query: { redirect: route.query.redirect } }"
        >
          去注册
        </router-link>
      </p>
    </section>
  </main>
</template>
