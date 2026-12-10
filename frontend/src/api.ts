import { token } from './auth'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

interface RequestOptions {
  method?: string
  body?: unknown
  auth?: boolean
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

// 统一走 /api 前缀；auth 为 true 时自动带上当前 token
export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {}

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (options.auth && token.value) {
    headers.Authorization = `Bearer ${token.value}`
  }

  const response = await fetch(`/api${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })

  if (!response.ok) {
    throw new ApiError(await readError(response), response.status)
  }

  return (await response.json()) as T
}
