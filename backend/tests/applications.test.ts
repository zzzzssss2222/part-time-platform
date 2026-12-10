import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app'
import { prisma } from '../src/lib/prisma'

const PASSWORD = 'password123'

async function registerAndLogin(email: string) {
  await request(app)
    .post('/api/auth/register')
    .send({ email, password: PASSWORD })

  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: PASSWORD })

  return res.body.data as {
    token: string
    user: { id: number; email: string; role: string }
  }
}

async function firstJobIds(count: number): Promise<number[]> {
  const res = await request(app).get(`/api/jobs?limit=${count}`)

  return res.body.data.map((job: { id: number }) => job.id)
}

function applyTo(jobId: number | string, token?: string) {
  const req = request(app).post(`/api/jobs/${jobId}/applications`)

  return token ? req.set('Authorization', `Bearer ${token}`) : req
}

function withdrawFrom(jobId: number | string, token?: string) {
  const req = request(app).delete(`/api/jobs/${jobId}/applications`)

  return token ? req.set('Authorization', `Bearer ${token}`) : req
}

beforeEach(async () => {
  await prisma.application.deleteMany()
  await prisma.user.deleteMany()
})

describe('POST /api/jobs/:id/applications', () => {
  it('未登录时返回 401', async () => {
    const [jobId] = await firstJobIds(1)
    const res = await applyTo(jobId)

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('未提供登录凭证')
  })

  it('投递成功返回 201，且数据库里有这条记录', async () => {
    const { token, user } = await registerAndLogin('alice@example.com')
    const [jobId] = await firstJobIds(1)

    const res = await applyTo(jobId, token)

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toEqual({
      id: expect.any(Number),
      jobId,
      createdAt: expect.any(String),
    })

    const record = await prisma.application.findUnique({
      where: { userId_jobId: { userId: user.id, jobId } },
    })

    expect(record).not.toBeNull()
  })

  it('重复投递同一岗位返回 409', async () => {
    const { token } = await registerAndLogin('alice@example.com')
    const [jobId] = await firstJobIds(1)

    await applyTo(jobId, token)
    const res = await applyTo(jobId, token)

    expect(res.status).toBe(409)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('已投递过该岗位')
  })

  it('岗位不存在时返回 404', async () => {
    const { token } = await registerAndLogin('alice@example.com')

    const res = await applyTo(2147483647, token)

    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('岗位不存在')
  })

  it('岗位 id 不合法时返回 400', async () => {
    const { token } = await registerAndLogin('alice@example.com')

    for (const id of ['abc', '1.5', '0', '2147483648']) {
      const res = await applyTo(id, token)

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.message).toBe('岗位 ID 不合法')
    }
  })
})

describe('DELETE /api/jobs/:id/applications', () => {
  it('已投递后撤销返回 200，且数据库里记录被删除', async () => {
    const { token, user } = await registerAndLogin('alice@example.com')
    const [jobId] = await firstJobIds(1)

    await applyTo(jobId, token)

    const res = await withdrawFrom(jobId, token)

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ success: true })

    const record = await prisma.application.findUnique({
      where: { userId_jobId: { userId: user.id, jobId } },
    })

    expect(record).toBeNull()
  })

  it('撤销之后可以再次投递同一岗位', async () => {
    const { token } = await registerAndLogin('alice@example.com')
    const [jobId] = await firstJobIds(1)

    await applyTo(jobId, token)
    await withdrawFrom(jobId, token)

    const res = await applyTo(jobId, token)

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data.jobId).toBe(jobId)
  })

  it('重复撤销返回 404', async () => {
    const { token } = await registerAndLogin('alice@example.com')
    const [jobId] = await firstJobIds(1)

    await applyTo(jobId, token)
    await withdrawFrom(jobId, token)

    const res = await withdrawFrom(jobId, token)

    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('未投递该岗位')
  })

  it('没有投递过就撤销返回 404', async () => {
    const { token } = await registerAndLogin('alice@example.com')
    const [jobId] = await firstJobIds(1)

    const res = await withdrawFrom(jobId, token)

    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('未投递该岗位')
  })

  it('未登录时返回 401', async () => {
    const [jobId] = await firstJobIds(1)

    const res = await withdrawFrom(jobId)

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('未提供登录凭证')
  })

  it('岗位 id 不合法时返回 400', async () => {
    const { token } = await registerAndLogin('alice@example.com')

    for (const id of ['abc', '1.5', '0', '2147483648']) {
      const res = await withdrawFrom(id, token)

      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.message).toBe('岗位 ID 不合法')
    }
  })

  it('岗位不存在时返回 404', async () => {
    const { token } = await registerAndLogin('alice@example.com')

    const res = await withdrawFrom(2147483647, token)

    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('岗位不存在')
  })

  it('不能撤销别人的投递', async () => {
    const alice = await registerAndLogin('alice@example.com')
    const bob = await registerAndLogin('bob@example.com')
    const [jobId] = await firstJobIds(1)

    await applyTo(jobId, bob.token)

    const res = await withdrawFrom(jobId, alice.token)

    expect(res.status).toBe(404)
    expect(res.body.message).toBe('未投递该岗位')

    const record = await prisma.application.findUnique({
      where: { userId_jobId: { userId: bob.user.id, jobId } },
    })

    expect(record).not.toBeNull()
  })

  it('撤销后我的投递列表和详情页 applied 同步变化', async () => {
    const { token } = await registerAndLogin('alice@example.com')
    const [keptJobId, withdrawnJobId] = await firstJobIds(2)

    await applyTo(keptJobId, token)
    await applyTo(withdrawnJobId, token)

    await withdrawFrom(withdrawnJobId, token)

    const listRes = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${token}`)

    expect(listRes.status).toBe(200)
    expect(listRes.body.total).toBe(1)
    expect(listRes.body.data).toHaveLength(1)
    expect(listRes.body.data[0].jobId).toBe(keptJobId)

    const detailRes = await request(app)
      .get(`/api/jobs/${withdrawnJobId}`)
      .set('Authorization', `Bearer ${token}`)

    expect(detailRes.status).toBe(200)
    expect(detailRes.body.applied).toBe(false)
  })
})

describe('GET /api/applications', () => {
  it('未登录时返回 401', async () => {
    const res = await request(app).get('/api/applications')

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
    expect(res.body.message).toBe('未提供登录凭证')
  })

  it('没有投递时返回空列表', async () => {
    const { token } = await registerAndLogin('alice@example.com')

    const res = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      success: true,
      total: 0,
      data: [],
      nextCursor: null,
      hasMore: false,
    })
  })

  it('列出自己的投递，最新投递排在最前，并带岗位信息', async () => {
    const { token } = await registerAndLogin('alice@example.com')
    const [firstJobId, secondJobId] = await firstJobIds(2)

    await applyTo(firstJobId, token)
    await applyTo(secondJobId, token)

    const res = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.total).toBe(2)
    expect(res.body.data).toHaveLength(2)
    expect(res.body.data[0].jobId).toBe(secondJobId)
    expect(res.body.data[1].jobId).toBe(firstJobId)
    expect(res.body.data[0].job).toMatchObject({
      id: secondJobId,
      title: expect.any(String),
      salary: expect.any(String),
      location: expect.any(String),
      time: expect.any(String),
      type: expect.any(String),
    })
    expect(res.body.hasMore).toBe(false)
    expect(res.body.nextCursor).toBeNull()
  })

  it('limit=1 时分成两页，id 不重复', async () => {
    const { token } = await registerAndLogin('alice@example.com')
    const [firstJobId, secondJobId] = await firstJobIds(2)

    await applyTo(firstJobId, token)
    await applyTo(secondJobId, token)

    const first = await request(app)
      .get('/api/applications?limit=1')
      .set('Authorization', `Bearer ${token}`)

    expect(first.status).toBe(200)
    expect(first.body.data).toHaveLength(1)
    expect(first.body.hasMore).toBe(true)
    expect(first.body.nextCursor).toBe(first.body.data[0].id)
    expect(first.body.total).toBe(2)

    const second = await request(app)
      .get(`/api/applications?limit=1&cursor=${first.body.nextCursor}`)
      .set('Authorization', `Bearer ${token}`)

    expect(second.status).toBe(200)
    expect(second.body.data).toHaveLength(1)
    expect(second.body.hasMore).toBe(false)
    expect(second.body.nextCursor).toBeNull()
    expect(second.body.data[0].id).not.toBe(first.body.data[0].id)
  })

  it('只能看到自己的投递，看不到别人的', async () => {
    const alice = await registerAndLogin('alice@example.com')
    const bob = await registerAndLogin('bob@example.com')
    const [jobId] = await firstJobIds(1)

    await applyTo(jobId, alice.token)

    const res = await request(app)
      .get('/api/applications')
      .set('Authorization', `Bearer ${bob.token}`)

    expect(res.status).toBe(200)
    expect(res.body.total).toBe(0)
    expect(res.body.data).toEqual([])
  })

  it('非法 limit / cursor 返回 400', async () => {
    const { token } = await registerAndLogin('alice@example.com')

    for (const query of ['limit=0', 'limit=abc', 'limit=51']) {
      const res = await request(app)
        .get(`/api/applications?${query}`)
        .set('Authorization', `Bearer ${token}`)

      expect(res.status).toBe(400)
      expect(res.body.message).toBe('limit 不合法')
    }

    for (const query of ['cursor=abc', 'cursor=0', 'cursor=2147483648']) {
      const res = await request(app)
        .get(`/api/applications?${query}`)
        .set('Authorization', `Bearer ${token}`)

      expect(res.status).toBe(400)
      expect(res.body.message).toBe('cursor 不合法')
    }
  })
})

describe('GET /api/jobs/:id 的 applied 字段', () => {
  it('未登录时 applied 为 false', async () => {
    const [jobId] = await firstJobIds(1)
    const res = await request(app).get(`/api/jobs/${jobId}`)

    expect(res.status).toBe(200)
    expect(res.body.applied).toBe(false)
  })

  it('已登录但没投递过时 applied 为 false', async () => {
    const { token } = await registerAndLogin('alice@example.com')
    const [jobId] = await firstJobIds(1)

    const res = await request(app)
      .get(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.applied).toBe(false)
  })

  it('投递之后 applied 变为 true', async () => {
    const { token } = await registerAndLogin('alice@example.com')
    const [jobId] = await firstJobIds(1)

    await applyTo(jobId, token)

    const res = await request(app)
      .get(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.applied).toBe(true)
  })

  it('别人投递过不影响自己的 applied', async () => {
    const alice = await registerAndLogin('alice@example.com')
    const bob = await registerAndLogin('bob@example.com')
    const [jobId] = await firstJobIds(1)

    await applyTo(jobId, alice.token)

    const res = await request(app)
      .get(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${bob.token}`)

    expect(res.status).toBe(200)
    expect(res.body.applied).toBe(false)
  })

  it('token 无效时按未登录处理，仍能查看详情', async () => {
    const [jobId] = await firstJobIds(1)

    const res = await request(app)
      .get(`/api/jobs/${jobId}`)
      .set('Authorization', 'Bearer not-a-real-token')

    expect(res.status).toBe(200)
    expect(res.body.applied).toBe(false)
  })
})
