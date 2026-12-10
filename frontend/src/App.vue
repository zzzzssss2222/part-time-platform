<template>
  <div class="page">
    <header class="topbar">
      <router-link class="brand" to="/">兼职直聘</router-link>
      <span class="topbar-note">找靠谱兼职，从这里开始</span>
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
  padding: 20px max(24px, calc((100% - 1080px) / 2));
  background: #fff;
  border-bottom: 1px solid #e8eeea;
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

@media (max-width: 600px) {
  .topbar {
    padding: 16px 20px;
  }

  .topbar-note {
    font-size: 12px;
  }
}
</style>
