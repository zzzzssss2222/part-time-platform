<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { register } from '../auth'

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
    await register(email.value, password.value)
    router.push(
      typeof route.query.redirect === 'string' ? route.query.redirect : '/',
    )
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '注册失败'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="container">
    <section class="auth-card">
      <h1>注册</h1>
      <p class="auth-note">注册成功后会自动登录。</p>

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
            autocomplete="new-password"
            required
          />
        </label>

        <p class="auth-hint">密码至少 8 位，最多 72 字节（约 24 个汉字）。</p>

        <p v-if="errorMessage" class="auth-error">{{ errorMessage }}</p>

        <button type="submit" :disabled="submitting">
          {{ submitting ? '注册中...' : '注册' }}
        </button>
      </form>

      <p class="auth-switch">
        已经有账号？
        <router-link
          :to="{ path: '/login', query: { redirect: route.query.redirect } }"
        >
          去登录
        </router-link>
      </p>
    </section>
  </main>
</template>
