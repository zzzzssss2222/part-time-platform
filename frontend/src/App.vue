<script setup lang="ts">
import { useRouter } from 'vue-router'
import { logout, user } from './auth'

const router = useRouter()

function handleLogout() {
  logout()
  router.push('/')
}
</script>

<template>
  <div class="page">
    <header class="topbar">
      <div class="topbar-main">
        <router-link class="brand" to="/">兼职直聘</router-link>
        <span class="topbar-note">找靠谱兼职，从这里开始</span>
      </div>

      <nav class="topbar-auth">
        <template v-if="user">
          <router-link class="link-button" to="/applications">我的投递</router-link>
          <span class="topbar-user">{{ user.email }}</span>
          <button type="button" class="link-button" @click="handleLogout">
            退出
          </button>
        </template>
        <template v-else>
          <router-link class="link-button" to="/login">登录</router-link>
          <router-link class="link-button" to="/register">注册</router-link>
        </template>
      </nav>
    </header>

    <router-view />

    <div class="container">
      <footer class="footer">兼职直聘 · 让找兼职更简单</footer>
    </div>
  </div>
</template>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: #f6f8f7;
  color: #202b26;
  font-family: Arial, "Microsoft YaHei", sans-serif;
}

button,
input {
  font: inherit;
}

button {
  cursor: pointer;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.65;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px max(24px, calc((100% - 1080px) / 2));
  background: #fff;
  border-bottom: 1px solid #e8eeea;
}

.topbar-main {
  display: flex;
  align-items: center;
  gap: 16px;
}

.topbar-auth {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 14px;
}

.topbar-user {
  color: #52675b;
}

.link-button {
  padding: 0;
  color: #16845b;
  background: none;
  border: 0;
  font: inherit;
  text-decoration: none;
}

.link-button:hover {
  text-decoration: underline;
}

.brand {
  color: #16845b;
  font-size: 23px;
  font-weight: 800;
  text-decoration: none;
}

.topbar-note,
.subtitle,
.section-heading p {
  color: #77847d;
  font-size: 14px;
}

.container {
  width: min(100% - 40px, 960px);
  margin: 0 auto;
}

.notice {
  padding: 30px 12px;
  color: #77847d;
  text-align: center;
}

.notice button {
  padding: 12px 22px;
  color: #fff;
  background: #16845b;
  border: 0;
  border-radius: 9px;
}

.notice-link {
  color: #16845b;
  text-decoration: none;
}

.notice-link:hover {
  text-decoration: underline;
}

.error {
  color: #b42318;
}

.footer {
  padding: 32px 0;
  color: #8b968f;
  font-size: 13px;
  text-align: center;
}

.auth-card {
  width: min(100%, 420px);
  margin: 48px auto;
  padding: 28px;
  background: #fff;
  border: 1px solid #e8eeea;
  border-radius: 18px;
}

.auth-card h1 {
  margin: 0 0 6px;
  font-size: 24px;
}

.auth-note {
  margin: 0 0 22px;
  color: #77847d;
  font-size: 14px;
}

.auth-form {
  display: grid;
  gap: 14px;
}

.auth-form label {
  display: grid;
  gap: 6px;
  color: #52675b;
  font-size: 14px;
}

.auth-form input {
  padding: 11px 12px;
  border: 1px solid #d9e3dd;
  border-radius: 9px;
  outline: none;
}

.auth-form input:focus {
  border-color: #8bc9aa;
}

.auth-form button {
  padding: 12px;
  color: #fff;
  background: #16845b;
  border: 0;
  border-radius: 9px;
}

.auth-hint {
  margin: 0;
  color: #8b968f;
  font-size: 12px;
}

.auth-error {
  margin: 0;
  color: #b42318;
  font-size: 13px;
}

.auth-switch {
  margin: 18px 0 0;
  color: #77847d;
  font-size: 14px;
}

.auth-switch a {
  color: #16845b;
}

@media (max-width: 600px) {
  .topbar {
    padding: 16px 20px;
  }

  .topbar-note {
    font-size: 12px;
  }
}
</style>
