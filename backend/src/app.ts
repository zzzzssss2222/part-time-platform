import 'dotenv/config'
import express, { type NextFunction, type Request, type Response } from 'express'
import cors from 'cors'
import { prisma } from './lib/prisma'
import { authRouter, optionalAuth, type AuthedRequest } from './routes/auth'
import { applicationsRouter } from './routes/applications'

const app = express()
const PORT = 3000

// 开发阶段允许本地前端访问
app.use(cors({
  origin: 'http://localhost:5173',
}))

// 让 Express 能够解析 JSON 请求体
app.use(express.json())

// 注册、登录、当前用户
app.use('/api/auth', authRouter)

// 投递岗位、我的投递列表
app.use('/api', applicationsRouter)

// 岗位列表接口（游标分页：cursor 传上一页最后一条的 id）
app.get('/api/jobs', async (req, res) => {
  const keyword =
    typeof req.query.keyword === 'string'
      ? req.query.keyword.trim()
      : ''

  const rawLimit =
    typeof req.query.limit === 'string' ? req.query.limit.trim() : ''
  const limit = rawLimit === '' ? 20 : Number(rawLimit)

  if (rawLimit !== '' && (!/^\d+$/.test(rawLimit) || limit < 1 || limit > 50)) {
    return res.status(400).json({
      success: false,
      message: 'limit 不合法',
    })
  }

  const rawCursor =
    typeof req.query.cursor === 'string' ? req.query.cursor.trim() : ''
  const cursor = Number(rawCursor)

  if (
    rawCursor !== '' &&
    (!/^\d+$/.test(rawCursor) || cursor < 1 || cursor > 2147483647)
  ) {
    return res.status(400).json({
      success: false,
      message: 'cursor 不合法',
    })
  }

  // 关键词条件列表和总数共用；cursor 只决定从哪一条之后开始取，不影响总数
  const keywordWhere = keyword
    ? {
        OR: [
          { title: { contains: keyword, mode: 'insensitive' as const } },
          { location: { contains: keyword, mode: 'insensitive' as const } },
          { type: { contains: keyword, mode: 'insensitive' as const } },
        ],
      }
    : {}

  const where = {
    ...keywordWhere,
    ...(rawCursor !== '' ? { id: { gt: cursor } } : {}),
  }

  try {
    // 多取一条用来判断是否还有下一页
    const [rows, total] = await Promise.all([
      prisma.job.findMany({
        where,
        orderBy: {
          id: 'asc',
        },
        take: limit + 1,
      }),
      prisma.job.count({
        where: keywordWhere,
      }),
    ])

    const hasMore = rows.length > limit
    const jobs = hasMore ? rows.slice(0, limit) : rows

    res.json({
      success: true,
      total,
      data: jobs,
      nextCursor: hasMore ? jobs[jobs.length - 1].id : null,
      hasMore,
    })
  } catch (error) {
    console.error('获取岗位列表失败：', error)
    res.status(500).json({
      success: false,
      message: '获取岗位列表失败',
    })
  }
})

// 岗位详情接口（optionalAuth：带 token 时额外返回 applied，不带也能正常查看）
app.get('/api/jobs/:id', optionalAuth, async (req, res) => {
  const raw = req.params.id
  const id = Number(raw)

  if (!/^\d+$/.test(raw) || id < 1 || id > 2147483647) {
    return res.status(400).json({
      success: false,
      message: '岗位 ID 不合法',
    })
  }

  try {
    const job = await prisma.job.findUnique({ where: { id } })

    if (!job) {
      return res.status(404).json({
        success: false,
        message: '岗位不存在',
      })
    }

    const user = (req as AuthedRequest).user
    const applied = user
      ? Boolean(
          await prisma.application.findUnique({
            where: { userId_jobId: { userId: user.id, jobId: id } },
          }),
        )
      : false

    res.json({
      success: true,
      data: job,
      applied,
    })
  } catch (error) {
    console.error('获取岗位详情失败：', error)
    res.status(500).json({
      success: false,
      message: '获取岗位详情失败',
    })
  }
})

// 统一处理未知接口
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在',
  })
})

// 兜底错误处理：把 express.json() 的解析失败也转成统一响应格式
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    (error as { type?: unknown }).type === 'entity.parse.failed'
  ) {
    return res.status(400).json({
      success: false,
      message: '请求体不是合法 JSON',
    })
  }

  console.error('未处理的错误：', error)
  res.status(500).json({
    success: false,
    message: '服务器内部错误',
  })
})

// 只有直接运行时才启动端口；被测试导入时不监听，避免端口冲突
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`兼职直聘后端已启动：http://localhost:${PORT}`)
  })
}

export default app
