
<script setup lang="ts">
import { onMounted, ref } from 'vue'

interface Job {
  id: number
  title: string
  salary: string
  location: string
  time: string
  type: string
}

const keyword = ref('')
const jobs = ref<Job[]>([])
const loading = ref(false)
const errorMessage = ref('')

async function loadJobs() {
  loading.value = true
  errorMessage.value = ''

  try {
    const params = new URLSearchParams()

    if (keyword.value.trim()) {
      params.set('keyword', keyword.value.trim())
    }

    const query = params.toString()
    const url = query ? `/api/jobs?${query}` : '/api/jobs'

    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`请求失败，HTTP 状态码：${response.status}`)
    }

    const result = await response.json()

    if (!result.success || !Array.isArray(result.data)) {
      throw new Error('后端返回的数据格式不正确')
    }

    jobs.value = result.data
  } catch (error) {
    console.error('加载岗位失败：', error)
    errorMessage.value =
      '岗位加载失败，请确认后端服务正在运行，然后重试。'
  } finally {
    loading.value = false
  }
}

function resetSearch() {
  keyword.value = ''
  loadJobs()
}

// 页面打开时，自动加载岗位列表
onMounted(() => {
  loadJobs()
})
</script>

<template>
  <div class="page">
    <header class="topbar">
      <a class="brand" href="/">兼职直聘</a>
      <span class="topbar-note">找靠谱兼职，从这里开始</span>
    </header>

    <main class="container">
      <section class="hero">
        <p class="eyebrow">PART-TIME JOBS</p>
        <h1>找到适合你的兼职工作</h1>
        <p class="subtitle">岗位信息清晰，求职更简单。</p>

        <form class="search-bar" @submit.prevent="loadJobs">
          <input
            v-model="keyword"
            aria-label="搜索岗位"
            placeholder="试试搜索：服务员、仓库、上海"
          />
          <button type="submit" :disabled="loading">
            {{ loading ? '搜索中...' : '搜索岗位' }}
          </button>
        </form>

        <button
          v-if="keyword"
          class="reset-button"
          type="button"
          @click="resetSearch"
        >
          清空搜索
        </button>
      </section>

      <section class="jobs-section">
        <div class="section-heading">
          <div>
            <h2>推荐兼职</h2>
            <p>发现适合你的工作机会</p>
          </div>
          <span class="job-count">共 {{ jobs.length }} 个岗位</span>
        </div>

        <div v-if="loading" class="notice">
          正在加载岗位，请稍候...
        </div>

        <div v-else-if="errorMessage" class="notice error">
          <p>{{ errorMessage }}</p>
          <button type="button" @click="loadJobs">重新加载</button>
        </div>

        <div v-else-if="jobs.length === 0" class="notice">
          暂无匹配岗位，试试其他关键词吧。
        </div>

        <div v-else class="job-list">
          <article v-for="job in jobs" :key="job.id" class="job-card">
            <div class="job-main">
              <div class="job-title-row">
                <h3>{{ job.title }}</h3>
                <strong class="salary">{{ job.salary }}</strong>
              </div>

              <div class="job-tags">
                <span>{{ job.time }}</span>
                <span>{{ job.type }}</span>
              </div>

              <p class="location">📍 {{ job.location }}</p>
            </div>

            <div class="job-action">
              <span class="job-status">招聘中</span>
            </div>
          </article>
        </div>
      </section>

      <footer class="footer">
        兼职直聘 · 让找兼职更简单
      </footer>
    </main>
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

.hero {
  padding: 54px 0 42px;
  text-align: center;
}

.eyebrow {
  color: #16845b;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 2px;
}

.hero h1 {
  margin: 14px 0;
  font-size: clamp(28px, 5vw, 40px);
}

.subtitle {
  margin-bottom: 28px;
}

.search-bar {
  display: flex;
  gap: 10px;
  max-width: 660px;
  margin: 0 auto;
  padding: 8px;
  background: #fff;
  border: 1px solid #e3eae5;
  border-radius: 14px;
  box-shadow: 0 8px 28px #173e2910;
}

.search-bar input {
  flex: 1;
  width: 0;
  min-width: 0;
  padding: 12px;
  border: 0;
  outline: none;
}

.search-bar button,
.notice button {
  padding: 12px 22px;
  color: #fff;
  background: #16845b;
  border: 0;
  border-radius: 9px;
}

.reset-button {
  margin-top: 12px;
  padding: 6px 12px;
  color: #16845b;
  background: transparent;
  border: 0;
}

.jobs-section {
  padding: 26px;
  background: #fff;
  border: 1px solid #e8eeea;
  border-radius: 18px;
}

.section-heading,
.job-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.section-heading {
  margin-bottom: 20px;
}

.section-heading h2 {
  margin: 0 0 6px;
  font-size: 21px;
}

.section-heading p {
  margin: 0;
}

.job-count {
  color: #16845b;
  font-size: 14px;
}

.job-list {
  display: grid;
  gap: 12px;
}

.job-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px;
  border: 1px solid #e8eeea;
  border-radius: 12px;
  transition: border-color 0.2s, transform 0.2s;
}

.job-card:hover {
  border-color: #8bc9aa;
  transform: translateY(-2px);
}

.job-title-row {
  justify-content: flex-start;
  flex-wrap: wrap;
}

.job-title-row h3 {
  margin: 0;
  font-size: 17px;
}

.salary {
  color: #e67e22;
  font-size: 16px;
}

.job-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.job-tags span {
  padding: 5px 9px;
  color: #52675b;
  background: #eff7f1;
  border-radius: 5px;
  font-size: 12px;
}

.location {
  margin: 12px 0 0;
  color: #77847d;
  font-size: 13px;
}

.job-status {
  color: #16845b;
  font-size: 13px;
  white-space: nowrap;
}

.notice {
  padding: 30px 12px;
  color: #77847d;
  text-align: center;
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

  .hero {
    padding-top: 38px;
  }

  .search-bar {
    gap: 4px;
  }

  .search-bar button {
    padding: 10px 12px;
  }

  .jobs-section {
    padding: 16px;
  }

  .job-card {
    align-items: flex-start;
    padding: 16px;
  }
}
</style>
