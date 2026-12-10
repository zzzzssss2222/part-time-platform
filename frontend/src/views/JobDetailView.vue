<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { clearSession, token } from '../auth'
import { ApiError, request } from '../api'

interface Job {
  id: number
  title: string
  salary: string
  location: string
  time: string
  type: string
}

const props = defineProps<{ id: string }>()

const route = useRoute()
const router = useRouter()

const job = ref<Job | null>(null)
const loading = ref(false)
const notFound = ref(false)
const errorMessage = ref('')

const applied = ref(false)
const applying = ref(false)
const revoking = ref(false)
const applyError = ref('')

async function loadJob() {
  loading.value = true
  notFound.value = false
  errorMessage.value = ''
  applyError.value = ''
  applied.value = false
  job.value = null

  try {
    // 带上 token 时后端会额外返回 applied，告诉当前用户是否已经投过
    const response = await fetch(`/api/jobs/${encodeURIComponent(props.id)}`, {
      headers: token.value
        ? { Authorization: `Bearer ${token.value}` }
        : undefined,
    })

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
    applied.value = result.applied === true
  } catch (error) {
    console.error('加载岗位详情失败：', error)
    errorMessage.value =
      '岗位详情加载失败，请确认后端服务正在运行，然后重试。'
  } finally {
    loading.value = false
  }
}

async function apply() {
  if (!token.value) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }

  applying.value = true
  applyError.value = ''

  try {
    await request(`/jobs/${encodeURIComponent(props.id)}/applications`, {
      method: 'POST',
      auth: true,
    })
    applied.value = true
  } catch (error) {
    // 409 说明已经投过了（比如另一个标签页先投的），直接切到已投递
    if (error instanceof ApiError && error.status === 409) {
      applied.value = true
      return
    }

    if (error instanceof ApiError && error.status === 401) {
      clearSession()
      router.push({ path: '/login', query: { redirect: route.fullPath } })
      return
    }

    applyError.value =
      error instanceof Error ? error.message : '投递失败，请稍后重试'
  } finally {
    applying.value = false
  }
}

async function revoke() {
  if (!token.value) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }

  const title = job.value?.title ?? '该岗位'

  if (!window.confirm(`确定撤销对「${title}」的投递吗？`)) {
    return
  }

  revoking.value = true
  applyError.value = ''

  try {
    await request(`/jobs/${encodeURIComponent(props.id)}/applications`, {
      method: 'DELETE',
      auth: true,
    })
    applied.value = false
  } catch (error) {
    // 404 说明这条投递已经不在服务端了，本地按未投递处理
    if (error instanceof ApiError && error.status === 404) {
      applied.value = false
      return
    }

    if (error instanceof ApiError && error.status === 401) {
      clearSession()
      router.push({ path: '/login', query: { redirect: route.fullPath } })
      return
    }

    applyError.value =
      error instanceof Error ? error.message : '撤销投递失败，请稍后重试'
  } finally {
    revoking.value = false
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

        <div class="detail-footer">
          <p class="detail-status">招聘中</p>

          <div class="detail-actions">
            <button
              type="button"
              class="apply-button"
              :class="{ secondary: applied }"
              :disabled="applying || revoking"
              @click="applied ? revoke() : apply()"
            >
              <template v-if="revoking">撤销中...</template>
              <template v-else-if="applied">撤销投递</template>
              <template v-else-if="applying">投递中...</template>
              <template v-else-if="!token">登录后投递</template>
              <template v-else>立即投递</template>
            </button>
            <p v-if="applyError" class="apply-error">{{ applyError }}</p>
          </div>
        </div>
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

.detail-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 24px;
  flex-wrap: wrap;
}

.detail-status {
  margin: 0;
  color: #16845b;
  font-size: 13px;
}

.detail-actions {
  text-align: right;
}

.apply-button {
  padding: 12px 24px;
  color: #fff;
  background: #16845b;
  border: 0;
  border-radius: 9px;
  font-size: 15px;
  cursor: pointer;
}

.apply-button:disabled {
  background: #8b968f;
}

.apply-button.secondary {
  color: #16845b;
  background: #fff;
  border: 1px solid #8bc9aa;
}

.apply-button.secondary:hover:not(:disabled) {
  background: #f1f9f4;
}

.apply-button.secondary:disabled {
  background: #fff;
}

.apply-error {
  margin: 8px 0 0;
  color: #b42318;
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
