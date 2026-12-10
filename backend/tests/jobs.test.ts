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

describe('GET /api/jobs/:id', () => {
  it('返回指定 id 的岗位详情', async () => {
    const list = await request(app).get('/api/jobs')
    const target = list.body.data[0]

    const res = await request(app).get(`/api/jobs/${target.id}`)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toEqual(target)
  })

  it('id 不存在时返回 404 岗位不存在', async () => {
    const res = await request(app).get('/api/jobs/2147483647')

    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('岗位不存在')
  })

  it('id 不是合法正整数时返回 400', async () => {
    for (const id of ['abc', '1.5', '0', '-1', '2147483648']) {
      const res = await request(app).get(`/api/jobs/${id}`)

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.message).toBe('岗位 ID 不合法')
    }
  })
})

describe('GET /api/jobs 游标分页', () => {
  it('不传 limit 时最多返回 20 条，并带 total / nextCursor / hasMore', async () => {
    const res = await request(app).get('/api/jobs')

    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeLessThanOrEqual(20)
    expect(res.body.total).toBe(3)
    expect(typeof res.body.hasMore).toBe('boolean')
    expect(res.body).toHaveProperty('nextCursor')
  })

  it('limit=2 分两页取完，id 不重复', async () => {
    const first = await request(app).get('/api/jobs?limit=2')

    expect(first.status).toBe(200)
    expect(first.body.data).toHaveLength(2)
    expect(first.body.hasMore).toBe(true)
    expect(first.body.nextCursor).toBe(first.body.data[1].id)

    const second = await request(app).get(
      `/api/jobs?limit=2&cursor=${first.body.nextCursor}`,
    )

    expect(second.status).toBe(200)
    expect(second.body.data).toHaveLength(1)
    expect(second.body.hasMore).toBe(false)
    expect(second.body.nextCursor).toBeNull()

    const ids = [...first.body.data, ...second.body.data].map(
      (job: { id: number }) => job.id,
    )

    expect(ids).toHaveLength(3)
    expect(new Set(ids).size).toBe(3)
  })

  it('cursor 超过最大值时返回空列表，total 不变', async () => {
    const res = await request(app).get('/api/jobs?cursor=2147483647')

    expect(res.status).toBe(200)
    expect(res.body.data).toEqual([])
    expect(res.body.hasMore).toBe(false)
    expect(res.body.nextCursor).toBeNull()
    expect(res.body.total).toBe(3)
  })

  it('关键词与分页叠加', async () => {
    const res = await request(app).get('/api/jobs?keyword=仓库&limit=1')

    expect(res.status).toBe(200)
    expect(res.body.total).toBe(1)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.hasMore).toBe(false)
  })

  it('非法 limit 返回 400', async () => {
    for (const query of ['limit=0', 'limit=abc', 'limit=51', 'limit=1.5']) {
      const res = await request(app).get(`/api/jobs?${query}`)

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.message).toBe('limit 不合法')
    }
  })

  it('非法 cursor 返回 400', async () => {
    for (const query of ['cursor=abc', 'cursor=0', 'cursor=2147483648']) {
      const res = await request(app).get(`/api/jobs?${query}`)

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.message).toBe('cursor 不合法')
    }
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
