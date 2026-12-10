import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { requireAuth, type AuthedRequest } from './auth'

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'P2002'
  )
}

function parseJobId(raw: string): number | null {
  const id = Number(raw)

  if (!/^\d+$/.test(raw) || id < 1 || id > 2147483647) {
    return null
  }

  return id
}

export const applicationsRouter = Router()

applicationsRouter.post('/jobs/:id/applications', requireAuth, async (req, res) => {
  const user = (req as AuthedRequest).user

  if (!user) {
    return res.status(401).json({ success: false, message: '登录凭证无效' })
  }

  const jobId = parseJobId(req.params.id)

  if (jobId === null) {
    return res.status(400).json({ success: false, message: '岗位 ID 不合法' })
  }

  try {
    const job = await prisma.job.findUnique({ where: { id: jobId } })

    if (!job) {
      return res.status(404).json({ success: false, message: '岗位不存在' })
    }

    // 不先查后插：直接依赖唯一索引，并发重复投递也会被数据库挡住
    const application = await prisma.application.create({
      data: { userId: user.id, jobId },
      select: { id: true, jobId: true, createdAt: true },
    })

    res.status(201).json({ success: true, data: application })
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({ success: false, message: '已投递过该岗位' })
    }

    console.error('投递失败：', error)
    res.status(500).json({ success: false, message: '投递失败' })
  }
})

applicationsRouter.delete(
  '/jobs/:id/applications',
  requireAuth,
  async (req, res) => {
    const user = (req as AuthedRequest).user

    if (!user) {
      return res.status(401).json({ success: false, message: '登录凭证无效' })
    }

    const jobId = parseJobId(req.params.id)

    if (jobId === null) {
      return res.status(400).json({ success: false, message: '岗位 ID 不合法' })
    }

    try {
      const job = await prisma.job.findUnique({ where: { id: jobId } })

      if (!job) {
        return res.status(404).json({ success: false, message: '岗位不存在' })
      }

      // 必须带 userId 条件，否则会删掉别人的投递；
      // deleteMany 在记录不存在时返回 count 0，不抛 P2025，并发撤销也安全
      const { count } = await prisma.application.deleteMany({
        where: { userId: user.id, jobId },
      })

      if (count === 0) {
        return res.status(404).json({ success: false, message: '未投递该岗位' })
      }

      res.status(200).json({ success: true })
    } catch (error) {
      console.error('撤销投递失败：', error)
      res.status(500).json({ success: false, message: '撤销投递失败' })
    }
  },
)

applicationsRouter.get('/applications', requireAuth, async (req, res) => {
  const user = (req as AuthedRequest).user

  if (!user) {
    return res.status(401).json({ success: false, message: '登录凭证无效' })
  }

  const rawLimit =
    typeof req.query.limit === 'string' ? req.query.limit.trim() : ''
  const limit = rawLimit === '' ? 20 : Number(rawLimit)

  if (rawLimit !== '' && (!/^\d+$/.test(rawLimit) || limit < 1 || limit > 50)) {
    return res.status(400).json({ success: false, message: 'limit 不合法' })
  }

  const rawCursor =
    typeof req.query.cursor === 'string' ? req.query.cursor.trim() : ''
  const cursor = Number(rawCursor)

  if (
    rawCursor !== '' &&
    (!/^\d+$/.test(rawCursor) || cursor < 1 || cursor > 2147483647)
  ) {
    return res.status(400).json({ success: false, message: 'cursor 不合法' })
  }

  // 最新投递排在最前，所以游标方向是 id < cursor、排序用 desc
  const where = {
    userId: user.id,
    ...(rawCursor !== '' ? { id: { lt: cursor } } : {}),
  }

  try {
    const [rows, total] = await Promise.all([
      prisma.application.findMany({
        where,
        orderBy: { id: 'desc' },
        take: limit + 1,
        select: {
          id: true,
          jobId: true,
          createdAt: true,
          job: true,
        },
      }),
      prisma.application.count({ where: { userId: user.id } }),
    ])

    const hasMore = rows.length > limit
    const applications = hasMore ? rows.slice(0, limit) : rows

    res.json({
      success: true,
      total,
      data: applications,
      nextCursor: hasMore ? applications[applications.length - 1].id : null,
      hasMore,
    })
  } catch (error) {
    console.error('获取投递列表失败：', error)
    res.status(500).json({ success: false, message: '获取投递列表失败' })
  }
})
