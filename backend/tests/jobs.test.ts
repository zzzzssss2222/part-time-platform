import { describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app'

describe('GET /api/jobs', () => {
  it('返回全部岗位，结构符合约定', async () => {
    const res = await request(app).get('/api/jobs')

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.total).toBe(3)
    expect(res.body.data).toHaveLength(3)
    expect(res.body.data[0]).toMatchObject({
      id: expect.any(Number),
      title: expect.any(String),
      salary: expect.any(String),
      location: expect.any(String),
      time: expect.any(String),
      type: expect.any(String),
    })
  })

  it('按关键词过滤标题', async () => {
    const res = await request(app).get('/api/jobs').query({ keyword: '仓库' })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.total).toBe(1)
    expect(res.body.data[0].title).toBe('电商仓库打包员')
  })

  it('关键词无匹配时返回空数组', async () => {
    const res = await request(app)
      .get('/api/jobs')
      .query({ keyword: '不存在的岗位xyz' })

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.total).toBe(0)
    expect(res.body.data).toEqual([])
  })
})

describe('未知接口', () => {
  it('返回 404 和统一错误格式', async () => {
    const res = await request(app).get('/api/nope')

    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('接口不存在')
  })
})
