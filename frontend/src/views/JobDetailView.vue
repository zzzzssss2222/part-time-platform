<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

interface Job {
  id: number
  title: string
  salary: string
  location: string
  time: string
  type: string
}

const props = defineProps<{ id: string }>()

const job = ref<Job | null>(null)
const loading = ref(false)
const notFound = ref(false)
const errorMessage = ref('')

async function loadJob() {
  loading.value = true
  notFound.value = false
  errorMessage.value = ''
  job.value = null

  try {
    const response = await fetch(`/api/jobs/${encodeURIComponent(props.id)}`)

    // 后端用 400（id 不合法）和 404（查无此岗）表示「没有这个岗位」
    if (response.status === 400 || response.status === 404) {
      notFound.value = true
      return
    }

    if (!response.ok) {
      throw new Error(`请求失败，HTTP 状态码：${response.status}`)
    }

    const result = await response.json()

    if (result.success !== true || !result.data) {
      throw new Error('后端返回的数据格式不正确')
    }

    job.value = result.data
  } catch (error) {
    console.error('加载岗位详情失败：', error)
    errorMessage.value =
      '岗位详情加载失败，请确认后端服务正在运行，然后重试。'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadJob()
})

watch(
  () => props.id,
  () => {
    loadJob()
  },
)
</script>

<template>
  <main class="container">
    <section class="detail">
      <router-link class="back-link" to="/">← 返回列表</router-link>

      <div v-if="loading" class="notice">
        正在加载岗位详情，请稍候...
      </div>

      <div v-else-if="notFound" class="notice">
        <p>岗位不存在，可能已经下架。</p>
        <router-link class="notice-link" to="/">回到岗位列表</router-link>
      </div>

      <div v-else-if="errorMessage" class="notice error">
        <p>{{ errorMessage }}</p>
        <button type="button" @click="loadJob">重新加载</button>
      </div>

      <article v-else-if="job" class="detail-card">
        <div class="detail-head">
          <h1>{{ job.title }}</h1>
          <strong class="detail-salary">{{ job.salary }}</strong>
        </div>

        <dl class="detail-meta">
          <div>
            <dt>工作地点</dt>
            <dd>{{ job.location }}</dd>
          </div>
          <div>
            <dt>工作时间</dt>
            <dd>{{ job.time }}</dd>
          </div>
          <div>
            <dt>岗位类型</dt>
            <dd>{{ job.type }}</dd>
          </div>
          <div>
            <dt>岗位编号</dt>
            <dd>#{{ job.id }}</dd>
          </div>
        </dl>

        <p class="detail-status">招聘中</p>
      </article>
    </section>
  </main>
</template>

<style>
.detail {
  padding: 32px 0 48px;
  text-align: left;
}

.back-link {
  color: #16845b;
  font-size: 14px;
  text-decoration: none;
}

.back-link:hover {
  text-decoration: underline;
}

.detail-card {
  margin-top: 18px;
  padding: 28px;
  background: #fff;
  border: 1px solid #e8eeea;
  border-radius: 18px;
}

.detail-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.detail-head h1 {
  margin: 0;
  color: #202b26;
  font-size: 26px;
}

.detail-salary {
  color: #e67e22;
  font-size: 20px;
}

.detail-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
  margin: 24px 0 0;
}

.detail-meta div {
  padding: 14px;
  background: #f6f8f7;
  border-radius: 10px;
}

.detail-meta dt {
  color: #77847d;
  font-size: 13px;
}

.detail-meta dd {
  margin: 6px 0 0;
  color: #202b26;
  font-size: 15px;
}

.detail-status {
  margin: 24px 0 0;
  color: #16845b;
  font-size: 13px;
}

@media (max-width: 600px) {
  .detail-card {
    padding: 18px;
  }

  .detail-head h1 {
    font-size: 21px;
  }
}
</style>
