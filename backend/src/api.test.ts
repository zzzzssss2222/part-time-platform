import { describe, expect, it } from 'vitest'
import request from 'supertest'
import app from './app'

describe('API 冒烟测试', () => {
  it('API-001：/api/jobs 应该正常响应', async () => {
    const response = await request(app).get('/api/jobs')

    expect(response.status).toBe(200)
  })
})
