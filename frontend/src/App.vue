
<script setup lang="ts">
import { ref } from 'vue'

const keyword = ref('')

const jobs = [
  {
    title: '周末餐厅服务员',
    salary: '150–200 元/天',
    location: '上海 · 静安区',
    time: '周末兼职',
    type: '餐饮服务',
  },
  {
    title: '电商仓库打包员',
    salary: '22–28 元/小时',
    location: '上海 · 闵行区',
    time: '晚班兼职',
    type: '仓储物流',
  },
  {
    title: '商场活动协助',
    salary: '180 元/天',
    location: '上海 · 徐汇区',
    time: '短期兼职',
    type: '活动执行',
  },
]

const filteredJobs = () => {
  const text = keyword.value.trim().toLowerCase()

  if (!text) return jobs

  return jobs.filter((job) =>
    `${job.title} ${job.location} ${job.type}`
      .toLowerCase()
      .includes(text),
  )
}
</script>

<template>
  <div class="page">
    <header class="navbar">
      <a class="brand" href="#">兼职直聘</a>
      <nav>
        <a href="#jobs">找兼职</a>
        <a href="#employer">商家招聘</a>
        <button class="login">登录 / 注册</button>
      </nav>
    </header>

    <main>
      <section class="hero">
        <p class="eyebrow">PART-TIME JOBS · FIND YOUR NEXT OPPORTUNITY</p>
        <h1>找到合适的兼职，<br />让每一份时间都有价值。</h1>
        <p class="subtitle">
          汇集多种兼职机会，让找工作更简单。
        </p>

        <form class="search" @submit.prevent>
          <input
            v-model="keyword"
            placeholder="试试搜索：服务员、仓库、活动"
            aria-label="搜索兼职岗位"
          />
          <button type="submit">搜索兼职</button>
        </form>

        <p class="hint">餐饮服务 · 仓储物流 · 活动执行</p>
      </section>

      <section id="jobs" class="jobs-section">
        <div class="section-heading">
          <div>
            <p class="eyebrow">EXPLORE OPPORTUNITIES</p>
            <h2>精选兼职岗位</h2>
          </div>
          <span>{{ filteredJobs().length }} 个岗位</span>
        </div>

        <div v-if="filteredJobs().length" class="job-list">
          <article
            v-for="job in filteredJobs()"
            :key="job.title"
            class="job-card"
          >
            <div class="job-top">
              <div>
                <span class="job-type">{{ job.type }}</span>
                <h3>{{ job.title }}</h3>
              </div>
              <strong>{{ job.salary }}</strong>
            </div>
            <div class="job-meta">
              <span>{{ job.location }}</span>
              <span>{{ job.time }}</span>
            </div>
            <button class="detail" type="button">查看岗位</button>
          </article>
        </div>

        <p v-else class="empty">没有找到匹配的岗位，试试其他关键词。</p>
      </section>

      <section id="employer" class="employer">
        <div>
          <p class="eyebrow">FOR EMPLOYERS</p>
          <h2>正在招兼职人员？</h2>
          <p>让合适的人才更快找到你的岗位。</p>
        </div>
        <button type="button">发布招聘</button>
      </section>
    </main>

    <footer>兼职直聘 · 让兼职招聘更简单</footer>
  </div>
</template>

<style>
:root {
  font-family: Inter, "Microsoft YaHei", sans-serif;
  color: #17251f;
  background: #f7f8f5;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
}

button,
input {
  font: inherit;
}

button {
  cursor: pointer;
}

.navbar {
  height: 72px;
  padding: 0 8%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  border-bottom: 1px solid #e9ede8;
}

.brand {
  font-size: 23px;
  font-weight: 800;
  color: #16764b;
  text-decoration: none;
}

.navbar nav {
  display: flex;
  align-items: center;
  gap: 28px;
}

.navbar nav a {
  color: #43544a;
  text-decoration: none;
}

.login {
  border: 1px solid #d7e3da;
  background: white;
  border-radius: 9px;
  padding: 10px 15px;
}

.hero {
  padding: 76px 20px 64px;
  text-align: center;
  background: linear-gradient(135deg, #e7f4e9, #f7f8f5 70%);
}

.eyebrow {
  color: #278052;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.5px;
}

.hero h1 {
  margin: 20px 0;
  font-size: clamp(32px, 5vw, 50px);
  line-height: 1.35;
}

.subtitle {
  color: #68776e;
}

.search {
  display: flex;
  max-width: 650px;
  margin: 30px auto 15px;
  padding: 6px;
  gap: 8px;
  background: white;
  border: 1px solid #e0e7e0;
  border-radius: 14px;
  box-shadow: 0 10px 35px #254a3010;
}

.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  padding: 14px;
}

.search button,
.employer button {
  border: 0;
  border-radius: 9px;
  padding: 13px 22px;
  background: #18794e;
  color: white;
}

.hint {
  color: #7c8b81;
  font-size: 13px;
}

.jobs-section {
  max-width: 1000px;
  margin: 0 auto;
  padding: 50px 24px;
}

.section-heading,
.job-top,
.job-meta,
.employer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
}

.section-heading h2,
.employer h2 {
  margin: 8px 0;
  font-size: 27px;
}

.section-heading > span {
  color: #68776e;
  font-size: 14px;
}

.job-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 18px;
  margin-top: 25px;
}

.job-card {
  padding: 22px;
  border: 1px solid #e7ebe6;
  border-radius: 15px;
  background: white;
  transition: transform 0.2s, box-shadow 0.2s;
}

.job-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 25px #254a3010;
}

.job-type {
  color: #278052;
  font-size: 12px;
}

.job-card h3 {
  margin: 10px 0;
}

.job-top {
  align-items: flex-start;
}

.job-top strong {
  color: #e16d32;
  font-size: 14px;
  white-space: nowrap;
}

.job-meta {
  justify-content: flex-start;
  flex-wrap: wrap;
  color: #7b887f;
  font-size: 12px;
  margin: 22px 0;
}

.detail {
  width: 100%;
  padding: 10px;
  background: #eff7f0;
  color: #18794e;
  border: 0;
  border-radius: 8px;
}

.empty {
  padding: 35px 0;
  color: #68776e;
  text-align: center;
}

.employer {
  max-width: 952px;
  margin: 10px auto 55px;
  padding: 30px;
  border-radius: 18px;
  background: #e8f1e8;
}

.employer p:not(.eyebrow) {
  color: #68776e;
}

footer {
  padding: 25px;
  border-top: 1px solid #e9ede8;
  color: #7b887f;
  text-align: center;
  font-size: 13px;
}

@media (max-width: 600px) {
  .navbar {
    padding: 0 18px;
  }

  .navbar nav {
    gap: 12px;
  }

  .navbar nav a {
    font-size: 13px;
  }

  .hero {
    padding-top: 55px;
  }

  .search {
    flex-direction: column;
  }

  .search button {
    width: 100%;
  }

  .employer {
    margin: 10px 18px 35px;
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
