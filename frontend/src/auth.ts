import { ref } from 'vue'

export interface AuthUser {
  id: number
  email: string
  role: string
}

const TOKEN_KEY = 'ptp_token'

export const token = ref(localStorage.getItem(TOKEN_KEY) ?? '')
export const user = ref<AuthUser | null>(null)

interface LoginResult {
  success: boolean
  data?: { token: string; user: AuthUser }
  message?: string
}

interface MeResult {
  success: boolean
  data?: AuthUser
  message?: string
}

async function readError(response: Response): Promise<string> {
  try {
    const body = await response.json()

    if (body && typeof body.message === 'string') {
      return body.message
    }
  } catch {
    // 响应不是 JSON 时退回状态码提示
  }

  return `请求失败，HTTP 状态码：${response.status}`
}

function saveSession(nextToken: string, nextUser: AuthUser) {
  token.value = nextToken
  user.value = nextUser
  localStorage.setItem(TOKEN_KEY, nextToken)
}

export function clearSession() {
  token.value = ''
  user.value = null
  localStorage.removeItem(TOKEN_KEY)
}

export async function login(email: string, password: string) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  const result: LoginResult = await response.json()

  if (!result.success || !result.data) {
    throw new Error('后端返回的数据格式不正确')
  }

  saveSession(result.data.token, result.data.user)
}

export async function register(email: string, password: string) {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  await login(email, password)
}

// 刷新页面后用本地 token 恢复登录态；token 失效就清掉
export async function loadMe() {
  if (!token.value) {
    return
  }

  try {
    const response = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token.value}` },
    })

    if (response.status === 401) {
      clearSession()
      return
    }

    if (!response.ok) {
      return
    }

    const result: MeResult = await response.json()

    if (result.success && result.data) {
      user.value = result.data
    }
  } catch (error) {
    console.error('恢复登录状态失败：', error)
  }
}

export function logout() {
  clearSession()
}
