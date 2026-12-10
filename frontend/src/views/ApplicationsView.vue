<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { token } from '../auth'
import { ApiError, request } from '../api'

interface Job {
  id: number
  title: string
  salary: string
  location: string
  time: string
  type: string
}

interface ApplicationItem {
  id: number
  jobId: number
  createdAt: string
  job: Job
}

interface ApplicationListResponse {
  success: boolean
  total: number
  data: ApplicationItem[]
  nextCursor: number | null
  hasMore: boolean
}

const router = useRouter()

const items = ref<ApplicationItem[]>([])
const total = ref(0)
const cursor = ref<number | null>(null)
const hasMore = ref(false)
const loading = ref(false)
const loadingMore = ref(false)
const errorMessage = ref('')
const revokingId = ref<number | null>(null)
const revokeError = ref('')

function goLogin() {
  router.push({ path: '/login', query: { redirect: '/applications' } })
}

async function fetchPage(after: number | null) {
  const suffix = after === null ? '' : `?cursor=${after}`

  return request<ApplicationListResponse>(`/applications${suffix}`, {
    auth: true,
  })
}

async function loadFirstPage() {
  loading.value = true
  errorMessage.value = ''

  try {
    const result = await fetchPage(null)
    items.value = result.data
    total.value = result.total
    cursor.value = result.nextCursor
    hasMore.value = result.hasMore
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      goLogin()
      return
    }

    errorMessage.value =
      error instanceof Error ? error.message : '加载投递记录失败'
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  if (cursor.value === null) {
    return
  }

  loadingMore.value = true

  try {
    const result = await fetchPage(cursor.value)
    items.value = [...items.value, ...result.data]
    cursor.value = result.nextCursor
    hasMore.value = result.hasMore
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '加载更多失败'
  } finally {
    loadingMore.value = false
  }
}

function removeFromList(id: number) {
  items.value = items.value.filter((item) => item.id !== id)
  total.value = Math.max(0, total.value - 1)

  // 当前页删空了但后面还有数据时，补拉一页，避免出现空白列表
  if (items.value.length === 0 && hasMore.value) {
    loadMore()
  }
}

async function revoke(item: ApplicationItem) {
  if (!window.confirm(`确定撤销对「${item.job.title}」的投递吗？`)) {
    return
  }

  revokingId.value = item.id
  revokeError.value = ''

  try {
    await request(`/jobs/${item.jobId}/applications`, {
      method: 'DELETE',
      auth: true,
    })
    removeFromList(item.id)
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      goLogin()
      return
    }

    // 404 说明这条投递已经不在服务端了，本地列表也一并清掉
    if (error instanceof ApiError && error.status === 404) {
      removeFromList(item.id)
      return
    }

    revokeError.value =
      error instanceof Error ? error.message : '撤销投递失败，请稍后重试'
  } finally {
    revokingId.value = null
  }
}

function formatTime(value: string) {
  return new Date(value).toLocaleString('zh-CN')
}

onMounted(() => {
  if (!token.value) {
    goLogin()
    return
  }

  loadFirstPage()
})
</script>

<template>
  <main class="container">
    <section class="applications">
      <h1>我的投递</h1>

      <div v-if="loading" class="notice">
        正在加载投递记录，请稍候...
      </div>

      <div v-else-if="errorMessage" class="notice error">
        <p>{{ errorMessage }}</p>
        <button type="button" @click="loadFirstPage">重新加载</button>
      </div>

      <div v-else-if="items.length === 0" class="notice">
        <p>还没有投递记录，去首页看看吧。</p>
        <router-link class="notice-link" to="/">回到岗位列表</router-link>
      </div>

      <template v-else>
        <p class="applications-count">共 {{ total }} 条投递记录</p>

        <p v-if="revokeError" class="revoke-error">{{ revokeError }}</p>

        <ul class="applications-list">
          <li
            v-for="item in items"
            :key="item.id"
            class="applications-item"
          >
            <router-link
              class="applications-card"
              :to="{ name: 'job-detail', params: { id: item.job.id } }"
            >
              <div class="applications-head">
                <span class="applications-title">{{ item.job.title }}</span>
                <strong class="applications-salary">{{ item.job.salary }}</strong>
              </div>
              <p class="applications-meta">
                {{ item.job.location }} · {{ item.job.time }} · {{ item.job.type }}
              </p>
              <p class="applications-time">
                投递于 {{ formatTime(item.createdAt) }}
              </p>
            </router-link>
            <button
              type="button"
              class="revoke-button"
              :disabled="revokingId === item.id"
              @click="revoke(item)"
            >
              {{ revokingId === item.id ? '撤销中...' : '撤销' }}
            </button>
          </li>
        </ul>

        <div class="applications-more">
          <button
            v-if="hasMore"
            type="button"
            :disabled="loadingMore"
            @click="loadMore"
          >
            {{ loadingMore ? '加载中...' : '加载更多' }}
          </button>
          <span v-else>已经到底了</span>
        </div>
      </template>
    </section>
  </main>
</template>

<style>
.applications {
  padding: 32px 0 48px;
  text-align: left;
}

.applications h1 {
  margin: 0 0 18px;
  color: #202b26;
  font-size: 24px;
}

.applications-count {
  margin: 0 0 12px;
  color: #77847d;
  font-size: 13px;
}

.applications-list {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.applications-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.revoke-button {
  flex: none;
  padding: 10px 18px;
  color: #16845b;
  background: #fff;
  border: 1px solid #8bc9aa;
  border-radius: 9px;
  font-size: 14px;
}

.revoke-button:hover:not(:disabled) {
  background: #f1f9f4;
}

.revoke-error {
  margin: 0 0 12px;
  color: #b42318;
  font-size: 13px;
}

@media (max-width: 600px) {
  .applications-item {
    flex-direction: column;
    align-items: stretch;
  }
}

.applications-card {
  display: block;
  flex: 1;
  min-width: 0;
  padding: 18px 20px;
  background: #fff;
  border: 1px solid #e8eeea;
  border-radius: 14px;
  text-decoration: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.applications-card:hover {
  border-color: #8bc9aa;
  box-shadow: 0 6px 18px rgba(22, 132, 91, 0.08);
}

.applications-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.applications-title {
  color: #202b26;
  font-size: 17px;
  font-weight: 700;
}

.applications-salary {
  color: #e67e22;
  font-size: 15px;
}

.applications-meta {
  margin: 8px 0 0;
  color: #52675b;
  font-size: 14px;
}

.applications-time {
  margin: 6px 0 0;
  color: #8b968f;
  font-size: 12px;
}

.applications-more {
  margin-top: 18px;
  text-align: center;
  color: #77847d;
  font-size: 13px;
}

.applications-more button {
  padding: 10px 22px;
  color: #16845b;
  background: #fff;
  border: 1px solid #8bc9aa;
  border-radius: 9px;
  font-size: 14px;
  cursor: pointer;
}
</style>
